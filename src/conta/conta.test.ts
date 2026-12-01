// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { arquivoInventado } from '@/arquivo-do-corpus/inventado';
import { assinarConta, cobrancaFalsa, daAssinatura, type CobrancaFalsa } from '@/assinatura/falso';
import { usarCobranca } from '@/assinatura/stripe';
import { tratarEvento } from '@/assinatura/webhook';
import { definirLeitura, entrar, importarCorpusDeArquivo, registrarConsentimento, sessaoDaConta } from '@/db';
import { fecharDb } from '@/db/client';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    delete: ({ name }: { name: string }) => navegador.delete(name),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));

const { COOKIE_CONTA } = await import('./acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { apagarDados, gerirAssinatura, mudarLeitura, sairDaConta } = await import('@/app/casa/acoes');
const { GET: baixarCorpus } = await import('@/app/casa/exportar/arquivo/route');
const { default: PaginaDaConta } = await import('@/app/casa/conta/page');
const { TEXTOS_DA_LINGUA } = await import('@/app/_lingua/_textos/lingua');
const { TEXTOS_DE_APAGAR } = await import('@/app/casa/_textos/apagar');
const { TEXTOS_DA_CONTA } = await import('@/app/casa/_textos/conta');
const { TEXTOS_DA_MOLDURA } = await import('@/app/casa/_textos/moldura');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
let stripe: CobrancaFalsa;
beforeEach(() => {
  navegador.clear();
  stripe = cobrancaFalsa();
  usarCobranca(stripe);
});
afterEach(() => {
  usarCobranca(null);
  vi.unstubAllEnvs();
});

/** Where a promise redirects to, or what it returns. */
async function destino(promessa: Promise<unknown>): Promise<unknown> {
  try {
    return await promessa;
  } catch (e) {
    const digest = (e as { digest?: string }).digest;
    if (digest?.startsWith('NEXT_REDIRECT')) return `redirect ${digest.split(';')[2]}`;
    throw e;
  }
}

type Estado = 'nova, sem assinar' | 'antes do consentimento' | 'assinando' | 'assinatura acabou' | 'pagamento pendente';

/** An invented person, signed in, at one of the states of the V3. Who consented has a Corpus. */
async function pessoa(estado: Estado) {
  const r = await entrar({ provedor: 'google', idNoProvedor: `conta-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  const sessaoId = (await sessaoDaConta(r.conta.id))!.id;
  if (estado !== 'nova, sem assinar') {
    const assinatura = await assinarConta(r.conta.id);
    stripe = assinatura.stripe;
    usarCobranca(stripe);
    if (estado !== 'antes do consentimento') {
      await registrarConsentimento(sessaoId, 'v4', false);
      await importarCorpusDeArquivo(sessaoId, JSON.stringify(arquivoInventado()));
    }
    const { ids } = assinatura;
    const status = { 'assinatura acabou': 'canceled', 'pagamento pendente': 'past_due' }[estado as string];
    if (status) {
      stripe.assinaturas.set(ids.sub, { ...stripe.assinaturas.get(ids.sub)!, status } as never);
      await tratarEvento(
        daAssinatura(status === 'canceled' ? 'customer.subscription.deleted' : 'customer.subscription.updated', ids),
        stripe,
      );
    }
  }
  navegador.set(COOKIE_CONTA, r.acesso);
  return { contaId: r.conta.id, sessaoId };
}

/** The page as the server sends it. */
async function abrir(): Promise<string> {
  const { prelude } = await prerender(await PaginaDaConta());
  return new Response(prelude).text();
}

const leitura = (valor: string, volta?: string) => {
  const form = new FormData();
  form.set('leitura', valor);
  if (volta) form.set('volta', volta);
  return form;
};

const ESTADOS: Estado[] = ['nova, sem assinar', 'antes do consentimento', 'assinando', 'assinatura acabou', 'pagamento pendente'];
const SEM_MENU: Estado[] = ESTADOS.filter((e) => e !== 'assinando');
const COM_CORPUS: Estado[] = ['assinando', 'assinatura acabou', 'pagamento pendente'];
const COM_ASSINATURA: Estado[] = ESTADOS.filter((e) => e !== 'nova, sem assinar');

describe.skipIf(semBanco)('the Conta page (V3)', () => {
  it('signed out, sends to /entrar', async () => {
    expect(await destino(PaginaDaConta())).toBe('redirect /entrar');
  });

  it.each(ESTADOS)('%s: opens, with signing out, erasing and the legal pages', async (estado) => {
    await pessoa(estado);
    const html = await abrir();
    expect(html).toContain('<h1>Conta</h1>');
    expect(html.split('Sair')).toHaveLength(2);
    // Its own, and the one in the foot, as on every screen (#47).
    const [tela, rodape] = html.split('<footer');
    for (const parte of [tela, rodape]) expect(parte.split('Apagar meus dados')).toHaveLength(2);
    for (const caminho of ['/termos', '/privacidade']) expect(html).toContain(`href="${caminho}"`);
    expect(html).not.toContain('/casa/configuracao');
    // Clio's face is never here (V14).
    expect(html).not.toMatch(/<img|clio-rosto/);
    expect(html.includes('<nav')).toBe(!SEM_MENU.includes(estado));
  });

  it.each(ESTADOS)('%s: offers the Corpus only to who has one, and the portal only to who has a subscription', async (estado) => {
    await pessoa(estado);
    const html = await abrir();
    // To the page that warns about the confidential companies, not straight to the file.
    expect(html.includes('href="/casa/exportar"')).toBe(COM_CORPUS.includes(estado));
    expect(html.includes('Gerenciar assinatura')).toBe(COM_ASSINATURA.includes(estado));
  });

  it('offers "Pode ler" once the consent was given, with or without a subscription, showing which way it is', async () => {
    const { sessaoId } = await pessoa('assinatura acabou');
    const desligada = await abrir();
    expect(desligada).toContain('Ninguém lê o que você conta aqui.');
    expect(desligada).toMatch(/name="leitura" value="ligar"/);
    expect(desligada).toContain('Pode ler');

    await definirLeitura(sessaoId, true);
    const ligada = await abrir();
    expect(ligada).toMatch(/name="leitura" value="desligar"/);
    expect(ligada).toContain('Não quero mais');

  });

  it('while a consent is owed, "Pode ler" can only be turned off', async () => {
    await pessoa('antes do consentimento');
    expect(await abrir()).not.toContain('name="leitura"');

    // Only the free round's text accepted: it covers less than what the Conta asks for.
    const { sessaoId } = await pessoa('antes do consentimento');
    await registrarConsentimento(sessaoId, 'rodada-v1', false);
    expect(await abrir()).not.toContain('name="leitura"');
    await definirLeitura(sessaoId, true);
    expect(await abrir()).toMatch(/name="leitura" value="desligar"/);
  });

  it.each(ESTADOS)('%s: starts with the PT/EN button, only with the lock on', async (estado) => {
    await pessoa(estado);
    navegador.set(COOKIE_LINGUA, 'en');
    vi.stubEnv('INGLES', '');
    const desligada = await abrir();
    expect(desligada).toContain('<h1>Conta</h1>');
    expect(desligada).not.toMatch(/name="lingua"|Língua|Vale neste navegador/);

    vi.stubEnv('INGLES', 'ligado');
    navegador.delete(COOKIE_LINGUA);
    const ligada = await abrir();
    expect(ligada).toMatch(/<h1>Conta<\/h1><section class="c-cartao"><div class="c-linha"><h2>Língua<\/h2>/);
    expect(ligada.match(/name="lingua"/g)).toHaveLength(2);
    expect(ligada).toContain('Vale neste navegador. A entrevista é sempre em português.');
  });

  it('MODO=local has the PT/EN button too, with the lock on', async () => {
    vi.stubEnv('MODO', 'local');
    expect(await abrir()).not.toContain('name="lingua"');
    vi.stubEnv('INGLES', 'ligado');
    expect((await abrir()).match(/name="lingua"/g)).toHaveLength(2);
  });

  /** Every text in a table of words, however deep. */
  const palavras = (t: unknown): string[] => (typeof t === 'string' ? [t] : Object.values(t as object).flatMap(palavras));
  const TABELAS = [TEXTOS_DA_CONTA, TEXTOS_DA_MOLDURA, TEXTOS_DE_APAGAR, TEXTOS_DA_LINGUA];
  const EM_PORTUGUES = TABELAS.flatMap((t) => palavras(t.pt));
  /** What the page shows or names in Portuguese, whole: a text of a tag, or a label. */
  const sobrouEmPortugues = (html: string) =>
    [...html.matchAll(/>([^<]+)<|aria-label="([^"]+)"/g)].map((m) => m[1] ?? m[2]).filter((texto) => EM_PORTUGUES.includes(texto));

  it('in Portuguese, the check below does find the Portuguese', async () => {
    await pessoa('assinando');
    const achados = sobrouEmPortugues(await abrir());
    for (const texto of ['Menu principal', 'Seu Corpus', 'Para melhorar o produto', 'Assinatura', 'Código-fonte', 'Apagar meus dados'])
      expect(achados).toContain(texto);
  });

  it('in English, with the reading on, and in MODO=local, nothing is left in Portuguese', async () => {
    vi.stubEnv('INGLES', 'ligado');
    navegador.set(COOKIE_LINGUA, 'en');
    const { sessaoId } = await pessoa('assinando');
    await definirLeitura(sessaoId, true);
    const ligada = await abrir();
    expect(ligada).toContain('Stop allowing it');
    expect(sobrouEmPortugues(ligada)).toEqual([]);

    vi.stubEnv('MODO', 'local');
    const local = await abrir();
    expect(local).toContain('Open settings');
    expect(sobrouEmPortugues(local)).toEqual([]);
  });

  it.each(ESTADOS)('%s: in English, says everything in English', async (estado) => {
    vi.stubEnv('INGLES', 'ligado');
    navegador.set(COOKIE_LINGUA, 'en');
    await pessoa(estado);
    const html = await abrir();
    expect(html).toContain('<h1>Account</h1>');
    for (const texto of ['Sign out', 'Delete my data', 'Terms of use', 'Privacy']) expect(html).toContain(texto);
    expect(sobrouEmPortugues(html)).toEqual([]);
  });

  it('MODO=local has the Configuração, and nothing of the hosted service', async () => {
    vi.stubEnv('MODO', 'local');
    const html = await abrir();
    expect(html).toContain('href="/casa/configuracao"');
    expect(html).toContain('Apagar meus dados');
    expect(html).not.toMatch(/Sair|Gerenciar assinatura|name="leitura"|\/termos|\/privacidade/);
  });
});

describe.skipIf(semBanco)('what each action of the Conta asks for (V3)', () => {
  it('signed out, every one sends to /entrar', async () => {
    const { sessaoId } = await pessoa('assinando');
    navegador.clear();
    expect(await destino(baixarCorpus())).toBe('redirect /entrar');
    expect(await destino(mudarLeitura(sessaoId, leitura('ligar')))).toBe('redirect /entrar');
    expect(await destino(gerirAssinatura(sessaoId))).toBe('redirect /entrar');
    expect(await destino(sairDaConta())).toBe('redirect /entrar');
    expect(await destino(apagarDados(sessaoId, { erro: false }, new FormData()))).toBe('redirect /entrar');
  });

  it.each(COM_CORPUS)("%s: the Corpus downloads, and it is the person's own", async (estado) => {
    await pessoa(estado);
    const resposta = (await destino(baixarCorpus())) as Response;
    expect(resposta.status).toBe(200);
    expect((await resposta.json()).affiliations).toHaveLength(arquivoInventado().affiliations.length);

    // Another account downloads its own, which is empty.
    await pessoa('nova, sem assinar');
    expect((await ((await destino(baixarCorpus())) as Response).json()).affiliations).toEqual([]);
  });

  it.each(ESTADOS)('%s: erasing takes only this account', async (estado) => {
    const outra = await pessoa('nova, sem assinar');
    const { contaId, sessaoId } = await pessoa(estado);
    expect(await destino(apagarDados(sessaoId, { erro: false }, new FormData()))).toBe('redirect /apagado');
    expect(await sessaoDaConta(contaId)).toBeNull();
    expect(navegador.has(COOKIE_CONTA)).toBe(false);
    expect(await sessaoDaConta(outra.contaId)).not.toBeNull();
  });

  it.each(ESTADOS)('%s: signing out ends only this sign-in, and erases nothing', async (estado) => {
    const { contaId } = await pessoa(estado);
    expect(await destino(sairDaConta())).toBe('redirect /entrar');
    expect(navegador.has(COOKIE_CONTA)).toBe(false);
    expect(await sessaoDaConta(contaId)).not.toBeNull();
  });

  it.each(ESTADOS)('%s: the portal opens for who has a subscription, ended or not', async (estado) => {
    const { sessaoId } = await pessoa(estado);
    expect(await destino(gerirAssinatura(sessaoId))).toBe(
      COM_ASSINATURA.includes(estado) ? 'redirect https://billing.stripe.com/p/session/test_falso' : 'redirect /casa',
    );
  });

  it.each(ESTADOS)('%s: "Pode ler" needs no subscription, turns on only past the consent, and changes only this account', async (estado) => {
    const outra = await pessoa('assinando');
    const { contaId, sessaoId } = await pessoa(estado);
    await destino(mudarLeitura(sessaoId, leitura('ligar')));
    const { podeLerEm } = (await sessaoDaConta(contaId))!;
    if (COM_CORPUS.includes(estado)) expect(podeLerEm).toBeInstanceOf(Date);
    else expect(podeLerEm).toBeNull();
    expect((await sessaoDaConta(outra.contaId))!.podeLerEm).toBeNull();
  });

  it('"Pode ler" goes back to the Conta, whatever the form says', async () => {
    const { sessaoId } = await pessoa('assinando');
    expect(await destino(mudarLeitura(sessaoId, leitura('ligar')))).toBe('redirect /casa/conta');
    expect(await destino(mudarLeitura(sessaoId, leitura('desligar', 'https://example.com')))).toBe('redirect /casa/conta');
  });
});
