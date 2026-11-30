// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { configuracaoDaInstancia } from '@/db';
import { linguaAtual } from '@/lingua/servidor';
import { statusDosCaminhos } from '@/llm/disponibilidade';
import { modo } from '@/modo';

import { salvarConfiguracao } from '../acoes';
import { FormConfiguracao } from '../_telas/form-configuracao';
import { MolduraNova } from '../_telas/moldura-nova';
import { TEXTOS_DA_CONFIGURACAO } from '../_textos/configuracao';

import '../_telas/ajustes.css';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/**
 * The configuration of `MODO=local` (step 28, M3): how the app reaches the
 * model. Hosted it does not exist: there the way is always the API, on the
 * Clio account. Each way is checked on this machine as the page opens.
 */
export default async function PaginaDeConfiguracao() {
  // Per request, before reading the mode: one image serves hosted and MODO=local, and its build has no MODO,
  // so a check made at build time would freeze a 404 the self-host would serve too. The CLIs run now, too.
  await connection();
  if (modo() !== 'local') notFound();
  const [status, configuracao, lingua] = await Promise.all([statusDosCaminhos(), configuracaoDaInstancia(), linguaAtual()]);
  const t = TEXTOS_DA_CONFIGURACAO[lingua];

  return (
    <MolduraNova area="conta">
      <h1>{t.titulo}</h1>
      <p>{t.texto}</p>
      <FormConfiguracao
        salvar={salvarConfiguracao}
        status={status}
        atual={configuracao.caminho}
        modeloCodex={configuracao.modeloCodex}
      />
    </MolduraNova>
  );
}
