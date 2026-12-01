// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The consent text a Tester accepts before anything else. Each version is its
 * own file (`consentimento-<versao>.md`) and never changes once someone has
 * accepted it: the session records which version they read. A new text is a
 * new file and a new `CONSENTIMENTO_VERSAO`.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const CONSENTIMENTO_VERSAO = 'v4';

/** The languages a consent text may be accepted in (V24). */
export type LinguaDoTexto = 'pt' | 'en';

/**
 * The only place that reads the language of an accepted version: the text it
 * names and the language it was read in. Without a suffix it is Portuguese,
 * as every version recorded before V24. Only a numbered text (`v4`,
 * `rodada-v1`) has a translation: `local` is no text, and any other suffix
 * stays in `texto`, a version no rule knows.
 */
export function separarLingua(versao: string): { texto: string; lingua: LinguaDoTexto } {
  const texto = /^((?:[a-z]+-)?v[0-9]+)-en$/.exec(versao)?.[1];
  return texto === undefined ? { texto: versao, lingua: 'pt' } : { texto, lingua: 'en' };
}

/** The version to record for a numbered `texto` read in `lingua`: what `separarLingua` reads back. Never for `local`. */
export function comLingua(texto: string, lingua: LinguaDoTexto): string {
  return lingua === 'pt' ? texto : `${texto}-${lingua}`;
}

/** Every version recorded for `texto`, one per language: what a query compares with. */
export function emCadaLingua(texto: string): string[] {
  return [comLingua(texto, 'pt'), comLingua(texto, 'en')];
}

/**
 * The text a v1 session mid-interrogation is shown again (step 10). It stays
 * v2 after v3: what it asks is the TypeSafe, and `MUDOU_NO_V2` says so.
 */
export const REACEITE_VERSAO = 'v2';

/**
 * What changed from v1 to v2, for a session that began on v1 and is shown v2
 * mid-interrogation (step 10). Its English comes only with the approval (#35).
 */
export const MUDOU_NO_V2: { pt: string; en?: string } = {
  pt: 'Mudou uma coisa desde que você começou: agora uma segunda empresa, a TypeSafe, lê trechos das suas respostas, sem o seu nome nem o nome das empresas, para decidir quando passar para o próximo assunto. Se você não aceitar, a conversa segue do mesmo jeito, só sem essa avaliação.',
};

/**
 * The separate consent for the Vagas (step 15, P19), asked at the first
 * "Achei uma vaga". Not a new `CONSENTIMENTO_VERSAO`: the entry version
 * decides the evaluator. v2 (step 22): Daniel reads a Vaga only with the
 * reading opt-in, like the rest.
 */
export const CONSENTIMENTO_VAGAS_VERSAO = 'vagas-v2';

/**
 * When the policy that keeps errors and frictions (step 26) applies to every
 * session: the deploy plus the 7 days the banner at the home announces.
 * Midnight in Brasília. Before it, only a session that accepted v4 records them.
 */
export const ERROS_VALEM_A_PARTIR = new Date('2026-11-13T03:00:00Z');

/**
 * The texts (and `local`) that let a session's errors be recorded before the
 * date: v1 to v3 said nothing about them. Who is in, not who is out: a version
 * nobody knows allows nothing. A new text goes here only if it says so.
 * `local` and the `vagas-*` texts, which say nothing about it, are here
 * because they always counted: no accepted version changes meaning (V24).
 * No session records a `vagas-*` version.
 */
const COM_ERROS = new Set(['v4', 'rodada-v1', 'vagas-v1', 'vagas-v2', 'local']);

/**
 * Whether a session's errors and frictions are recorded (step 26, decision 9):
 * from the consent for a version in `COM_ERROS`, from `ERROS_VALEM_A_PARTIR`
 * for any other (an older text, an unknown one, or none accepted yet).
 */
