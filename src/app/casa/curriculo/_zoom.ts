// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { notFound, redirect } from 'next/navigation';

import { emRetomada } from '@/avaliador';
import { montarZoom, SEM_EXPERIENCIA, type Experiencia, type Historia, type Zoom } from '@/curriculo/zoom';
import { corpusDaSessao, curriculoEntregue, linhasDaSessao, type Sessao } from '@/db';
import type { Selection } from '@/render';

import { sessaoDaRota } from '../_sessao';

/** The session of the Currículo area, which opens once the interrogation has ended; before, the home says so. */
export async function sessaoDoCurriculo(): Promise<Sessao> {
  const sessao = await sessaoDaRota();
  if (!emRetomada(sessao.estado)) redirect('/casa');
  return sessao;
}

/** The session's map. Only reads. */
export async function zoomDaSessao(sessaoId: string): Promise<Zoom> {
  const [corpus, linhas, entregue] = await Promise.all([
    corpusDaSessao(sessaoId),
    linhasDaSessao(sessaoId),
    curriculoEntregue(sessaoId),
  ]);
  return montarZoom({ corpus, linhas, selection: (entregue?.selection.json as Selection | undefined) ?? null });
}

/**
 * An experience of the signed-in session, looked up only in its own map:
 * another account's id, one that does not exist and one that is not an id are
 * the same 404.
 */
export async function experienciaDaRota(id: string): Promise<Experiencia> {
  const { carreira, formacao, soltas } = await zoomDaSessao((await sessaoDoCurriculo()).id);
  const experiencia = id === SEM_EXPERIENCIA ? soltas : [...carreira, ...formacao].find((e) => e.id === id);
  return experiencia ?? notFound();
}

/** A story, only inside its own experience: anything else is that same 404. */
export async function historiaDaRota(experienciaId: string, id: string): Promise<{ experiencia: Experiencia; historia: Historia }> {
  const experiencia = await experienciaDaRota(experienciaId);
  const historia = experiencia.historias.find((h) => h.id === id);
  return historia ? { experiencia, historia } : notFound();
}
