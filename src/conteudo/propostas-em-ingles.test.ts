// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The English legal texts are only a proposal (V24), in
 * `docs/propostas/textos-legais-en/`. What a test can hold of a translation:
 * the same blocks in the same order, with the same numbers, names and
 * contacts. Whether it says the same thing is for a person to review.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { comLingua, CONSENTIMENTO_VAGAS_VERSAO, CONSENTIMENTO_VERSAO, textoDoConsentimento, type Trecho } from './consentimento';
import { blocos, documento, type Bloco } from './documento';

const RAIZ = resolve(__dirname, '..', '..');
const PROPOSTAS = join(RAIZ, 'docs', 'propostas', 'textos-legais-en');

const emPortugues = (nome: string) => readFileSync(join(RAIZ, 'src', 'conteudo', nome), 'utf8');
const emIngles = (nome: string) => readFileSync(join(PROPOSTAS, nome), 'utf8');

/** Each text in Portuguese and its proposal. */
const TEXTOS: [portugues: string, proposta: string][] = [
  ['termos.md', 'proposta-termos.en.md'],
  ['privacidade.md', 'proposta-privacidade.en.md'],
  ['consentimento-v4.md', 'proposta-consentimento-v4.en.md'],
  ['consentimento-vagas-v2.md', 'proposta-consentimento-vagas-v2.en.md'],
];

const NOMES =
  /Clio|sem-sotaque|Daniel|DB Software Solutions LTDA|Anthropic|Claude|TypeSafe|Stripe|GitHub|Google|LinkedIn|Hostinger|Corpus|CNPJ|LGPD|ANPD|API|R\$|[\w.]+@[\w.]+\w/g;

const texto = (trechos: Trecho[]) => trechos.map((t) => t.texto).join('');

interface Linha {
  tipo: Bloco['tipo'];
  texto: string;
  negritos: number;
}

/** One line per heading, paragraph or list item, in order: what a translation keeps one to one. */
function linhas(bs: Bloco[]): Linha[] {
  return bs.flatMap((b): Linha[] => {
    if (b.tipo === 'titulo' || b.tipo === 'secao') return [{ tipo: b.tipo, texto: b.texto, negritos: 0 }];
    const itens = b.tipo === 'lista' ? b.itens : [b.trechos];
    return itens.map((i) => ({ tipo: b.tipo, texto: texto(i), negritos: i.filter((t) => t.negrito).length }));
  });
}

/** What no translation changes, whatever the word order. */
const fixos = (t: string) => ({
  numeros: (t.match(/\d+/g) ?? []).sort(),
  nomes: (t.match(NOMES) ?? []).sort(),
});

describe.each(TEXTOS)('%s in English', (portugues, proposta) => {
  it('has the same blocks, in the same order, each with the same bold runs, numbers, names and contacts', () => {
    const resumo = (md: string) =>
      linhas(blocos(md)).map((l, i) => ({ linha: i, tipo: l.tipo, negritos: l.negritos, ...fixos(l.texto) }));
    expect(resumo(emIngles(proposta))).toEqual(resumo(emPortugues(portugues)));
  });
});

/** Every file under `pasta`, as a path from the repository's root. */
const arquivos = (pasta: string) =>
  readdirSync(join(RAIZ, pasta), { recursive: true, withFileTypes: true })
    .filter((a) => !a.isDirectory())
    .map((a) => relative(RAIZ, join(a.parentPath, a.name)).replaceAll('\\', '/'));

/** What the app runs or serves: the code, its texts, the scripts and the public files, tests aside. */
const doApp = () =>
  [...['src', 'scripts', 'public'].flatMap(arquivos), 'next.config.ts', 'package.json'].filter(
    (a) => /\.(tsx?|mjs|js|json|md|css|html|txt|py)$/.test(a) && !/\.test\.tsx?$/.test(a),
  );

