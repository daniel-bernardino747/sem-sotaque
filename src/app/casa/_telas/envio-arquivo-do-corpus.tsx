// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { LIMITE_ARQUIVO } from '@/arquivo-do-corpus/limites';
import { useLingua } from '@/lingua/cliente';

import type { EstadoArquivo } from '../acoes';
import { TEXTOS_DE_IMPORTAR } from '../_textos/importar';
import { BotaoEnviar } from './botao-enviar';
import { useArquivo, useEnvio } from './envio';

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
  const { estado, enviando, mudar, form } = useEnvio<EstadoArquivo>(enviar, { erro: null, razao: null });
  const { erro } = estado;
  const recusado = erro === 'grande_demais' || erro === 'recusado';
  const corpus = useArquivo(estado, recusado);

  return (
    <form {...form} className="c-cartao clio-importar-form" aria-labelledby="arquivo-titulo">
      <h2 id="arquivo-titulo">{t.titulo}</h2>
      <p>{t.texto}</p>
      <label className="c-campo">
        {t.campo}
        <input
          ref={corpus}
          type="file"
          name="corpus"
          accept=".json,application/json"
          disabled={enviando}
          aria-invalid={recusado}
          onChange={(e) => {
            const arquivo = e.currentTarget.files?.[0];
            mudar({ erro: arquivo && arquivo.size > LIMITE_ARQUIVO ? 'grande_demais' : null, razao: null });
          }}
        />
      </label>
      {erro && !enviando && (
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
