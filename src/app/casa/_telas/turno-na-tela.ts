// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * What a turn does to the conversation's screen, apart from the component
 * (chat.tsx), so it is tested over the real stream (`../_chat.ts`).
 */
import type { OpcaoOferta } from '@/avaliador';
import type { Progresso } from '@/interrogatorio/estado';
import type { Entrada } from '@/interrogatorio/turno';

import type { EventoChat } from '../_chat';

export interface MensagemDoChat {
  id: string;
  papel: 'assistente' | 'pessoa';
  texto: string;
}

/** `deNovo` marks the "Tentar de novo" after a failed turn: the server counts it (step 26). */
export type Pedido = Entrada | { tipo: 'continuar'; deNovo: true };

/** What the page read from the database. */
export interface DoBanco {
  mensagens: MensagemDoChat[];
  progresso: Progresso;
  /** Under the offer to stop: the pending subjects. */
  opcoes: OpcaoOferta[];
}

export interface Tela extends DoBanco {
  /** The question being written, or null with no turn running. */
  escrevendo: string | null;
  rascunho: string;
  erro: boolean;
  encerrado: boolean;
  /** The message a failed turn left unfinished: the next text takes its place. */
  parcial: string | null;
  /** An answer whose turn gave no sign of it yet: it may never have arrived. */
  semSinal: string | null;
}

export type Mudanca =
  | { t: 'rascunho'; texto: string }
  | { t: 'enviou'; pedido: Pedido }
  | EventoChat
  /** The turn is over on this side, well or not. */
  | { t: 'parou'; erro: boolean }
  /** The page read the database again: it is what counts. */
  | ({ t: 'salvas' } & DoBanco);

export const telaInicial = (doBanco: DoBanco): Tela => ({
  ...doBanco,
  escrevendo: null,
  rascunho: '',
  erro: false,
  encerrado: false,
  parcial: null,
  semSinal: null,
});

const falas = (mensagens: MensagemDoChat[]) => mensagens.filter((m) => m.papel === 'pessoa').length;

function comMensagem(tela: Tela, papel: MensagemDoChat['papel'], texto: string): Tela {
  return { ...tela, mensagens: [...tela.mensagens, { id: `local-${tela.mensagens.length}`, papel, texto }] };
}

export function mudar(tela: Tela, mudanca: Mudanca): Tela {
  switch (mudanca.t) {
    case 'rascunho':
      return { ...tela, rascunho: mudanca.texto };

    case 'enviou': {
      const { pedido } = mudanca;
      const base: Tela = { ...tela, erro: false, opcoes: [], escrevendo: '' };
      if (pedido.tipo === 'continuar') return base;
      // The person went on from an unfinished question: it stays as they read it.
      base.parcial = null;
      if (pedido.tipo === 'resposta') return comMensagem({ ...base, rascunho: '', semSinal: pedido.texto }, 'pessoa', pedido.texto);
      const opcao = pedido.tipo === 'escolher' ? tela.opcoes.find((o) => o.id === pedido.id) : undefined;
      return { ...(opcao ? comMensagem(base, 'pessoa', opcao.rotulo) : base), semSinal: null };
    }

    case 'texto':
      return {
        ...tela,
        // A question coming again means the unfinished one was never saved.
        mensagens: tela.parcial ? tela.mensagens.filter((m) => m.id !== tela.parcial) : tela.mensagens,
        parcial: null,
        // The turn records the answer before it writes.
        semSinal: null,
        escrevendo: (tela.escrevendo ?? '') + mudanca.d,
      };

    case 'reiniciar':
      return { ...tela, escrevendo: '' };

    case 'fim':
      return { ...tela, progresso: mudanca.progresso, encerrado: mudanca.encerrado, opcoes: mudanca.opcoes };

    case 'erro':
      return tela; // `fazerTurno` stops on it.

    case 'parou': {
      // What streamed stays on screen, even when the turn failed after it.
      const texto = tela.escrevendo?.trim();
      const parada: Tela = { ...tela, escrevendo: null, erro: mudanca.erro };
      if (!texto) return parada;
      const com = comMensagem(parada, 'assistente', texto);
      return { ...com, parcial: mudanca.erro ? com.mensagens.at(-1)!.id : null };
    }

    case 'salvas': {
      const { mensagens, progresso, opcoes } = mudanca;
      const perdida = tela.semSinal !== null && falas(mensagens) < falas(tela.mensagens) ? tela.semSinal : null;
      const rascunho = [perdida, tela.rascunho].filter(Boolean).join('\n\n');
      return { ...tela, mensagens, progresso, opcoes, rascunho, parcial: null, semSinal: null };
    }
  }
}

/**
 * How a turn ended for the screen. `ocupado`: the session moved on or a turn is
 * running (409). `nada`: the server owed no question, so the screen missed
 * what is saved and has to read it again.
 */
export type FimDoTurno = 'respondeu' | 'nada' | 'ocupado' | 'falhou';

/** Runs a turn: sends what the person did and changes the screen as the answer comes. */
export async function fazerTurno(
  endereco: string,
  pedido: Pedido,
  despachar: (mudanca: Mudanca) => void,
  buscar: (endereco: string, init: RequestInit) => Promise<Response> = fetch,
): Promise<FimDoTurno> {
  despachar({ t: 'enviou', pedido });
  let fim: FimDoTurno;
  try {
    fim = await lerTurno(endereco, pedido, despachar, buscar);
  } catch {
    fim = 'falhou';
  }
  if (fim !== 'ocupado') despachar({ t: 'parou', erro: fim === 'falhou' });
  return fim;
}

async function lerTurno(
  endereco: string,
  pedido: Pedido,
  despachar: (mudanca: Mudanca) => void,
  buscar: (endereco: string, init: RequestInit) => Promise<Response>,
): Promise<FimDoTurno> {
  const resposta = await buscar(endereco, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pedido),
  });
  if (resposta.status === 409) return 'ocupado';
  if (!resposta.ok || !resposta.body) throw new Error(String(resposta.status));

  const leitor = resposta.body.pipeThrough(new TextDecoderStream()).getReader();
  let resto = '';
  let escreveu = false;
  for (;;) {
    const { value, done } = await leitor.read();
    // Every turn says how it ended: without that, the connection was cut.
    if (done) throw new Error('the stream was cut');
    resto += value;
    const linhas = resto.split('\n');
    resto = linhas.pop() ?? '';
    for (const linha of linhas) {
      if (!linha.trim()) continue;
      const evento = JSON.parse(linha) as EventoChat;
      if (evento.t === 'erro') throw new Error(evento.mensagem);
      despachar(evento);
      if (evento.t === 'texto') escreveu = true;
      else if (evento.t === 'reiniciar') escreveu = false;
      else return pedido.tipo === 'continuar' && !escreveu && !evento.encerrado ? 'nada' : 'respondeu';
    }
  }
}
