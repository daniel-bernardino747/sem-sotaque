// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

// `connection()` marks a page as per request; outside a request it throws.
vi.mock('next/server', async (original) => ({ ...(await original<object>()), connection: async () => {} }));

const { default: Inicio } = await import('./page');
const { default: InicioEn } = await import('./en/page');
const { CODIGO_FONTE } = await import('./_documento');

afterEach(() => vi.unstubAllEnvs());

async function pagina(abrir: () => Promise<ReactElement>): Promise<string> {
  vi.stubEnv('MODO', 'hospedado');
  return renderToStaticMarkup(await abrir());
}

/** What a reader sees: the markup without tags, its entities undone, spaces collapsed. */
function texto(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

/** The markup of the `<section>` with this id. */
function secao(html: string, id: string): string {
  const id_ = html.indexOf(`id="${id}"`);
  expect(id_).toBeGreaterThanOrEqual(0);
  const ancora = html.lastIndexOf('<section', id_);
  return html.slice(ancora, html.indexOf('</section>', ancora));
}

/** The numbers of this markup marked as `afirmado` or `estimado`, with the pieces the app uses too. */
function numeros(html: string, origem: 'afirmado' | 'estimado'): string[] {
  return [...html.matchAll(new RegExp(`<span class="(?:[^"]* )?c-${origem}(?: [^"]*)?"[^>]*>([^<]*)</span>`, 'g'))].map((m) => m[1]);
}

describe('a página de venda (step 29, the landing of the Clio prototype)', () => {
  it('says the beta price and its conditions, and sends to sign in to subscribe', async () => {
    const html = await pagina(Inicio);
    const lido = texto(html);
    expect(lido).toContain('R$ 99 por trimestre');
    for (const trecho of ['travado', '15 vagas por trimestre', 'até 3 versões', '7 dias para desistir', 'Cancela quando quiser', 'sem senha'])
      expect(lido).toContain(trecho);
    const preco = secao(html, 'preco');
    expect(preco).toContain('<a class="btn btn-primary" href="/entrar">Assinar</a>');
    expect(preco).toContain('<a href="/entrar">Entrar</a>');
    expect(html).toContain('<a class="enter" href="/entrar">Entrar</a>');
  });

  it('says the price once, in "Quanto custa", after the pain and the before × after', async () => {
    const html = await pagina(Inicio);
    expect(html.match(/R\$ ?99/g)).toHaveLength(1);
    const preco = html.indexOf('R$ 99');
    expect(preco).toBeGreaterThan(html.indexOf('id="preco"'));
    expect(preco).toBeGreaterThan(html.indexOf('Nenhum diz por quê'));
    expect(preco).toBeGreaterThan(html.indexOf('Implementei a idempotência'));
    // Neither the buttons nor the folders repeat it.
    expect(html).not.toMatch(/POR TRIMESTRE/);
  });

  it('promises no made-up number, and does not promise the interview', async () => {
    const lido = texto(await pagina(Inicio));
    expect(lido).toContain('Nenhum número inventado.');
    expect(lido).toContain('A Clio não garante que esses e-mails cheguem.');
  });

  it('labels every block with companies, a job or a person as an invented example', async () => {
    const html = await pagina(Inicio);
    expect(secao(html, 'entrada')).toContain('exemplo: empresas inventadas');
    expect(texto(secao(html, 'virada'))).toContain('Os três bullets são do Rodrigo, uma persona de teste: ele não existe.');
    expect(secao(html, 'como')).toContain('exemplo inventado');
    const vaga = secao(html, 'vaga');
    for (const trecho of ['exemplo: vaga e pessoa inventadas', 'Lumen Ledger (empresa fictícia)', 'persona de teste, não existe'])
      expect(vaga).toContain(trecho);
    expect(secao(html, 'resposta')).toContain('exemplo: empresas inventadas');
    // Rodrigo's lines, never a real person's.
    expect(html).toContain('Implementei a idempotência na API de cobranças');
    expect(html).not.toContain('No currículo do Daniel');
  });

  it('marks what is not built yet as "em breve"', async () => {
    const breve = secao(await pagina(Inicio), 'em-breve');
    expect(breve).toContain('O seu pitch');
    expect(breve).toContain('Treino para a entrevista');
    expect(breve.match(/em breve/g)).toHaveLength(2);
  });

  it('sells the ATS reading nowhere: its tab says it does not exist yet, and nothing else in the example uses it', async () => {
    const vaga = secao(await pagina(Inicio), 'vaga');
    const lido = texto(vaga);
    expect(lido).toContain('Leitura do ATS em breve');
    expect(lido).toContain('A leitura do ATS ainda não existe no app.');
    expect(lido).toContain('recebe duas coisas');
    expect(lido).not.toMatch(/três coisas|9 de 12|trocando "plantão"|já entrou como/);

    const en = texto(secao(await pagina(InicioEn), 'vaga'));
    expect(en).toContain('ATS check coming soon');
    expect(en).toContain('The ATS check isn’t in the app yet.');
    expect(en).toContain('get two things back');
    expect(en).not.toMatch(/three things|9 of 12|swapping "plantão"|already went in as/i);
  });

  it('links the terms, the privacy policy and the source code in the footer, and offers the code beside the price', async () => {
    const html = await pagina(Inicio);
    const rodape = html.slice(html.indexOf('<footer'));
    expect(rodape).toContain('<a href="/termos">Termos de uso</a>');
    expect(rodape).toContain('<a href="/privacidade">Política de privacidade</a>');
    expect(rodape).toContain(`<a href="${CODIGO_FONTE}">Código-fonte</a>`);
    const preco = secao(html, 'preco');
    expect(texto(preco)).toContain('Prefere rodar na sua máquina? O código é aberto (AGPL)');
    expect(preco).toContain(`href="${CODIGO_FONTE}"`);
    expect(html).not.toMatch(/Docker|chave da API/);
  });

  it('no longer asks for an invitation', async () => {
    expect(texto(await pagina(Inicio))).not.toMatch(/teste fechado|grátis|código de convite/i);
  });

  it('is served whole, as the prototype: every rejection, the whole chat, the result of the job', async () => {
    const html = await pagina(Inicio);
    expect(html.match(/class="row unread/g)).toHaveLength(6);
    expect(html).not.toContain('is-waiting');
    expect(html).not.toContain('cvs-wait');
    expect(html).toContain('Limpar e rodar de novo');
    // The sound button waits for the client to know it can play; nothing plays on its own.
    expect(html).toContain('<button class="sound-btn spacer" type="button" id="sound-toggle" aria-pressed="false" hidden="">');
  });

  it('in English, at /en, says the same things', async () => {
    const html = await pagina(InicioEn);
    const lido = texto(html);
    expect(html).toMatch(/<div class="landing [^"]*" lang="en">/);
    expect(lido).toContain('R$ 99 per quarter');
    expect(html.match(/R\$ ?99/g)).toHaveLength(1);
    for (const trecho of ['locked in', '15 jobs per quarter', '7 days to change your mind', 'Cancel anytime', 'No made-up numbers.'])
      expect(lido).toContain(trecho);
    expect(secao(html, 'entrada')).toContain('example: made-up companies');
    expect(secao(html, 'vaga')).toContain('example: made-up job and person');
    expect(secao(html, 'preco')).toContain('<a class="btn btn-primary" href="/en/entrar">Subscribe</a>');
    const rodape = html.slice(html.indexOf('<footer'));
    for (const href of ['/termos', '/privacidade', CODIGO_FONTE]) expect(rodape).toContain(`href="${href}"`);
  });

  it('carries the tokens the app uses, in both languages', async () => {
    for (const abrir of [Inicio, InicioEn]) expect(await pagina(abrir)).toMatch(/<div class="landing clio-base [^"]*"/);
  });

  it.each([
    ['/', Inicio],
    ['/en', InicioEn],
  ])('at %s, marks where each number of the examples came from (V13)', async (_, abrir) => {
    const html = await pagina(abrir);
    const virada = secao(html, 'virada');
    expect(numeros(virada, 'estimado')).toEqual(['~30', expect.stringMatching(/^~30 /)]);
    expect(numeros(virada, 'afirmado')).toEqual(['none', '3', expect.stringMatching(/ 3 /)]);
    const como = secao(html, 'como');
    expect(numeros(como, 'estimado')).toEqual(['~30']);
    expect(numeros(como, 'afirmado')).toEqual(['1–2']);
    const vaga = secao(html, 'vaga');
    expect(numeros(vaga, 'estimado')).toEqual(['~30', '~30', '~2', '~']);
    expect(numeros(vaga, 'afirmado')).toEqual(['none', '3', '1–2', 'one']);
    // A browser paints a bare <mark> yellow, which would read as estimated.
    expect(virada).not.toContain('<mark');
  });

  it('marks the big ~30 as an estimate too, with no green line or words (V13)', async () => {
    for (const abrir of [Inicio, InicioEn]) {
      const html = await pagina(abrir);
      const arte = html.slice(html.indexOf('class="tilde-art"'), html.indexOf('id="h-numero"'));
      expect(numeros(arte, 'estimado')).toEqual(['~30']);
      expect(arte).not.toContain('--accent');
    }
  });

  it('leaves no "~N" of an example without its mark, in the modals too (V13)', async () => {
    for (const abrir of [Inicio, InicioEn]) {
      const html = await pagina(abrir);
      const breve = html.slice(html.indexOf('id="em-breve"'), html.indexOf('id="preco"'));
      expect(numeros(breve, 'estimado')).toEqual(['~30', '~30', '~30']);
      const semMarca = texto(html.replace(/<span class="[^"]*c-estimado[^"]*"[^>]*>[^<]*<\/span>/g, ''));
      // What is left is how long the pitch takes, not a number of the career.
      expect(semMarca.match(/~\d+[^.]{0,4}/g)).toEqual(['~2 min']);
    }
  });

  it('never says an estimate was stated: the pitch calls its ~30 estimated', async () => {
    const pt = await pagina(Inicio);
    expect(pt).toContain('>estimado</span>');
    expect(pt).toContain('com o “~30” marcado como estimado');
    expect(pt).not.toMatch(/>você disse<|algo que ele disse/);
    const en = await pagina(InicioEn);
    expect(en).toContain('>estimated</span>');
    expect(en).toContain('with the “~30” marked as estimated');
    expect(en).not.toMatch(/>you said<|something he said/);
  });

  it('switches to the same page in the other language', async () => {
    const pt = await pagina(Inicio);
    expect(pt).toContain('<a href="/" lang="pt-BR" aria-current="true" data-lang="pt">PT</a>');
    expect(pt).toContain('<a href="/en" lang="en" data-lang="en">EN</a>');
    const en = await pagina(InicioEn);
    expect(en).toContain('<a href="/en" lang="en" aria-current="true" data-lang="en">EN</a>');
  });

  it('in MODO=local sends to the home: there is nothing to sell', async () => {
    vi.stubEnv('MODO', 'local');
    await expect(Inicio()).rejects.toThrow(/NEXT_REDIRECT/);
    await expect(InicioEn()).rejects.toThrow(/NEXT_REDIRECT/);
  });
});
