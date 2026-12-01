// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useActionState } from 'react';

import { useLingua } from '@/lingua/cliente';

import type { EstadoAssinar } from '../acoes';
import { TEXTOS_SEM_ACESSO } from '../_textos/sem-acesso';
import { BotaoEnviar } from './botao-enviar';

/** The "Assinar" button: off to the Checkout, or the error if Stripe did not answer. */
export function FormAssinar({ assinar }: { assinar: (anterior: EstadoAssinar, form: FormData) => Promise<EstadoAssinar> }) {
  const t = TEXTOS_SEM_ACESSO[useLingua()].assinar;
  const [estado, acao] = useActionState(assinar, { erro: false });
  return (
    <form action={acao} className="clio-assinar">
      {estado.erro && (
        <p className="c-erro" role="alert">
          {t.erro}
        </p>
      )}
      <div className="c-botoes c-empilha">
        <BotaoEnviar pendente={t.abrindo} className="c-botao c-primario">
          {t.botao}
        </BotaoEnviar>
      </div>
    </form>
  );
}