/** One space for any run of blanks, so a copy in a wrapped string is still found. */
const corrido = (t: string) => t.replace(/\s+/g, ' ');

/**
 * Until Daniel approves them (#35). The approval adds new files to
 * `src/conteudo` and takes this block out, on purpose.
 */
describe('the proposals are not in the app', () => {
  it('nothing the app runs or serves names them or holds a long sentence of them, word for word', () => {
    // The address is the same in both languages: it is no sign of the English text.
    const frasesSoDoIngles = TEXTOS.flatMap(([portugues, proposta]) =>
      linhas(blocos(emIngles(proposta)))
        .flatMap((l) => l.texto.split(/(?<=[.:])\s/))
        .filter((frase) => frase.length >= 60 && !emPortugues(portugues).includes(frase)),
    );
    expect(frasesSoDoIngles.length).toBeGreaterThan(40);
    const marcas = ['textos-legais-en', 'docs/propostas', ...TEXTOS.map(([, p]) => p), ...frasesSoDoIngles].map(corrido);
    const achados = doApp().flatMap((a) => {
      const conteudo = corrido(readFileSync(join(RAIZ, a), 'utf8'));
      return marcas.filter((m) => conteudo.includes(m)).map((m) => `${a}: ${m}`);
    });
    expect(achados).toEqual([]);
  });

  it('no English consent is where the server reads one', () => {
    for (const versao of ['v4', 'vagas-v2']) {
      expect(() => textoDoConsentimento(comLingua(versao, 'en'))).toThrow('ENOENT');
    }
  });

  it('what is offered is still the Portuguese these proposals translate', () => {
    expect([CONSENTIMENTO_VERSAO, CONSENTIMENTO_VAGAS_VERSAO]).toEqual(['v4', 'vagas-v2']);
    for (const pagina of ['termos', 'privacidade'] as const) expect(documento(pagina)).toEqual(blocos(emPortugues(`${pagina}.md`)));
  });
});

/**
 * The SHA-256 of each Portuguese text. An accepted consent never changes: a
 * new text is a new file. The terms and the policy can change, with Daniel's
 * approval: then the English changes with them, and so does the hash here.
 * Their two hashes are for the proposal: #35 decides whether they stay.
 */
const SHA256_DO_PORTUGUES = {
  'consentimento-rodada-v1.md': 'ab5104a0be538b0f7f9f67397e2068ca56cd5dd8b48691ad7d1dcca8ecd57a65',
  'consentimento-v1.md': '10dfa045c2589d6cc77228b924d845f7928495ef3103fe9a3dc33836f1ae2d28',
  'consentimento-v2.md': 'c7b47c96ec03aba2c9afc4aa1005cfa9e01d77b7c82562d423102e4a52f0e3a6',
  'consentimento-v3.md': '55be6f1efa2fe7ad6f6a9407da6d7dbf60b4c1eebe47a6bab3cfc0a00291551e',
  'consentimento-v4.md': 'f985091d27f01d4b7675c9ad006e4a22b807a1a73183836fe4fc0151a5bb3db8',
  'consentimento-vagas-v1.md': '18da321b94cb208ef46706bfde4b92514e368dbd0bee75464060e9beae998415',
  'consentimento-vagas-v2.md': 'b9e00cf01ce99db18f0ff5a39eea6e2150cc70b272ed577ee27f4278c2c9188b',
  'privacidade.md': '9c591973019b095f8ddbe046a64d63847b83fd2b2ea5dfb3037095371b16cfa7',
  'termos.md': '79ec3f8ddd8392ecc01eb34dd8e3836b8f1d7874c1c7456586a92bde8473d0c5',
};

describe('the Portuguese texts', () => {
  it.each(Object.entries(SHA256_DO_PORTUGUES))('%s is unchanged', (nome, sha256) => {
    const conteudo = emPortugues(nome).replaceAll('\r\n', '\n');
    expect(createHash('sha256').update(conteudo).digest('hex')).toBe(sha256);
  });
});
