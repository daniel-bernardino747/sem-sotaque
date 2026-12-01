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
  /** What one rule of the landing gives a property. */
  const valor = (seletor: string, nome: string) => {
    const regra = landing.split('}').find((r) => r.trim().startsWith(`.landing ${seletor}{`));
    return new RegExp(`(?:^|[;{\\s])${nome}:([^;]+)`).exec(regra ?? '')?.[1] ?? '';
  };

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
