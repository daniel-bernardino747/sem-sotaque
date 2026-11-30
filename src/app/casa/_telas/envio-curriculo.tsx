// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useFormStatus } from 'react-dom';

import { LIMITE_PDF } from '@/import/limites';
import { useLingua } from '@/lingua/cliente';

import type { EstadoEnvio } from '../acoes';
import { TEXTOS_DE_IMPORTAR } from '../_textos/importar';
import { BotaoEnviar } from './botao-enviar';
import { useArquivo, useEnvio } from './envio';

/** Always on the page, so a screen reader hears what comes into it. */
function Espera({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return (
    <div role="status">
      {pending && (
        <div className="clio-importar-espera">
          <img className="c-rosto" src="/clio/clio-rosto.webp" alt="" width={44} height={44} />
          <p>{texto}</p>
        </div>
      )}
    </div>
  );
}

/** The upload/paste form. `enviar` is `enviarCurriculo`. */
export function EnvioCurriculo({
  enviar,
}: {
  enviar: (anterior: EstadoEnvio, form: FormData) => Promise<EstadoEnvio>;
}) {
  const { ou, curriculo: t } = TEXTOS_DE_IMPORTAR[useLingua()];
  const { estado, enviando, mudar, form } = useEnvio<EstadoEnvio>(enviar, { erro: null, texto: '' });
  const { erro } = estado;
  const noPdf = erro === 'grande_demais' || erro === 'nao_e_pdf' || erro === 'sem_texto' || erro === 'pdf_longo';
  const pdf = useArquivo(estado, noPdf);

  return (
    <form {...form} className="c-cartao clio-importar-form">
      <label className="c-campo">
        {t.pdf}
        <input
          ref={pdf}
          type="file"
          name="pdf"
          accept="application/pdf"
          disabled={enviando}
          aria-invalid={noPdf}
          onChange={(e) => {
            const arquivo = e.currentTarget.files?.[0];
            mudar({ ...estado, erro: arquivo && arquivo.size > LIMITE_PDF ? 'grande_demais' : null });
          }}
        />
      </label>

      <p className="clio-importar-ou">{ou}</p>

      <label className="c-campo">
        {t.colar}
        <textarea name="texto" rows={6} aria-invalid={erro === 'curto' || erro === 'longo'} defaultValue={estado.texto} />
      </label>

      {/* Not while it goes again: Clio waits there, and is never beside an error (V14). */}
      {erro && !enviando && (
        <p role="alert" className="c-erro">
          {t.erros[erro]}
        </p>
      )}
      <div className="c-botoes c-empilha">
        <BotaoEnviar pendente={t.lendo} className="c-botao c-primario">
          {t.ler}
        </BotaoEnviar>
      </div>
      <Espera texto={t.espera} />
    </form>
  );
}