export function gravaErrosEAtritos(versao: string | null, agora = new Date()): boolean {
  if (versao !== null && COM_ERROS.has(separarLingua(versao).texto)) return true;
  return agora.getTime() >= ERROS_VALEM_A_PARTIR.getTime();
}

/** What the banner says. The date is `ERROS_VALEM_A_PARTIR`'s, in Brasília. */
export const AVISO_DA_POLITICA = `A política de privacidade muda em ${ERROS_VALEM_A_PARTIR.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })}: a partir desse dia, quando algo der errado, eu guardo o tipo do erro e a tela ou a etapa em que ele aconteceu, ligados à sua conta, por 90 dias. Nunca o texto da sua conversa ou do seu currículo. Apagar os seus dados apaga isso também.`;

/**
 * The banner at the home (step 26, decision 9): a session that accepted a
 * version out of `COM_ERROS` (a text before v4, or an unknown one) is told
 * what changes in the policy, and when, until that date. A v4 session read it
 * in its consent; one that has not accepted yet will.
 */
export function mostraAvisoDaPolitica(versao: string | null, agora = new Date()): boolean {
  return versao !== null && !gravaErrosEAtritos(versao, agora);
}

/**
 * The texts (and `local`) the evaluator may run for: v1 did not name the
 * TypeSafe. Who is in, as in `COM_ERROS`, with the same exceptions: a new
 * text goes here only if it names it.
 */
const COM_AVALIADOR = new Set(['v2', 'v3', 'v4', 'rodada-v1', 'vagas-v1', 'vagas-v2', 'local']);

/** Whether the evaluator may run: only for a version in `COM_AVALIADOR`. */
export function aceitouAvaliador(versao: string | null): boolean {
  return versao !== null && COM_AVALIADOR.has(separarLingua(versao).texto);
}

/**
 * v1 and v2 said "o Daniel lê tudo", with no box of its own: accepting them is
 * the opt-in to the reading (step 22). From v3 the reading is a separate box.
 */
export function textoIncluiLeitura(versao: string): boolean {
  const { texto } = separarLingua(versao);
  return texto === 'v1' || texto === 'v2';
}

/** The text of the free round (step 30). No screen shows it until step 31. */
export const CONSENTIMENTO_RODADA_VERSAO = 'rodada-v1';

/** What every version of the round's text begins with, in any language: what a query compares with. */
export const PREFIXO_DA_RODADA = 'rodada-';

/** The free round's own consent (R11), `rodada-*`: the one whose data the 90-day cleanup erases. */
export function textoDaRodada(versao: string | null): boolean {
  return versao !== null && separarLingua(versao).texto.startsWith(PREFIXO_DA_RODADA);
}

export interface Trecho {
  texto: string;
  negrito: boolean;
}

/** The little Markdown the consent text uses: paragraphs and `**bold**`. */
export function paragrafos(md: string): Trecho[][] {
  return md
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) =>
      p
        .split(/\*\*(.+?)\*\*/)
        .map((texto, i) => ({ texto, negrito: i % 2 === 1 }))
        .filter((t) => t.texto),
    );
}

const arquivoDaVersao = (versao: string) => path.join(process.cwd(), 'src', 'conteudo', `consentimento-${versao}.md`);

/**
 * The version of `texto` to offer in `lingua`. English needs its own file, and
 * only an approved text becomes one (V24, #35); the second acceptance of v1
 * also needs what changed. Without them, it is the Portuguese. The lock is
 * `linguaAtual`'s: pass what it answers, never the cookie.
 */
export function versaoNaLingua(texto: string, lingua: LinguaDoTexto): string {
  const versao = comLingua(texto, lingua);
  const completa = existsSync(arquivoDaVersao(versao)) && (texto !== REACEITE_VERSAO || MUDOU_NO_V2[lingua]);
  return completa ? versao : texto;
}

export function textoDoConsentimento(versao = CONSENTIMENTO_VERSAO): Trecho[][] {
  return paragrafos(readFileSync(arquivoDaVersao(versao), 'utf8'));
}
