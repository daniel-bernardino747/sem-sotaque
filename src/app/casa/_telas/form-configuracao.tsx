// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useActionState } from 'react';

import type { CaminhoModelo } from '@/db/schema';
import { useLingua } from '@/lingua/cliente';
import type { StatusDosCaminhos } from '@/llm/disponibilidade';

import type { EstadoConfiguracao } from '../acoes';
import { avisoDoCaminho, TEXTOS_DA_CONFIGURACAO } from '../_textos/configuracao';
import { BotaoEnviar } from './botao-enviar';

/** The ways, in the order shown. */
const CAMINHOS = ['api', 'assinatura_claude', 'assinatura_chatgpt'] as const satisfies readonly CaminhoModelo[];

/**
 * The way to the model (step 28): one box per way, the unavailable ones
 * disabled with their reason, and the Codex model under the ChatGPT one.
 * `salvar` is `salvarConfiguracao`, which checks the way again.
 */
export function FormConfiguracao({
  salvar,
  status,
  atual,
  modeloCodex,
}: {
  salvar: (anterior: EstadoConfiguracao, form: FormData) => Promise<EstadoConfiguracao>;
  status: StatusDosCaminhos;
  atual: CaminhoModelo;
  modeloCodex: string | null;
}) {
  const t = TEXTOS_DA_CONFIGURACAO[useLingua()];
  const [estado, acao] = useActionState(salvar, { erro: null, salvo: false, valores: null });
  // React puts a sent form back to its defaults: they are what was sent.
  const escolhido = estado.valores?.caminho ?? atual;

  return (
    <form action={acao} className="clio-config">
      <h2 id="caminho-titulo">{t.caminhos}</h2>
      <div className="clio-config-opcoes" role="radiogroup" aria-labelledby="caminho-titulo">
        {CAMINHOS.map((caminho) => {
          const estadoDele = status[caminho];
          return (
            <label key={caminho} className="c-opcao clio-config-opcao">
              <input
                type="radio"
                name="caminho"
                value={caminho}
                defaultChecked={caminho === escolhido}
                disabled={!estadoDele.disponivel}
              />
              <span className="clio-config-texto">
                <span>
                  <strong>{t.opcoes[caminho].titulo}</strong>
                  {caminho === 'assinatura_chatgpt' && ` ${t.experimental}`}
                </span>
                <span>{t.opcoes[caminho].descricao}</span>
                <span className="c-suave c-pequeno">
                  {avisoDoCaminho(t, estadoDele.disponivel ? estadoDele.detalhe : estadoDele.motivo)}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <label className="c-campo">
        <span>{t.modelo}</span>
        <input
          type="text"
          name="modeloCodex"
          defaultValue={estado.valores?.modeloCodex ?? modeloCodex ?? ''}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      {estado.erro && (
        <p role="alert" className="c-erro">
          {avisoDoCaminho(t, estado.erro)}
        </p>
      )}
      {estado.salvo && (
        <p role="status" className="c-aviso">
          {t.salvo}
        </p>
      )}
      <div className="c-botoes c-empilha">
        <BotaoEnviar pendente={t.conferindo} className="c-botao c-primario">
          {t.guardar}
        </BotaoEnviar>
      </div>
    </form>
  );
}
