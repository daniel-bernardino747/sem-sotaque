// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The product has been called Clio since the landing of step 29. The address, the repository and the Corpus file's format
 * keep the old name, so nothing people already have stops working.
 */

/** Sessions from before this day (midnight in Brasília) knew the old name. */
const NOME_NOVO_EM = new Date('2026-12-01T03:00:00Z');
/** The announcement's last moment: the end of 2026 in Brasília. */
const AVISO_ATE = new Date('2027-01-01T03:00:00Z');

export const AVISO_DO_NOME =
  'O sem-sotaque agora se chama Clio. É só o nome: a sua conta, os seus dados, o preço e o endereço continuam os mesmos. Os termos e a política de privacidade também passaram a usar o nome novo, e nada mais mudou neles.';

/** Whether the home announces the new name to a session created at `criadaEm`. */
export function mostraAvisoDoNome(criadaEm: Date, agora = new Date()): boolean {
  return criadaEm < NOME_NOVO_EM && agora < AVISO_ATE;
}
