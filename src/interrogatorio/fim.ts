// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The end of a conversation, and the buttons that open it again (V6). The plan
 * alone does not say it ended: "Terminei", the model and the spending cap can
 * end it with a subject still on it. So the time of the end is compared with
 * what came after it. The evaluator still decides what is asked. A Vaga's
 * conversation (step 16) runs on the same functions, with the Vaga's id.
 */
import { abrirConversaDaVaga, contarAlgoNovo, emRetomada, estadoDoPlano, retomar } from '@/avaliador';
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

/** What the evaluator's timeline says when the person opens a conversation. */
const ABERTURAS = ['retomou', 'contar_algo_novo', 'abriu_vaga'];

type DaSessao = Pick<Sessao, 'id' | 'estado'>;

async function lerConversa({ id, estado }: DaSessao, vagaId: string | null = null) {
  const [plano, fim, mensagens, decisoes] = await Promise.all([
    estadoDoPlano(id, vagaId),
    // The interrogation's end is not a Vaga's.
    vagaId ? null : fimDoInterrogatorio(id),
    mensagensDaSessao(id, vagaId),
    decisoesDaSessao(id, vagaId),
  ]);
  const ultima = mensagens.at(-1);
  const doTeto = ultima?.papel === 'assistente' && [DESPEDIDA_DO_TETO, DESPEDIDA_DO_TETO_NA_RETOMADA].includes(ultima.conteudo);
  const depoisDe = (quando: Date) =>
    [...mensagens, ...decisoes.filter((d) => ABERTURAS.includes(d.decisao))].some((x) => x.createdAt > quando);
  // In a retomada and in a Vaga, only the cap leaves a subject behind: its goodbye is that end.
  const ultimoFim = ultima?.conteudo === DESPEDIDA_DO_TETO_NA_RETOMADA && doTeto ? ultima.createdAt : fim?.em;
  return {
    plano,
    mensagens,
    terminou:
      (Boolean(vagaId) || emRetomada(estado)) &&
      // Until the first résumé, it is owed first. A Vaga's conversation does not wait for it.
      ((!vagaId && estado === 'gerando') || !plano?.assunto || (ultimoFim !== undefined && !depoisDe(ultimoFim))),
    /** The last thing said ended it, so no question waits for an answer. */
    despediu: doTeto || (fim?.por === 'modelo' && !mensagens.some((m) => m.createdAt > fim.em)),
  };
}

/** Whether the conversation ended and nobody opened it again (or, a Vaga's, ever). Only reads. */
export async function conversaTerminou(sessao: DaSessao, vagaId: string | null = null): Promise<boolean> {
  return (await lerConversa(sessao, vagaId)).terminou;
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

/** "Conversar sobre esta vaga": twice, it is one subject. */
export async function abrirConversa(sessaoId: string, vagaId: string): Promise<void> {
  await emSerie(sessaoId, async () => {
    const sessao = await sessaoPorId(sessaoId);
    if (!sessao) return;
    await abrirConversaDaVaga(sessaoId, vagaId);
    await voltarAoAssunto(sessao, vagaId);
  });
}

/**
 * The evaluator keeps a subject that is still open and records nothing, so
 * the conversation would still read as ended. This records the opening and,
 * when no question is waiting in it, has it owed one.
 */
async function voltarAoAssunto(sessao: DaSessao, vagaId: string | null = null): Promise<void> {
  const { terminou, plano, mensagens, despediu } = await lerConversa(sessao, vagaId);
  if (!terminou || !plano?.assunto) return;
  if (despediu) await gravarPlano(sessao.id, { ...plano, assunto: { ...plano.assunto, desde: mensagens.length } }, vagaId);
  const { tipo, id } = plano.assunto;
  await registrarDecisao(sessao.id, {
    vagaId,
    gatilho: 'retomada',
    assunto: null,
    decisao: vagaId ? 'abriu_vaga' : 'retomou',
    motivo: 'a pessoa voltou à conversa: o assunto em que ela terminou',
    cobertura: plano.cobertura,
    proximo: { tipo, id },
    backend: 'pessoa',
    erro: null,
  });
}
