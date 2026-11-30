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

/** The classes of each look. The old one is the confirmed Vaga's, until #30. */
const CLASSES = {
  antigo: {
    form: 'envio confirmar-vaga', grupo: undefined, lacunas: 'lacunas', campo: 'campo', dica: 'dica', lacuna: 'lacuna',
    tipo: 'tipo', opcoes: 'opcoes', opcao: 'opcao', erro: 'erro', salvar: undefined,
  },
  novo: {
    form: 'clio-vaga-form', grupo: 'c-cartao', lacunas: 'c-cartao', campo: 'c-campo', dica: 'c-suave c-pequeno', lacuna: undefined,
    tipo: 'c-etiqueta c-neutra', opcoes: 'c-botoes', opcao: 'c-opcao', erro: 'c-erro', salvar: 'c-botao c-primario',
  },
};

/**
 * The company and the role to confirm, and the checklist of gaps (P8, P9).
 * `confirmar` is `confirmarVaga` bound to the Vaga. On the old frame, the
 * language is always Portuguese.
 */
export function ConfirmarVaga({
  confirmar,
  empresa,
  cargo,
  lacunas,
  visual = 'antigo',
  lang,
}: {
  confirmar: (anterior: EstadoVaga, form: FormData) => Promise<EstadoVaga>;
  empresa: string | null;
  cargo: string | null;
  lacunas: LacunaDoChecklist[];
  visual?: keyof typeof CLASSES;
  /** The posting's language, for the words that come from it. */
  lang?: string;
}) {
  const textos = TEXTOS_DAS_VAGAS[useLingua()];
  const t = textos.confirmar;
  const c = CLASSES[visual];
  const novo = visual === 'novo';
  const [estado, acao] = useActionState(confirmar, { erro: null, valores: {} });
  const resposta = (l: LacunaDoChecklist) => estado.valores[`lacuna-${l.id}`] ?? l.resposta;

  return (
    <form action={acao} className={c.form}>
      <fieldset className={c.grupo}>
        <legend>{t.titulo}</legend>
        <label className={c.campo}>
          <span>{t.empresa}</span>
          <input
            name="empresa"
            autoComplete="off"
            aria-invalid={estado.erro === 'empresa_longa' || undefined}
            defaultValue={estado.valores.empresa ?? empresa ?? ''}
          />
        </label>
        <label className={c.campo}>
          <span>{t.cargo}</span>
          <input
            name="cargo"
            autoComplete="off"
            aria-invalid={estado.erro === 'cargo_longo' || undefined}
            defaultValue={estado.valores.cargo ?? cargo ?? ''}
          />
        </label>
        <p className={c.dica}>{t.cargoDica}</p>
      </fieldset>

      {lacunas.length > 0 && (
        <fieldset className={c.lacunas}>
          <legend>{t.lacunas}</legend>
          <p className={c.dica}>{t.lacunasDica}</p>
          <ul>
            {lacunas.map((l) => (
              <li key={l.id} className={c.lacuna}>
                <p>
                  {novo ? (
                    <span id={`texto-${l.id}`} lang={lang}>
                      {l.texto}
                    </span>
                  ) : (
                    l.texto
                  )}{' '}
                  <span className={c.tipo}>{l.obrigatorio ? t.obrigatorio : t.desejavel}</span>
                </p>
                <div className={c.opcoes} role="radiogroup" {...(novo ? { 'aria-labelledby': `texto-${l.id}` } : { 'aria-label': l.texto })}>
                  <label className={c.opcao}>
                    <input type="radio" name={`lacuna-${l.id}`} value="ja_usei" defaultChecked={resposta(l) === 'ja_usei'} />
                    {t.jaUsei}
                  </label>
                  <label className={c.opcao}>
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
        <p role="alert" className={c.erro}>
          {textos.erros[estado.erro]}
        </p>
      )}
      <BotaoEnviar pendente={t.salvando} className={c.salvar}>
        {t.salvar}
      </BotaoEnviar>
    </form>
  );
}
