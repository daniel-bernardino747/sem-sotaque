// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mensagensDaSessao } from '@/db';

import { NaoEnviados } from './aviso-nao-enviados';
import { chaveDaConversa } from './nao-enviados';

/**
 * On the screen where a conversation that ended leads: what the person wrote
 * that was not saved. Only the open page knows the texts, so it gets what is
 * saved to compare; nothing of them is sent here.
 */
export async function NaoEnviadosDaConversa({ sessaoId, vagaId = null }: { sessaoId: string; vagaId?: string | null }) {
  const mensagens = await mensagensDaSessao(sessaoId, vagaId);
  const salvas = mensagens.filter((m) => m.papel === 'pessoa').map((m) => m.conteudo);
  return <NaoEnviados conversa={chaveDaConversa(sessaoId, vagaId)} salvas={salvas} comFoco />;
}
