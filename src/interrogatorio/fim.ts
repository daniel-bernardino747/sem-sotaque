// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The end of the general conversation, and the two buttons that open it again
 * (V6). The plan alone does not say it ended: "Terminei", the model and the
 * spending cap end it with a subject still on it. So the time of the end is
 * compared with what came after it. `retomar` and `contarAlgoNovo` still
 * decide what is asked.
 */
import { contarAlgoNovo, emRetomada, estadoDoPlano, retomar } from '@/avaliador';
import {
  decisoesDaSessao,
  fimDoInterrogatorio,
  gravarPlano,
  mensagensDaSessao,
  registrarDecisao,
  sessaoPorId,
  type Sessao,
} from '@/db';

import { emSerie } from './trava';
import { DESPEDIDA_DO_TETO, DESPEDIDA_DO_TETO_NA_RETOMADA } from './turno';

/** What the evaluator's timeline says when the person opens the conversation again. */
const ABERTURAS = ['retomou', 'contar_algo_novo'];

async function lerConversa({ id, estado }: Pick<Sessao, 'id' | 'estado'>) {
  const [plano, fim, mensagens, decisoes] = await Promise.all([
    estadoDoPlano(id),
    fimDoInterrogatorio(id),
    mensagensDaSessao(id),
    decisoesDaSessao(id),
  ]);
  const ultima = mensagens.at(-1);
  const doTeto = ultima?.papel === 'assistente' && [DESPEDIDA_DO_TETO, DESPEDIDA_DO_TETO_NA_RETOMADA].includes(ultima.conteudo);
  const depoisDe = (quando: Date) =>
    [...mensagens, ...decisoes.filter((d) => ABERTURAS.includes(d.decisao))].some((x) => x.createdAt > quando);
  // In a retomada, only the cap leaves a subject behind: its goodbye is that end.
  const ultimoFim = ultima?.conteudo === DESPEDIDA_DO_TETO_NA_RETOMADA && doTeto ? ultima.createdAt : fim?.em;
  return {
    plano,
    mensagens,
    terminou:
      emRetomada(estado) &&
      // Until the first résumé, it is owed first.
      (estado === 'gerando' || !plano?.assunto || (ultimoFim !== undefined && !depoisDe(ultimoFim))),
    /** The last thing said ended it, so no question waits for an answer. */
    despediu: doTeto || (fim?.por === 'modelo' && !mensagens.some((m) => m.createdAt > fim.em)),
  };
}

/** Whether the conversation ended and nobody opened it again. Only reads. */
export async function conversaTerminou(sessao: Pick<Sessao, 'id' | 'estado'>): Promise<boolean> {
  return (await lerConversa(sessao)).terminou;
}

/**
 * "Continuar a conversa" or "Contar algo novo", by the rules of step 14, one
 * at a time per session. Two taps or two tabs open one subject: `vista` is how
 * many messages the conversation had on the screen that says it ended, and
 * only that same end is opened again. The home does not say (null): there, the
 * same button does nothing again until the person has answered.
 */
export async function reabrirConversa(sessaoId: string, como: 'continuar' | 'novo', vista: number | null): Promise<void> {
  await emSerie(sessaoId, async () => {
    // Read here: the tap may have waited for a turn, or for the other tap.
    const sessao = await sessaoPorId(sessaoId);
    const estados = como === 'novo' ? ['interrogando', 'pronto', 'encerrado'] : ['pronto', 'encerrado'];
    if (!sessao || !estados.includes(sessao.estado)) return;
    const { terminou, plano, mensagens } = await lerConversa(sessao);
    if (vista !== null && !(terminou && mensagens.length === vista)) return;
    const atual = plano?.assunto;
    if (!terminou && atual && atual.tipo !== 'oferta') {
      const semResposta = !mensagens.slice(atual.desde).some((m) => m.papel !== 'assistente');
      if (semResposta && (como === 'continuar' || atual.tipo === 'novo')) return;
    }

    if (como === 'novo') await contarAlgoNovo(sessaoId);
    else {
      await retomar(sessaoId);
      if (terminou) await voltarAoAssunto(sessao);
    }
  });
}

/**
 * `retomar` keeps a subject that is still open and records nothing, so the
 * conversation would still read as ended. This records the opening and, when
 * no question is waiting in it, has it owed one.
 */
async function voltarAoAssunto(sessao: Pick<Sessao, 'id' | 'estado'>): Promise<void> {
  const { terminou, plano, mensagens, despediu } = await lerConversa(sessao);
  if (!terminou || !plano?.assunto) return;
  if (despediu) await gravarPlano(sessao.id, { ...plano, assunto: { ...plano.assunto, desde: mensagens.length } });
  const { tipo, id } = plano.assunto;
  await registrarDecisao(sessao.id, {
    gatilho: 'retomada',
    assunto: null,
    decisao: 'retomou',
    motivo: 'a pessoa voltou à conversa: o assunto em que ela terminou',
    cobertura: plano.cobertura,
    proximo: { tipo, id },
    backend: 'pessoa',
    erro: null,
  });
}
