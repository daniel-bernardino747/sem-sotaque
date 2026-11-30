// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * An acceptance records the version of the text the server showed (V24): each
 * test opens the real page, sends what its form holds, and looks for the
 * recorded version's text in what was shown.
 */
import { randomUUID } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { eq } from 'drizzle-orm';
import { prerender } from 'react-dom/static';
import { afterAll, afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { assinarConta } from '@/assinatura/falso';
import { usarCobranca } from '@/assinatura/stripe';
import { MUDOU_NO_V2, textoDoConsentimento } from '@/conteudo/consentimento';
import { entrar, eventosDaSessao, registrarConsentimento, sessaoDaConta } from '@/db';
import { db, fecharDb } from '@/db/client';
import * as t from '@/db/schema';

/** The browser's cookies, as `next/headers` would read them in a request. */
const navegador = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (nome: string) => (navegador.has(nome) ? { name: nome, value: navegador.get(nome) } : undefined),
    delete: ({ name }: { name: string }) => navegador.delete(name),
  }),
}));

const { COOKIE_CONTA } = await import('./acesso');
const { COOKIE_LINGUA } = await import('@/lingua/servidor');
const { aceitarConsentimento, aceitarTudo, apagarDados, reaceitarConsentimento } = await import('@/app/casa/acoes');
const { default: PaginaDaCasa, viewport } = await import('@/app/casa/page');

const semBanco = !inject('bancoDisponivel');
afterAll(fecharDb);
beforeEach(() => navegador.clear());

/** A copy of the app's texts where an English one can be invented: none goes into the app (V24). */
let pasta: string | undefined;
function aprovarEmIngles() {
  pasta = mkdtempSync(path.join(tmpdir(), 'aceite-'));
  const conteudo = path.join('src', 'conteudo');
  mkdirSync(path.join(pasta, conteudo), { recursive: true });
  cpSync(path.join(process.cwd(), conteudo), path.join(pasta, conteudo), { recursive: true });
  for (const versao of ['v2', 'v4']) {
    const texto = `Invented text of ${versao}.\n\n**Invented label:** an invented value.`;
    writeFileSync(path.join(pasta, conteudo, `consentimento-${versao}-en.md`), texto);
  }
  MUDOU_NO_V2.en = 'An invented change.';
  vi.spyOn(process, 'cwd').mockReturnValue(pasta);
  vi.stubEnv('INGLES', 'ligado');
}
afterEach(() => {
  usarCobranca(null);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  delete MUDOU_NO_V2.en;
  if (pasta) rmSync(pasta, { recursive: true, force: true });
  pasta = undefined;
});

/** An invented person, signed in and subscribed; `versao` is the text already accepted, if any. */
async function pessoa(versao?: string) {
  const r = await entrar({ provedor: 'google', idNoProvedor: randomUUID(), email: null, nome: 'Inventada' });
  if (r.tipo !== 'entrou') throw new Error(r.tipo);
  usarCobranca((await assinarConta(r.conta.id)).stripe);
  navegador.set(COOKIE_CONTA, r.acesso);
  const { id } = (await sessaoDaConta(r.conta.id))!;
  if (versao) {
    await registrarConsentimento(id, versao);
    await db().update(t.sessoes).set({ estado: versao === 'v1' ? 'interrogando' : 'consentiu' }).where(eq(t.sessoes.id, id));
  }
  return { contaId: r.conta.id, sessaoId: id };
}

/** The home as this browser sees it, in `lingua`. */
async function abrir(lingua: 'pt' | 'en' = 'pt', busca: { aceite?: string } = {}): Promise<string> {
  navegador.set(COOKIE_LINGUA, lingua);
  const { prelude } = await prerender(await PaginaDaCasa({ searchParams: Promise.resolve(busca) }));
  return new Response(prelude).text();
}

