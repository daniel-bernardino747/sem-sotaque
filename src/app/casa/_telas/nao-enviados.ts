// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The texts the person wrote in a conversation that ended in another tab, so
 * the server never saved them. They are only in the memory of the open page
 * (aviso-nao-enviados.tsx): never in the browser's storage, an address, a log
 * or the server, and never sent again by themselves.
 */
import type { MensagemDoChat, Tela } from './turno-na-tela';

export interface NaoEnviado {
  texto: string;
  /** Words may repeat ("não sei"): this one is saved once the conversation has them this many times. */
  salvoCom: number;
}

/** By conversation (`chaveDaConversa`). */
export type Guardados = Record<string, NaoEnviado[]>;

export type MudancaDosGuardados =
  | { t: 'deixou'; conversa: string; textos: NaoEnviado[] }
  | { t: 'descartou'; conversa: string; texto: NaoEnviado }
  /** The person left the page. */
  | { t: 'saiu' };

/** One conversation of one session: never another's, nor another account's. */
export const chaveDaConversa = (sessaoId: string, vagaId: string | null = null) => `${sessaoId}/${vagaId ?? 'geral'}`;

export const falasDaPessoa = (mensagens: MensagemDoChat[]) =>
  mensagens.filter((m) => m.papel === 'pessoa').map((m) => m.texto);

const vezes = (falas: string[], texto: string) => falas.filter((f) => f === texto).length;

/** The answers whose turns did not finish: each may never have arrived. */
export function emDuvida({ mensagens, semSinal }: Pick<Tela, 'mensagens' | 'semSinal'>): NaoEnviado[] {
  const falas = falasDaPessoa(mensagens);
  return [...new Set(semSinal)].flatMap((texto) => {
    const quantas = vezes(semSinal, texto);
    const antes = vezes(falas, texto) - quantas;
    return Array.from({ length: quantas }, (_, i) => ({ texto, salvoCom: antes + i + 1 }));
  });
}

/** Everything a screen may lose when it goes away: the answers in doubt, and what was being typed. */
export function deixadosNaTela(tela: Tela): NaoEnviado[] {
  const duvidas = emDuvida(tela);
  const rascunho = tela.rascunho.trim();
  if (!rascunho) return duvidas;
  return [...duvidas, { texto: rascunho, salvoCom: vezes(falasDaPessoa(tela.mensagens), rascunho) + 1 }];
}

/** What an open conversation's screen knows was saved: all the person said, less what is in doubt. */
export function falasSalvas({ mensagens, semSinal }: Pick<Tela, 'mensagens' | 'semSinal'>): string[] {
  const falas = falasDaPessoa(mensagens);
  for (const texto of semSinal) falas.splice(falas.lastIndexOf(texto), 1);
  return falas;
}

/** `salvas` is what the person said in that conversation, as the database has it. */
export const aindaNaoSalvos = (textos: NaoEnviado[], salvas: string[]) =>
  textos.filter((n) => vezes(salvas, n.texto) < n.salvoCom);

export function mudarGuardados(guardados: Guardados, mudanca: MudancaDosGuardados): Guardados {
  if (mudanca.t === 'saiu') return {};
  const antes = guardados[mudanca.conversa] ?? [];
  if (mudanca.t === 'descartou') return { ...guardados, [mudanca.conversa]: antes.filter((n) => n !== mudanca.texto) };
  const novos = mudanca.textos.filter((n) => !antes.some((a) => a.texto === n.texto && a.salvoCom === n.salvoCom));
  return novos.length ? { ...guardados, [mudanca.conversa]: [...antes, ...novos] } : guardados;
}
