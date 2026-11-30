// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useActionState } from 'react';

import { useLingua } from '@/lingua/cliente';

import type { EstadoCabecalho } from '../acoes';
import { TEXTOS_DO_CURRICULO } from '../_textos/curriculo';
import { BotaoEnviar } from './botao-enviar';

const CAMPOS = [
  { nome: 'nome', tipo: 'text', auto: 'name', obrigatorio: true },
  { nome: 'email', tipo: 'email', auto: 'email', obrigatorio: true },
  { nome: 'linkedin', tipo: 'url', auto: 'url', obrigatorio: true, dica: 'linkedin.com/in/…' },
  { nome: 'github', tipo: 'text', auto: 'off', obrigatorio: false, dica: 'github.com/…' },
  { nome: 'local', tipo: 'text', auto: 'off', obrigatorio: true, dica: 'Recife, Brazil' },
] as const;

/** The classes of each look. The old one is a Vaga's, until #30. */
const CLASSES = {
  antigo: { form: 'envio', campo: 'campo', erro: 'erro', enviar: 'primario' },
  novo: { form: 'clio-form', campo: 'c-campo', erro: 'c-erro', enviar: 'c-botao c-primario' },
};

/**
 * The header form. `enviar` is `enviarCabecalho`; `inicial` is the header
 * already given, to change it; `rotulo` is what the button says when it does
 * not start the first general résumé.
 */
export function FormularioCabecalho({
  enviar,
  inicial = {},
  rotulo,
  visual = 'antigo',
}: {
  enviar: (anterior: EstadoCabecalho, form: FormData) => Promise<EstadoCabecalho>;
  inicial?: Record<string, string>;
  rotulo?: string;
  visual?: keyof typeof CLASSES;
}) {
  const { topo: t, comecando } = TEXTOS_DO_CURRICULO[useLingua()];
  const c = CLASSES[visual];
  const [estado, acao] = useActionState(enviar, { erro: null, valores: inicial });
  const errado = estado.erro === 'disponibilidade' ? 'local' : estado.erro;

  return (
    <form action={acao} className={c.form}>
      {CAMPOS.map((campo) => (
        <label key={campo.nome} className={c.campo}>
          <span>{t[campo.nome]}</span>
          <input
            name={campo.nome}
            // `url` would refuse "linkedin.com/in/ana" without https://; the server reads it either way.
            type={campo.tipo === 'url' ? 'text' : campo.tipo}
            inputMode={campo.tipo === 'url' ? 'url' : undefined}
            autoComplete={campo.auto}
            required={campo.obrigatorio}
            placeholder={'dica' in campo ? campo.dica : undefined}
            aria-invalid={errado === campo.nome}
            defaultValue={estado.valores[campo.nome] ?? ''}
          />
        </label>
      ))}
      {estado.erro && (
        <p role="alert" className={c.erro}>
          {t.erros[estado.erro]}
        </p>
      )}
      <BotaoEnviar pendente={comecando} className={c.enviar}>
        {rotulo ?? t.gerar}
      </BotaoEnviar>
    </form>
  );
}
