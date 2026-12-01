// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The end of a conversation, and the buttons that open it again (V6). The plan
 * alone does not say it ended: "Terminei", the model and the spending cap can
 * end it with a subject still on it. So the time of the end is compared with
 * what came after it. The evaluator still decides what is asked. A Vaga's
 * conversation (step 16) runs on the same functions, with the Vaga's id.
 */
import { abrirConversaDaVaga, contarAlgoNovo, emRetomada, estadoDoPlano, filaAberta, retomar } from '@/avaliador';
import {
  corpusDaSessao,
  decisoesDaSessao,
  fimDoInterrogatorio,
  mensagensDaSessao,
  registrarDecisao,
  registrarMensagem,
  sessaoPorId,
  type Sessao,
} from '@/db';

import { emSerie } from './trava';
import { DESPEDIDA_DO_TETO, DESPEDIDA_DO_TETO_NA_RETOMADA } from './turno';

/** What the evaluator's timeline says when the person opens a conversation. */
const ABERTURAS = ['retomou', 'contar_algo_novo', 'abriu_vaga'];
/** As the turn says it to the questioner when the person comes back to a question. */
const VOLTOU = 'A pessoa voltou. Continue de onde parou.';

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
  const despedida = ultima?.papel === 'assistente' ? ultima.conteudo : null;
  // After the interrogation and in a Vaga, only the cap ends with a subject left: its goodbye is that end.
  const fimEm = ultima && despedida === DESPEDIDA_DO_TETO_NA_RETOMADA ? ultima.createdAt : fim?.em;
  const aberturas = decisoes.filter((d) => ABERTURAS.includes(d.decisao));
  const nadaDepois = fimEm !== undefined && ![...mensagens, ...aberturas].some((x) => x.createdAt > fimEm);
  const podeTerTerminado = vagaId !== null || emRetomada(estado);
  // Until the first résumé, it is owed first. A Vaga's conversation does not wait for it.
  const deveCurriculo = vagaId === null && estado === 'gerando';
  return {
    plano,
    mensagens,
    terminou: podeTerTerminado && (deveCurriculo || !plano?.assunto || nadaDepois),
    /** It ended on a goodbye, so no question waits for an answer. */
    semPergunta:
      despedida === DESPEDIDA_DO_TETO || despedida === DESPEDIDA_DO_TETO_NA_RETOMADA || (fim?.por === 'modelo' && nadaDepois),
  };
}

/** Whether the conversation ended and nobody opened it again (or, a Vaga's, ever). Only reads. */
export async function conversaTerminou(sessao: DaSessao, vagaId: string | null = null): Promise<boolean> {
  return (await lerConversa(sessao, vagaId)).terminou;
}

/**
 * How many things "Continuar a conversa" can go back to, as Início counts
 * them: the stories or, with none, the note or the something new it ended on,
 * which `retomar` keeps. The offer, a company's block and a story with its
 * result are nothing to go back to.
 */
export async function coisasAbertas(sessaoId: string): Promise<number> {
  const [corpus, plano] = await Promise.all([corpusDaSessao(sessaoId), estadoDoPlano(sessaoId)]);
  const tipo = plano?.assunto?.tipo;
  return filaAberta(corpus).length || (tipo === 'novo' || tipo === 'anotacao' ? 1 : 0);
}

/**
 * "Continuar a conversa" or "Contar algo novo", one at a time per session.
 * Two taps or two tabs open one subject: `mensagensVistas` is how many
 * messages there were on the screen that says it ended, and only that same
 * end is opened again. Início sends null: there, "Contar algo novo" also works
 * in the middle of a conversation, but again before an answer it opens nothing.
 */
export async function reabrirConversa(
  sessaoId: string,
  como: 'continuar' | 'novo',
  mensagensVistas: number | null,
): Promise<void> {
  await emSerie(sessaoId, async () => {
    // Read here: the tap may have waited for a turn, or for the other tap.
    const sessao = await sessaoPorId(sessaoId);
    const estados = como === 'novo' ? ['interrogando', 'pronto', 'encerrado'] : ['pronto', 'encerrado'];
    if (!sessao || !estados.includes(sessao.estado)) return;
    const { terminou, plano, mensagens } = await lerConversa(sessao);
    if (mensagensVistas !== null && mensagens.length !== mensagensVistas) return;
    if (!terminou) {
      if (como === 'continuar' || mensagensVistas !== null) return;
      const atual = plano?.assunto;
      if (atual?.tipo === 'novo' && mensagens.slice(atual.desde).every((m) => m.papel === 'assistente')) return;
    }

    if (como === 'novo') {
      await contarAlgoNovo(sessaoId);
      return;
    }
    await retomar(sessaoId);
    await voltarAoAssunto(sessao);
  });
}

/** "Conversar sobre esta vaga": twice, it is one subject. */
export async function abrirDaVaga(sessaoId: string, vagaId: string): Promise<void> {
  await emSerie(sessaoId, async () => {
    const sessao = await sessaoPorId(sessaoId);
    if (!sessao) return;
    await abrirConversaDaVaga(sessaoId, vagaId);
    await voltarAoAssunto(sessao, vagaId);
  });
}

/**
 * The evaluator keeps a subject that is still open and records nothing, so
 * the conversation would still read as ended. This records the opening. After
 * a goodbye, it also says the person is back: a question is owed, and the
 * questioner still reads what was said before it.
 */
async function voltarAoAssunto(sessao: DaSessao, vagaId: string | null = null): Promise<void> {
  const { terminou, plano, semPergunta } = await lerConversa(sessao, vagaId);
  if (!terminou || !plano?.assunto) return;
  if (semPergunta) await registrarMensagem(sessao.id, { papel: 'sistema', conteudo: VOLTOU, vagaId });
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
