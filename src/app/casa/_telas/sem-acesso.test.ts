// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { createElement } from 'react';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { arquivoInventado } from '@/arquivo-do-corpus/inventado';
import { assinarConta, cobrancaFalsa, daAssinatura } from '@/assinatura/falso';
import { usarCobranca } from '@/assinatura/stripe';
import { tratarEvento } from '@/assinatura/webhook';
import { contaDoAcesso, entrar, importarCorpusDeArquivo, registrarConsentimento, sessaoDaConta } from '@/db';
import { fecharDb } from '@/db/client';

/** What a form's action answered, when a test sets it. */
let estadoDaAction: { erro: boolean } | null = null;
vi.mock('react', async (original) => {
  const react = await original<typeof import('react')>();
  return { ...react, useActionState: (_acao: unknown, inicial: unknown) => [estadoDaAction ?? inicial, () => {}, false] };
});

/** The browser's cookies, as `next/headers` reads and writes them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    delete: (c: string | { name: string }) => void navegador.delete(typeof c === 'string' ? c : c.name),
  }),
}));
// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));
vi.mock('next/navigation', async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh() {} }) }));

const { COOKIE_CONTA } = await import('@/conta/acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { apagarDados, sairDaConta } = await import('../acoes');
const { default: PaginaDaCasa } = await import('../page');
const { FormAssinar } = await import('./assinar');
const { default: PaginaDaConta } = await import('../conta/page');
const { GET: baixarCorpus } = await import('../exportar/arquivo/route');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => {
  navegador.clear();
  vi.stubEnv('MODO', 'hospedado');
  vi.stubEnv('INGLES', '');
  usarCobranca(cobrancaFalsa());
});
afterEach(() => {
  estadoDaAction = null;
  usarCobranca(null);
  vi.unstubAllEnvs();
});

const TELAS = ['assinar', 'esperando', 'pendente'] as const;
type Tela = (typeof TELAS)[number];

/** An invented person, signed in, whom the home shows `tela`. */
async function pessoa(tela: Tela, { comCorpus = false } = {}) {
  const r = await entrar({ provedor: 'github', idNoProvedor: `sem-acesso-${randomUUID()}`, email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  if (comCorpus) {
    await registrarConsentimento(id, 'v4');
    await importarCorpusDeArquivo(id, JSON.stringify(arquivoInventado()));
  }
  if (tela === 'pendente') {
    const { ids, stripe } = await assinarConta(r.conta.id);
    stripe.assinaturas.set(ids.sub, { ...stripe.assinaturas.get(ids.sub)!, status: 'past_due' });
    await tratarEvento(daAssinatura('customer.subscription.updated', ids), stripe);
    usarCobranca(stripe);
  }
  navegador.set(COOKIE_CONTA, r.acesso);
  return { acesso: r.acesso, contaId: r.conta.id, sessaoId: id };
}

async function desenhar(pagina: Awaited<ReturnType<typeof PaginaDaCasa>>): Promise<string> {
  const { prelude } = await prerender(pagina);
  return new Response(prelude).text();
}

/** The home, as the server sends it: back from a paid Checkout for `esperando`. */
const abrir = async (tela: Tela) =>
  desenhar(await PaginaDaCasa({ searchParams: Promise.resolve(tela === 'esperando' ? { assinatura: 'ok' } : {}) }));

const semTags = (trecho: string) => trecho.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/** Only the screen, without the frame around it. */
const dentro = (html: string) => /<main[\s\S]*<\/main>/.exec(html)![0];
const links = (html: string) => [...html.matchAll(/<a [^>]*?href="([^"]+)"/g)].map((m) => m[1]);
const botoes = (html: string) => [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((m) => semTags(m[1]));

const rodape = (html: string) => /<footer[\s\S]*<\/footer>/.exec(html)![0];

/** Where `redirect()` sent the browser: Next reads the digest. */
async function destino(promessa: Promise<unknown>): Promise<string> {
  const erro = (await promessa.then(
    () => null,
    (e: unknown) => e,
  )) as { digest?: string } | null;
  if (!erro?.digest?.startsWith('NEXT_REDIRECT')) throw new Error(`expected a redirect, got ${String(erro)}`);
  return erro.digest.split(';')[2];
}

const emIngles = () => {
  vi.stubEnv('INGLES', 'ligado');
  navegador.set(COOKIE_LINGUA, 'en');
};

describe.skipIf(semBanco)('the home without a subscription', () => {
  it.each(TELAS)("%s is in the look of the app, with no menu and without Clio's face", async (tela) => {
    await pessoa(tela);
    const html = await abrir(tela);
    expect(html).toMatch(/^<div class="clio-base clio-app [^"]*" lang="pt-BR">/);
    expect(html).not.toMatch(/<nav|<img|c-rosto|clio-rosto/);
  });

  it('asks to subscribe with the same price and conditions', async () => {
    await pessoa('assinar');
    const tela = dentro(await abrir('assinar'));
    const texto = semTags(tela);
    for (const frase of [
      'Assinar a Clio',
      'R$ 99 por trimestre, no cartão. É o preço do beta, e ele fica travado enquanto a sua assinatura estiver ativa.',
      '15 vagas por trimestre, cada uma com até 3 versões',
      'Cancela quando quiser: o acesso vai até o fim do trimestre pago',
      'Nos 7 dias depois de assinar, o Daniel devolve tudo: é só mandar um e-mail para ele',
      'O pagamento é pelo Stripe. O Daniel não vê o número do seu cartão.',
      'Ao assinar, você concorda com os termos de uso',
    ]) {
      expect(texto).toContain(frase);
    }
    // Nothing before or after the approved words (#70).
    expect(tela).toContain('<li>Nos 7 dias depois de assinar, o Daniel devolve tudo: é só mandar um e-mail para ele</li>');
    expect(tela).toContain('>O pagamento é pelo Stripe. O Daniel não vê o número do seu cartão.</p>');
    expect(botoes(tela)).toEqual(['Assinar por R$ 99/trimestre']);
    expect(links(tela)).toEqual(['/termos', '/privacidade']);
  });

  it('says in English too who refunds, and who never sees the card', async () => {
    await pessoa('assinar');
    emIngles();
    expect(await abrir('assinar')).toContain(
      '<li>For 7 days after subscribing, you can get a full refund: just email Daniel</li>',
    );
    expect(await abrir('assinar')).toContain('>Stripe handles the payment, and Daniel never sees your card number.</p>');
  });

  it('when the Checkout does not open, says so above the button, never beside it', async () => {
    estadoDaAction = { erro: true };
    const form = createElement(FormAssinar, { assinar: async () => ({ erro: true }) });
    const { prelude } = await prerender(form);
    const html = await new Response(prelude).text();
    expect(html).toMatch(/role="alert">Não deu para abrir o pagamento\. Tente de novo\.<\/p><div class="c-botoes c-empilha"><button/);
  });

  it('back from the Checkout, says the payment came and offers no second one', async () => {
    await pessoa('esperando');
    const tela = dentro(await abrir('esperando'));
    expect(semTags(tela)).toBe('Recebi o seu pagamento A sua página abre em alguns segundos.');
    expect(botoes(tela)).toEqual([]);
  });

  it('with a payment that did not go through, only leads to the portal', async () => {
    await pessoa('pendente');
    const tela = dentro(await abrir('pendente'));
    expect(semTags(tela)).toContain(
      'O Stripe não conseguiu cobrar o trimestre no seu cartão. Atualize o cartão e a sua página abre de novo.',
    );
    expect(botoes(tela)).toEqual(['Gerenciar assinatura']);
    expect(tela).not.toContain('R$ 99');
  });

  it.each([
    ['assinar', 'Subscribe to Clio', ['Subscribe for R$ 99/quarter']],
    ['esperando', 'I got your payment', []],
    ['pendente', 'Your payment didn’t go through', ['Manage subscription']],
  ] as const)('%s is in English when chosen, and in Portuguese with the lock off', async (tela, titulo, acoes) => {
    await pessoa(tela, { comCorpus: true });
    emIngles();
    const html = dentro(await abrir(tela));
    expect(html).toContain(`>${titulo}</h1>`);
    expect(botoes(html)).toEqual(acoes);
    expect(semTags(html)).not.toMatch(/ssinar|ssinatura|pagamento|trimestre|Baixar|página/);

    vi.stubEnv('INGLES', '');
    expect(await abrir(tela)).not.toContain(titulo);
  });

  it('offers the Corpus on the screen itself only when there is one', async () => {
    for (const tela of ['assinar', 'pendente'] as const) {
      await pessoa(tela);
      expect(links(dentro(await abrir(tela)))).not.toContain('/casa/exportar');
      await pessoa(tela, { comCorpus: true });
      expect(links(dentro(await abrir(tela)))).toContain('/casa/exportar');
    }
  });
});

describe.skipIf(semBanco)('without a subscription, in every state', () => {
  it.each(TELAS)('%s: the Corpus is one tap away, in the Conta, and downloads', async (tela) => {
    await pessoa(tela, { comCorpus: true });
    expect(links(await abrir(tela))).toContain('/casa/conta');
    expect(links(await desenhar(await PaginaDaConta()))).toContain('/casa/exportar');

    const resposta = await baixarCorpus();
    expect(resposta.status).toBe(200);
    expect((await resposta.json()).affiliations).toHaveLength(arquivoInventado().affiliations.length);
  });

  it.each(TELAS)('%s: "Sair" is at the foot, once, and ends the sign-in', async (tela) => {
    const { acesso } = await pessoa(tela);
    const html = await abrir(tela);
    expect(botoes(rodape(html))).toContain('Sair');
    expect(botoes(html).filter((b) => b === 'Sair')).toHaveLength(1);
    expect(await destino(sairDaConta())).toBe('/entrar');
    expect(navegador.has(COOKIE_CONTA)).toBe(false);
    expect(await contaDoAcesso(acesso)).toBeNull();
  });

  it.each(TELAS)('%s: "Apagar meus dados" is at the foot, once, and erases', async (tela) => {
    const { acesso, contaId, sessaoId } = await pessoa(tela, { comCorpus: true });
    const html = await abrir(tela);
    expect(botoes(rodape(html))).toContain('Apagar meus dados');
    expect(botoes(html).filter((b) => b === 'Apagar meus dados')).toHaveLength(1);
    expect(await destino(apagarDados(sessaoId, { erro: false }, new FormData()))).toBe('/apagado');
    expect(await sessaoDaConta(contaId)).toBeNull();
    expect(await contaDoAcesso(acesso)).toBeNull();
  });
});

describe.skipIf(semBanco)('around the home without a subscription', () => {
  it('after a subscription ended, asks to subscribe, and the Conta still leads to the portal', async () => {
    const { contaId } = await pessoa('assinar');
    const { ids, stripe } = await assinarConta(contaId);
    stripe.assinaturas.set(ids.sub, { ...stripe.assinaturas.get(ids.sub)!, status: 'canceled' });
    await tratarEvento(daAssinatura('customer.subscription.deleted', ids), stripe);
    const html = await abrir('assinar');
    expect(html).toContain('Assinar a Clio</h1>');
    expect(links(html)).toContain('/casa/conta');
    expect(botoes(await desenhar(await PaginaDaConta()))).toContain('Gerenciar assinatura');
  });

  it('MODO=local never asks to sign in or to subscribe, back from a Checkout or not', async () => {
    vi.stubEnv('MODO', 'local');
    for (const tela of ['assinar', 'esperando'] as const) {
      const html = await abrir(tela);
      expect(html).toMatch(/<nav[\s\S]*href="\/casa\/conversa"/);
      expect(html).not.toMatch(/R\$ 99|Assinar a Clio|Recebi o seu pagamento|Gerenciar assinatura|Sair/);
    }
  });
});
