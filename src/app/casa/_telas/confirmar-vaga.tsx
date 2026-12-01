// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useActionState } from 'react';

import { useLingua } from '@/lingua/cliente';

import type { EstadoVaga } from '../acoes';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { BotaoEnviar } from './botao-enviar';

export interface LacunaDoChecklist {
  id: string;
  texto: string;
  obrigatorio: boolean;
  resposta: 'ja_usei' | 'nao_usei' | null;
}

/**
 * The company and the role to confirm, and the checklist of gaps (P8, P9).
 * `confirmar` is `confirmarVaga` bound to the session and the Vaga.
 */
export function ConfirmarVaga({
  confirmar,
  empresa,
  cargo,
  lacunas,
  lang,
}: {
  confirmar: (anterior: EstadoVaga, form: FormData) => Promise<EstadoVaga>;
  empresa: string | null;
  cargo: string | null;
  lacunas: LacunaDoChecklist[];
  /** The posting's language, for the words that come from it. */
  lang?: string;
}) {
  const textos = TEXTOS_DAS_VAGAS[useLingua()];
  const t = textos.confirmar;
  const [estado, acao] = useActionState(confirmar, { erro: null, valores: {} });
  const resposta = (l: LacunaDoChecklist) => estado.valores[`lacuna-${l.id}`] ?? l.resposta;

  return (
    <form action={acao} className="clio-vaga-form">
      <fieldset className="c-cartao">
        <legend>{t.titulo}</legend>
        <label className="c-campo">
          <span>{t.empresa}</span>
          <input
            name="empresa"
            autoComplete="off"
            aria-invalid={estado.erro === 'empresa_longa' || undefined}
            defaultValue={estado.valores.empresa ?? empresa ?? ''}
          />
        </label>
        <label className="c-campo">
          <span>{t.cargo}</span>
          <input
            name="cargo"
            autoComplete="off"
            aria-invalid={estado.erro === 'cargo_longo' || undefined}
            defaultValue={estado.valores.cargo ?? cargo ?? ''}
          />
        </label>
        <p className="c-suave c-pequeno">{t.cargoDica}</p>
      </fieldset>

      {lacunas.length > 0 && (
        <fieldset className="c-cartao">
          <legend>{t.lacunas}</legend>
          <p className="c-suave c-pequeno">{t.lacunasDica}</p>
          <ul>
            {lacunas.map((l) => (
              <li key={l.id}>
                <p>
                  <span id={`texto-${l.id}`} lang={lang}>
                    {l.texto}
                  </span>{' '}
                  <span className="c-etiqueta c-neutra">{l.obrigatorio ? t.obrigatorio : t.desejavel}</span>
                </p>
                <div className="c-botoes" role="radiogroup" aria-labelledby={`texto-${l.id}`}>
                  <label className="c-opcao">
                    <input type="radio" name={`lacuna-${l.id}`} value="ja_usei" defaultChecked={resposta(l) === 'ja_usei'} />
                    {t.jaUsei}
                  </label>
                  <label className="c-opcao">
                    <input type="radio" name={`lacuna-${l.id}`} value="nao_usei" defaultChecked={resposta(l) === 'nao_usei'} />
                    {t.naoUsei}
                  </label>
                </div>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      {estado.erro && (
        <p role="alert" className="c-erro">
          {textos.erros[estado.erro]}
        </p>
      )}
      <BotaoEnviar pendente={t.salvando} className="c-botao c-primario">
        {t.salvar}
      </BotaoEnviar>
    </form>
  );
}