/** Only the screen, without the frame around it. */
const tela = (pagina: string) => /<main[\s\S]*<\/main>/.exec(pagina)![0];
/** The words of a screen, as the browser shows them. */
const mostrado = (pagina: string) =>
  tela(pagina)
    .replace(/<!-- -->/g, '')
    .replace(/<\/(h1|p|span|small|button)>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .trim();
/** What `versao` says, whole and in order. */
const textoDe = (versao: string) =>
  textoDoConsentimento(versao)
    .map((p) => p.map((trecho) => trecho.texto).join(''))
    .join(' ')
    .replace(/\s+/g, ' ');

type Resposta = readonly [campo: string, valor: string];

/** What the page's form holds, plus the person's answer. */
function preencher(pagina: string, [campo, valor]: Resposta): FormData {
  const form = new FormData();
  for (const [oculto] of tela(pagina).matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    form.set(/name="([^"]*)"/.exec(oculto)![1], /value="([^"]*)"/.exec(oculto)![1]);
  }
  form.set(campo, valor);
  return form;
}

/** Where the action leads: each of them ends with a redirect. */
async function paraOnde(acao: Promise<unknown>): Promise<string> {
  const erro = await acao.then(
    () => null,
    (e: unknown) => e,
  );
  return (erro as { digest: string }).digest.split(';')[2];
}

interface Aceite {
  nome: string;
  acao: (form: FormData) => Promise<void>;
  resposta: Resposta;
  antes?: string;
  grava: string;
  titulos: Record<'pt' | 'en', string>;
}

const ACEITES: Aceite[] = [
  {
    nome: 'the consent',
    acao: aceitarConsentimento,
    resposta: ['aceito', 'sim'],
    grava: 'v4',
    titulos: { pt: 'Antes de começar', en: 'Before you start' },
  },
  {
    nome: 'the whole consent after the round',
    acao: aceitarTudo,
    resposta: ['aceito', 'sim'],
    antes: 'rodada-v1',
    grava: 'v4',
    titulos: { pt: 'Antes de continuar', en: 'Before you continue' },
  },
  {
    nome: 'the second acceptance of v1',
    acao: reaceitarConsentimento,
    resposta: ['resposta', 'sim'],
    antes: 'v1',
    grava: 'v2',
    titulos: { pt: 'Uma mudança antes de continuar', en: 'One change before you continue' },
  },
];

describe.skipIf(semBanco).each(ACEITES)('$nome', ({ acao, resposta, antes, grava, titulos }) => {
  const versaoDe = async (p: { contaId: string }) => (await sessaoDaConta(p.contaId))!.textoConsentimentoVersao;
  /** Nothing was recorded, and the page asks again. */
  async function pedeDeNovo(p: { contaId: string; sessaoId: string }, form: FormData) {
    const antesDeEnviar = await sessaoDaConta(p.contaId);
    expect(await paraOnde(acao(form))).toBe('/casa?aceite=de-novo');
    expect(await sessaoDaConta(p.contaId)).toEqual(antesDeEnviar);
    expect((await eventosDaSessao(p.sessaoId)).filter((e) => e.tipo === 'consentiu')).toHaveLength(antes ? 1 : 0);
  }

  it('records the version of the text shown, whole and in order, whatever else the screen sends', async () => {
    const p = await pessoa(antes);
    const pagina = await abrir();
    expect(mostrado(pagina)).toContain(textoDe(grava));
    const form = preencher(pagina, resposta);
    for (const nome of ['versao', 'texto', 'texto_consentimento_versao', 'textoConsentimentoVersao', 'consentimento']) form.set(nome, 'v1-en');
    form.set('lingua', 'en');
    expect(await paraOnde(acao(form))).toBe('/casa');

    expect(await versaoDe(p)).toBe(grava);
    const aceites = (await eventosDaSessao(p.sessaoId)).filter((e) => e.tipo === 'consentiu');
    expect(aceites.map((e) => (e.dados as { versao: string }).versao)).toEqual(antes ? [antes, grava] : [grava]);
  });

  it('in English, with its text and the lock open, shows and records the English', async () => {
    aprovarEmIngles();
    const p = await pessoa(antes);
    const pagina = await abrir('en');
    expect(mostrado(pagina)).toContain(textoDe(`${grava}-en`));
    expect(mostrado(pagina)).toContain(titulos.en);
    expect(tela(pagina)).toMatch(/<section class="clio-aceite" lang="en"/);
    await paraOnde(acao(preencher(pagina, resposta)));
    expect(await versaoDe(p)).toBe(`${grava}-en`);
  });

  it.each([
    ['without a text in English', false, 'ligado'],
    ['with the lock closed', true, ''],
  ])('in English %s, all of it is in Portuguese, and so is what it records', async (_quando, comTexto, trava) => {
    if (comTexto) aprovarEmIngles();
    vi.stubEnv('INGLES', trava);
    const p = await pessoa(antes);
    const pagina = await abrir('en');
    expect(mostrado(pagina)).toContain(textoDe(grava));
    expect(mostrado(pagina)).toContain(titulos.pt);
    expect(tela(pagina)).toMatch(/<section class="clio-aceite" lang="pt-BR"/);
    await paraOnde(acao(preencher(pagina, resposta)));
    expect(await versaoDe(p)).toBe(grava);
  });

  it.each([
    ['pt', 'en', ''],
    ['en', 'pt', '-en'],
  ] as const)('with two tabs, the one in %s records its own text after the other opens in %s', async (desta, daOutra, sufixo) => {
    aprovarEmIngles();
    const p = await pessoa(antes);
    const esta = await abrir(desta);
    await abrir(daOutra);
    await paraOnde(acao(preencher(esta, resposta)));
    expect(await versaoDe(p)).toBe(`${grava}${sufixo}`);
  });

  it('with a forged version, or none, records nothing and shows the text again', async () => {
    aprovarEmIngles();
    const p = await pessoa(antes);
    const form = preencher(await abrir('pt'), resposta);
    const selo = String(form.get('selo'));
    for (const forjado of ['', `${grava}-en`, selo.replace(grava, `${grava}-en`)]) {
      form.set('selo', forjado);
      await pedeDeNovo(p, form);
    }
    form.delete('selo');
    await pedeDeNovo(p, form);
  });

  it('with the version shown to another person, records nothing', async () => {
    await pessoa(antes);
    const deOutra = preencher(await abrir(), resposta);
    await pedeDeNovo(await pessoa(antes), deOutra);
  });

  it('once English is closed, an English screen still open records nothing', async () => {
    aprovarEmIngles();
    const p = await pessoa(antes);
    const form = preencher(await abrir('en'), resposta);
    vi.stubEnv('INGLES', '');
    await pedeDeNovo(p, form);
  });

  it('shown again, says why; the first time, does not', async () => {
    await pessoa(antes);
    expect(tela(await abrir('pt', { aceite: 'de-novo' }))).toContain('role="status"');
    expect(tela(await abrir())).not.toContain('role="status"');
  });

  it('has no menu and no face of Clio; signing out and erasing are at the foot, once, and erasing works', async () => {
    const p = await pessoa(antes);
    const pagina = await abrir();
    expect(pagina).toContain('clio-base clio-app');
    expect(pagina).not.toMatch(/<nav|<img/);
    expect(viewport).toEqual(VIEWPORT_CLARO);
    const rodape = /<footer[\s\S]*<\/footer>/.exec(pagina)![0];
    for (const botao of [/<button[^>]*>Sair</g, /<button[^>]*>Apagar meus dados</g]) {
      expect(rodape.match(botao)).toHaveLength(1);
      expect(pagina.match(botao)).toHaveLength(1);
    }
    expect(await paraOnde(apagarDados({ erro: false }, new FormData()))).toBe('/apagado');
    expect(await sessaoDaConta(p.contaId)).toBeNull();
  });
});

describe.skipIf(semBanco)('the words around the text', () => {
  it('in the first consent: the approved opening, then the boxes as they were', async () => {
    await pessoa();
    const palavras = mostrado(await abrir());
    for (const trecho of [
      'Eu sou o Daniel, dev como você, e respondo pela Clio e pelos seus dados. A Clio vai te perguntar sobre o que você fez, até cada linha ter um resultado que você defende numa entrevista.',
      'O resto está nos termos de uso e na política de privacidade.',
      'Li e concordo com o que está escrito acima.',
      'Pode ler para melhorar o produto. O Daniel lê a conversa, os currículos e as vagas para achar onde a ferramenta erra. Opcional, e dá para desligar na sua página quando quiser.',
    ]) {
      expect(palavras).toContain(trecho);
    }
  });

  it('in the second acceptance of v1: what changed, word for word', async () => {
    await pessoa('v1');
    expect(mostrado(await abrir())).toContain(
      'Mudou uma coisa desde que você começou: agora uma segunda empresa, a TypeSafe, lê trechos das suas respostas, sem o seu nome nem o nome das empresas, para decidir quando passar para o próximo assunto. Se você não aceitar, a conversa segue do mesmo jeito, só sem essa avaliação.',
    );
  });

  it('only the first consent asks for the reading: its own box, unticked and not required', async () => {
    const caixas = (pagina: string) => tela(pagina).match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
    await pessoa('rodada-v1');
    expect(caixas(await abrir())).toEqual([expect.stringContaining('name="aceito"')]);
    await pessoa('v1');
    expect(caixas(await abrir())).toEqual([]);
    await pessoa();
    const [aceito, leitura] = caixas(await abrir());
    expect(aceito).toContain('name="aceito"');
    expect(aceito).toContain('required');
    expect(leitura).toContain('name="pode_ler"');
    expect(leitura).not.toMatch(/required|checked/);
  });

  it.each([true, false])('the box of the reading is recorded as it was left: %s', async (marcada) => {
    const p = await pessoa();
    const form = preencher(await abrir(), ['aceito', 'sim']);
    if (marcada) form.set('pode_ler', 'sim');
    await paraOnde(aceitarConsentimento(form));
    expect((await sessaoDaConta(p.contaId))!.podeLerEm !== null).toBe(marcada);
  });
});

describe.skipIf(semBanco)('a no to the second acceptance of v1', () => {
  it('records the refusal and keeps v1', async () => {
    const p = await pessoa('v1');
    expect(await paraOnde(reaceitarConsentimento(preencher(await abrir(), ['resposta', 'nao'])))).toBe('/casa');
    expect(await sessaoDaConta(p.contaId)).toMatchObject({ textoConsentimentoVersao: 'v1', recusouAvaliadorEm: expect.any(Date) });
  });

  it('without the version shown, records nothing either', async () => {
    const p = await pessoa('v1');
    const form = preencher(await abrir(), ['resposta', 'nao']);
    form.delete('selo');
    expect(await paraOnde(reaceitarConsentimento(form))).toBe('/casa?aceite=de-novo');
    expect((await sessaoDaConta(p.contaId))!.recusouAvaliadorEm).toBeNull();
  });
});
