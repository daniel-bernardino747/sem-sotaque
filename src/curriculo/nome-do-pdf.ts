// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The file name of a downloaded résumé (step 42): what the recruiter sees in
 * the ATS and in their downloads, so it says whose résumé it is and, for a
 * Vaga, for which job. A Vaga's is `<empresa>--<pessoa>-<cargo>.pdf`, the
 * general one `<pessoa>-resume.pdf`, all in kebab case without accents, and
 * the role without its seniority word. A part missing falls back to the old
 * name (`resume-v3.pdf`, `resume-vaga-v2.pdf`).
 */
const SENIORIDADE = new Set(['junior', 'jr', 'mid', 'level', 'midlevel', 'senior', 'sr', 'pleno', 'staff', 'principal', 'trainee', 'intern', 'estagiario', 'estagiaria']);

const palavras = (texto: string | null | undefined) =>
  (texto ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const kebab = (texto: string | null | undefined) => palavras(texto).join('-');

export function nomeDoPdf(dados: {
  nome: string;
  versao: number;
  vaga?: { empresa: string | null; cargo: string | null };
}): string {
  const pessoa = kebab(dados.nome);
  if (!dados.vaga) return pessoa ? `${pessoa}-resume.pdf` : `resume-v${dados.versao}.pdf`;
  const empresa = kebab(dados.vaga.empresa);
  const cargo = palavras(dados.vaga.cargo)
    .filter((p) => !SENIORIDADE.has(p))
    .join('-');
  return pessoa && empresa && cargo ? `${empresa}--${pessoa}-${cargo}.pdf` : `resume-vaga-v${dados.versao}.pdf`;
}

/** The person's name as the delivered Selection printed it, or '' when it has none. */
export function nomeDaPessoa(selection: unknown): string {
  const nome = (selection as { header?: { name?: unknown } } | null)?.header?.name;
  return typeof nome === 'string' ? nome : '';
}
