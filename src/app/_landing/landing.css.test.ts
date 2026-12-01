// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const ler = (arquivo: string) => readFileSync(path.join(__dirname, arquivo), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const landing = ler('landing.css');
const tokens = [...ler('../_visual/tokens.css').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, nome, valor]) => ({ nome, valor }));

/** `#FFF` and `#ffffff` are the same colour. */
const inteira = (hex: string) => hex.toLowerCase().replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');
const cores = new Set(tokens.filter((t) => /^#/.test(t.valor)).map((t) => inteira(t.valor)));
const copiadas = (texto: string) => [...texto.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map((m) => inteira(m[0])).filter((c) => cores.has(c));

const emTodaLargura = landing.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '');
/** What the landing gives a property, by its last rule for that selector: at any width, or in the CSS given. */
const valor = (seletor: string, nome: string, css = emTodaLargura) => {
  const regras = css.split('}').filter((r) => r.trim().startsWith(`.landing ${seletor}{`));
  return regras.flatMap((r) => new RegExp(`(?:^|[;{\\s])${nome}:([^;]+)`).exec(r)?.[1] ?? []).at(-1) ?? '';
};

describe('the landing stands on the tokens of the app (V18)', () => {
  it('sets no variable the tokens already set', () => {
    expect(tokens.length).toBeGreaterThan(15);
    expect(tokens.filter((t) => new RegExp(`${t.nome}\\s*:`).test(landing)).map((t) => t.nome)).toEqual([]);
  });

  it('repeats no colour of the tokens in its CSS, but for the html and body, which are outside `clio-base`', () => {
    const fora = /html:has\(\.landing\),body:has\(\.landing\)\{background:#[0-9a-f]{6}\}/;
    expect(fora.exec(landing)?.[0]).toContain(tokens.find((t) => t.nome === '--bg')?.valor);
    expect(copiadas(landing.replace(fora, ''))).toEqual([]);
  });

  it('repeats no colour of the tokens in its components', () => {
    const fontes = readdirSync(__dirname).filter((a) => a.endsWith('.tsx'));
    expect(fontes.length).toBeGreaterThan(5);
    expect(fontes.flatMap((a) => copiadas(ler(a)).map((c) => `${a}: ${c}`))).toEqual([]);
  });
});

describe('where a number came from, on the landing (V13)', () => {
  it('is said by the pieces of the app: no rule of the landing paints it green, or draws its line', () => {
    const regras = [...landing.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, seletor]) => /\.(ab-n|cvs-est|uv-est|tilde-\w+|an-origem)\b/.test(seletor));
    expect(regras.length).toBeGreaterThan(3);
    expect(regras.filter(([, , corpo]) => /--(accent|uv-ok)|dotted|dashed|border:|border-bottom:/.test(corpo)).map((r) => r[0].trim())).toEqual([]);
  });
});

describe('the labels of "Antes e depois de um bullet"', () => {
  it('fit between the lines at any size of the text: the room is in px, as they are', () => {
    const [, distancia] = /^calc\(100% \+ (\d+)px\)$/.exec(valor('.ab-n::after', 'top')) ?? [];
    const [, letra] = /^600 (\d+)px\/1 /.exec(valor('.ab-n::after', 'font')) ?? [];
    const [, folga] = /^(\d+)px /.exec(valor('.ab-n::after', 'padding')) ?? [];
    const etiqueta = Number(distancia) + Number(letra) + 2 * Number(folga);
    expect(etiqueta).toBe(18);

    // A mark's box, and then the room. The border under an estimate takes 2 px of it.
    const caixa = valor('.ab-n', 'line-height');
    const [, linha, espaco] = /\/calc\(([\d.]+)em \+ (\d+)px\) /.exec(valor('.ab-depois p', 'font')) ?? [];
    expect(linha).toBe(caixa);
    expect(Number(espaco)).toBeGreaterThanOrEqual(etiqueta + 2);
  });
});

describe('the touch areas (V12): 44px, and the look stays', () => {
  /** What the landing has only at some widths. */
  const em = (largura: string) =>
    [...landing.matchAll(new RegExp(`@media \\(${largura}\\)\\{((?:[^{}]*\\{[^{}]*\\})*)`, 'g'))].map((m) => m[1]).join('');
  const AO_REDOR = 'min(0px,50% - 22px)';

  it('a control with its own background, or in the bar on top, has an area of 44px around its middle', () => {
    const [, seletores = ''] = /\.landing :where\(([^)]+)\)\{position:relative\}/.exec(landing) ?? [];
    expect(seletores.split(',')).toEqual(
      expect.arrayContaining(['.brand', '.btn-small', '.sound-btn', '.sched-x', '.bs-testar', '.bs-exemplos button', '.bs-pe a']),
    );
    expect(landing).toContain(`.landing :where(${seletores})::after{content:"";position:absolute;inset:${AO_REDOR}}`);
  });

  it('so do the folders, when they are a strip, inside the padding of what cuts them', () => {
    expect(valor('.folders ul a', 'position', em('max-width:900px'))).toBe('relative');
    expect(valor('.folders ul a::after', 'inset', em('max-width:900px'))).toBe(AO_REDOR);
    // A folder is 14px x 1.55 + 2 x 7px = 35.7px: the area needs 4.15px on each side.
    const [, acima] = /^(\d+)px /.exec(valor('.folders ul', 'padding', em('max-width:900px'))) ?? [];
    expect(Number(acima)).toBeGreaterThanOrEqual((44 - (14 * 1.55 + 2 * 7)) / 2);
  });

  it('PT and EN touch each other: each area grows away from the other', () => {
    expect(landing).toMatch(/:where\([^)]*\.lang-switch a\)::after/);
    const lados = (qual: string) => [valor(`.lang-switch a:${qual}-child::after`, 'left'), valor(`.lang-switch a:${qual}-child::after`, 'right')];
    expect(lados('first')).toEqual(['min(0px,100% - 44px)', '0']);
    expect(lados('last')).toEqual(['0', 'min(0px,100% - 44px)']);
  });

  it('the search field, which cannot have a ::after, is 44px itself, in the middle of a box of 40px', () => {
    expect(valor('.search input', 'height')).toBe('44px');
    expect(valor('.search input', 'background')).toBe('none');
    expect([valor('.search', 'height'), valor('.search', 'align-items')]).toEqual(['40px', 'center']);
  });

  /** The area of a text button: [above the bottom of its text, at its sides, below that], in px. It is in the flow, so its margins must undo its height. */
  const doTexto = (margem: string) => {
    const [acima, lado, abaixo = NaN] = margem.split(' ').map((m) => 0 - parseFloat(m));
    expect(acima + abaixo).toBe(44);
    return [acima, lado, abaixo];
  };
  const [, deTexto = '', caixa = ''] = /\.landing :where\(([^)]+)\)::after\{(content:"";display:block;[^}]+)\}/.exec(landing) ?? [];

  it('a text button is not positioned: its area is in the flow, and takes no room', () => {
    expect(deTexto.split(',')).toContain('.linkbtn');
    expect(caixa).toMatch(/^content:"";display:block;position:relative;height:44px;margin:/);
    const [acima, lado, abaixo] = doTexto(/margin:(.+)$/.exec(caixa)?.[1] ?? '');
    // Its text is 18px high: 13px on each side.
    expect(acima - 18).toBe(abaixo);
    // "Clear" is the narrowest, 34.8px of text.
    expect(34.8 + 2 * lado).toBeGreaterThanOrEqual(44);
  });

  it('the cards of the reply float over the area of its button, and do not take its touch; the button stays under them', () => {
    expect(valor('.okm-tools .linkbtn::after', 'z-index')).toBe('1');
    expect(landing).not.toMatch(/\.okm-tools \.linkbtn\{/);
  });

  it('"Veja mais" and the "again" of the chat, right under a text, grow more downwards', () => {
    expect(deTexto.split(',')).toContain('.sched-more');
    const [acima, , abaixo] = doTexto(valor(':is(.sched-more,.cvs-tools .linkbtn)::after', 'margin'));
    // "Veja mais" is one line of 14.5px x 1.55, and the list cuts what leaves the 16px under it.
    expect(acima - 14.5 * 1.55).toBeLessThan(6);
    expect(abaixo).toBeLessThanOrEqual(parseFloat(valor('.scheduled li', 'padding')));
    // The "again" of the chat has 4px of padding and a text of 16px: its area is 8px above it, and 12px below.
    expect([acima - 16 - 4, abaixo - 4]).toEqual([8, 12]);
  });

  it('the examples of "Antes e depois" may take two lines, 42px apart: the last one grows down, the others up', () => {
    expect(deTexto.split(',')).toContain('.ab-aba');
    // 36px, with 14px of text in the middle: 11px on each side of it, and 15px at its sides.
    expect(valor('.ab-aba', 'min-height')).toBe('36px');
    const cresce = ([acima, lado, abaixo]: number[]) => ({ acima: acima - 14 - 11, lado, abaixo: abaixo - 11 });
    expect(cresce(doTexto(valor('.ab-aba::after', 'margin')))).toEqual({ acima: 8, lado: 15, abaixo: 0 });
    expect(cresce(doTexto(valor('.ab-aba:last-child::after', 'margin')))).toEqual({ acima: 0, lado: 15, abaixo: 8 });
  });

  it('a link of the footer is a box with the size and the place of its text, so its area can be in the flow', () => {
    expect(deTexto.split(',')).toContain('.foot-in a');
    expect(valor('.foot-in a', 'line-height')).toBe('normal');
    // The line is as high as it was, and the browser rounds the room above a text down: (14.5 x 1.55 - 18) / 2 is 2.2.
    const [, linha] = /\.landing\{[^}]*line-height:([\d.]+)/.exec(landing) ?? [];
    expect(valor('.foot-in li', 'height')).toBe(`${linha}em`);
    expect(valor('.foot-in li', 'padding-top')).toBe(`${Math.floor((14.5 * Number(linha) - 18) / 2)}px`);
  });

  it('on a phone, the links of the footer may take two lines, 28.5px apart: the last one grows down, the others up', () => {
    const celular = em('max-width:480px');
    const outros = doTexto(valor('.foot-in a::after', 'margin', celular));
    const ultimo = doTexto(valor('.foot-in li:last-child a::after', 'margin', celular));
    // From the bottom of a text in the first line to the bottom of the one under it: a line, and the 6px gap. Between the two
    // areas, 3px or more: closer than that, Chrome gave a touch in a corner of the last one to the link above.
    expect(14.5 * 1.55 + 6 - (outros[2] + ultimo[0])).toBeGreaterThanOrEqual(3);
    expect([outros[1], ultimo[1]]).toEqual([0, 0]);
  });

  it('on a desktop, the first and the last folder grow outwards; no folder is positioned, so none covers a focus ring', () => {
    const largo = em('min-width:901px');
    expect(valor('.folders ul', 'position', largo)).toBe('relative');
    expect(largo).not.toMatch(/\.folders [^{]*a\{/);
    // A folder is 15px x 1.55 + 2 x 8px = 39.25px, and the area starts 5px outside it.
    expect([valor('.folders li:is(:first-child,:last-child) a::after', 'inset', largo), valor('.folders li:last-child a::after', 'inset', largo)]).toEqual(['-5px 0 auto', 'auto 0 -5px']);
    expect(15 * 1.55 + 2 * 8 + 5).toBeGreaterThanOrEqual(44);
  });
});
