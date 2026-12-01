// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useActionState } from 'react';

import { useLingua } from '@/lingua/cliente';

import type { EstadoVaga } from '../acoes';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { BotaoEnviar } from './botao-enviar';

/** The paste form of "Achei uma vaga". `colar` is `colarVaga`. */
export function ColarVaga({ colar }: { colar: (anterior: EstadoVaga, form: FormData) => Promise<EstadoVaga> }) {
  const t = TEXTOS_DAS_VAGAS[useLingua()];
  const [estado, acao] = useActionState(colar, { erro: null, valores: {} });
  const valor = (k: string) => estado.valores[k] ?? '';
  const textoErrado = estado.erro === 'texto_curto' || estado.erro === 'texto_longo';

  return (
    <form action={acao} className="clio-vaga-form">
      <label className="c-campo">
        {t.colar.texto}
        <textarea name="texto" rows={10} required aria-invalid={textoErrado} defaultValue={valor('texto')} />
      </label>
      <label className="c-campo">
        {t.colar.empresa}
        <input name="empresa" autoComplete="off" aria-invalid={estado.erro === 'empresa_longa'} defaultValue={valor('empresa')} />
      </label>
      <label className="c-campo">
        {t.colar.cargo}
        <input name="cargo" autoComplete="off" aria-invalid={estado.erro === 'cargo_longo'} defaultValue={valor('cargo')} />
      </label>
      <div className="clio-vaga-link">
        <label className="c-campo">
          {t.colar.link}
          <input
            name="link"
            type="url"
            inputMode="url"
            autoComplete="off"
            aria-invalid={estado.erro === 'link'}
            aria-describedby="link-dica"
            defaultValue={valor('link')}
          />
        </label>
        <p id="link-dica" className="c-suave c-pequeno">
          {t.colar.linkDica}
        </p>
      </div>
      {estado.erro && (
        <p role="alert" className="c-erro">
          {t.erros[estado.erro]}
        </p>
      )}
      <div className="c-botoes c-empilha">
        <BotaoEnviar pendente={t.colar.guardando} className="c-botao c-primario">
          {t.colar.ler}
        </BotaoEnviar>
      </div>
    </form>
  );
}
