// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Whether the general conversation has ended and nobody opened it again (V6).
 * The plan alone does not say: "Terminei", the model and the spending cap end
 * the interrogation with a subject still on it. So the time of the end is
 * compared with what came after it. Only reads.
 */
import { emRetomada, estadoDoPlano } from '@/avaliador';
import { decisoesDaSessao, fimDoInterrogatorio, mensagensDaSessao, type Sessao } from '@/db';

/** What the evaluator's timeline says when the person opens the conversation again. */
const ABERTURAS = ['retomou', 'contar_algo_novo'];

export async function conversaTerminou(sessao: Pick<Sessao, 'id' | 'estado'>): Promise<boolean> {
  if (!emRetomada(sessao.estado)) return false;
  // Until the first résumé, it is owed first.
  if (sessao.estado === 'gerando') return true;
  const [plano, fim, mensagens, decisoes] = await Promise.all([
    estadoDoPlano(sessao.id),
    fimDoInterrogatorio(sessao.id),
    mensagensDaSessao(sessao.id),
    decisoesDaSessao(sessao.id),
  ]);
  if (!plano?.assunto) return true;
  if (!fim) return false;
  const aberturas = decisoes.filter((d) => ABERTURAS.includes(d.decisao));
  return ![...mensagens, ...aberturas].some((x) => x.createdAt > fim.em);
}
