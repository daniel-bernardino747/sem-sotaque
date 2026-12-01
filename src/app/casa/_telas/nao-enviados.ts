// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The texts the person wrote in a conversation that ended in another tab, so
 * the server never saved them. They are only in the memory of the open page
 * (memoria-dos-guardados.tsx): never in the browser's storage, an address, a
 * log or the server, and never sent again by themselves.
 */
import type { MensagemDoChat, Tela } from './turno-na-tela';

export interface NaoEnviado {
  texto: string;
  /**
   * Words may repeat ("não sei"): this one is saved once the person has said
   * them this many times in the conversation. Null is certainly not saved
   * (refused, or never sent): counted from when it is first shown (`conferiu`).
   */
  salvoCom: number | null;
}

/** By conversation (`chaveDaConversa`). */
export type Guardados = Record<string, NaoEnviado[]>;

export type MudancaDosGuardados =
  /** The conversation's screen went away with these. */
  | { t: 'deixou'; conversa: string; textos: NaoEnviado[] }
  /** They are on screen, beside what is saved. */
  | { t: 'conferiu'; conversa: string; salvas: string[] }
  | { t: 'descartou'; conversa: string; texto: NaoEnviado }
  /** The person left the page. */
  | { t: 'saiu' };

/** One conversation of one session: never another's, nor another account's. */
export const chaveDaConversa = (sessaoId: string, vagaId: string | null = null) => `${sessaoId}/${vagaId ?? 'geral'}`;

export const falasDaPessoa = (mensagens: MensagemDoChat[]) =>
  mensagens.filter((m) => m.papel === 'pessoa').map((m) => m.texto);

const vezes = (falas: string[], texto: string) => falas.filter((f) => f === texto).length;

/** What an open conversation's screen knows was saved: all the person said, less what is in doubt or was refused. */
export function falasSalvas({ mensagens, semSinal, recusada }: Pick<Tela, 'mensagens' | 'semSinal' | 'recusada'>): string[] {
  const falas = falasDaPessoa(mensagens);
  for (const texto of [...semSinal, ...(recusada === null ? [] : [recusada])]) falas.splice(falas.lastIndexOf(texto), 1);
  return falas;
}

/** The answers whose turns did not finish: each may never have arrived. */
export function emDuvida(tela: Tela): NaoEnviado[] {
  const salvas = falasSalvas(tela);
  return tela.semSinal.map((texto, i) => ({
    texto,
    salvoCom: vezes(salvas, texto) + vezes(tela.semSinal.slice(0, i + 1), texto),
  }));
}

/** Everything a screen may lose when it goes away: the answers in doubt, the refused one and what was being typed. */
export function deixadosNaTela(tela: Tela): NaoEnviado[] {
  const certos = [tela.recusada, tela.rascunho.trim()].flatMap((texto) => (texto ? [{ texto, salvoCom: null }] : []));
  return [...emDuvida(tela), ...certos];
}

/** `salvas` is what the person said in that conversation, as it is saved. */
export const aindaNaoSalvos = (textos: NaoEnviado[], salvas: string[]) =>
  textos.filter((n) => n.salvoCom === null || vezes(salvas, n.texto) < n.salvoCom);

export function mudarGuardados(guardados: Guardados, mudanca: MudancaDosGuardados): Guardados {
  if (mudanca.t === 'saiu') return {};
  const { conversa } = mudanca;
  const antes = guardados[conversa] ?? [];
  switch (mudanca.t) {
    case 'deixou':
      return mudanca.textos.length ? { ...guardados, [conversa]: [...antes, ...mudanca.textos] } : guardados;

    case 'conferiu': {
      if (!antes.some((n) => n.salvoCom === null)) return guardados;
      const { salvas } = mudanca;
      const textos = antes.reduce<NaoEnviado[]>((contados, n) => {
        if (n.salvoCom !== null) return [...contados, n];
        // The ones before it with the same words are saved first.
        const faltam = aindaNaoSalvos(contados, salvas).filter((c) => c.texto === n.texto).length;
        return [...contados, { ...n, salvoCom: vezes(salvas, n.texto) + faltam + 1 }];
      }, []);
      return { ...guardados, [conversa]: textos };
    }

    case 'descartou':
      return { ...guardados, [conversa]: antes.filter((n) => n !== mudanca.texto) };
  }
}
