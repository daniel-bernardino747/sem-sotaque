// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useState } from 'react';

import { LIMITE_ARQUIVO } from '@/arquivo-do-corpus/limites';
import { useLingua } from '@/lingua/cliente';

import type { EstadoArquivo } from '../acoes';
import { TEXTOS_DE_IMPORTAR } from '../_textos/importar';
import { BotaoEnviar } from './botao-enviar';
import { useEnvio } from './envio';

/**
 * The import screen's third door (step 27): the file "Baixar meu Corpus"
 * gave, from here or from another instance. `enviar` is `enviarArquivoDoCorpus`.
 */
export function EnvioArquivoDoCorpus({
  enviar,
}: {
  enviar: (anterior: EstadoArquivo, form: FormData) => Promise<EstadoArquivo>;
}) {
  const t = TEXTOS_DE_IMPORTAR[useLingua()].arquivo;
  const { estado, form } = useEnvio<EstadoArquivo>(enviar, { erro: null, razao: null }, { erro: 'sem_resposta', razao: null });
  const [grande, setGrande] = useState(false);
  const erro = grande ? 'grande_demais' : estado.erro;

  return (
    <form {...form} className="c-cartao clio-importar-form" aria-labelledby="arquivo-titulo">
      <h2 id="arquivo-titulo">{t.titulo}</h2>
      <p>{t.texto}</p>
      <label className="c-campo">
        {t.campo}
        <input
          type="file"
          name="corpus"
          accept=".json,application/json"
          aria-invalid={erro === 'grande_demais' || erro === 'recusado'}
          onChange={(e) => {
            const arquivo = e.currentTarget.files?.[0];
            const passou = arquivo !== undefined && arquivo.size > LIMITE_ARQUIVO;
            setGrande(passou);
            if (passou) e.currentTarget.value = '';
          }}
        />
      </label>
      {erro && (
        <p role="alert" className="c-erro">
          {t.erros[erro]} {erro === 'recusado' && <span lang="pt-BR">{estado.razao}</span>}
        </p>
      )}
      <div className="c-botoes c-empilha">
        <BotaoEnviar pendente={t.importando} className="c-botao">
          {t.importar}
        </BotaoEnviar>
      </div>
    </form>
  );
}
