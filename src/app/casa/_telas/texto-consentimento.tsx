// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

import { textoDoConsentimento, type Trecho } from '@/conteudo/consentimento';
import { HTML_LANG } from '@/lingua';
import type { TextoMostrado } from '@/sessao/texto-mostrado';

import { TEXTOS_DO_ACEITE } from '../_textos/aceite';

import './aceite.css';

/**
 * The frame of the three consent screens, all in the text's language. Clio's
 * face is never here (V14). `deNovo`: the last answer was not recorded.
 */
export function TelaDoAceite({
  mostrado,
  deNovo,
  titulo,
  children,
}: {
  mostrado: TextoMostrado;
  deNovo: boolean;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section className="clio-aceite" lang={HTML_LANG[mostrado.lingua]}>
      <h1>{titulo}</h1>
      {deNovo && (
        <p role="status" className="c-aviso">
          {TEXTOS_DO_ACEITE[mostrado.lingua].deNovo}
        </p>
      )}
      {children}
    </section>
  );
}

/** The consent text: the file's words, unchanged, whole and in order. */
export function TextoDoConsentimento({ versao }: { versao: string }) {
  return (
    <div className="c-cartao clio-aceite-texto">
      {textoDoConsentimento(versao).map((paragrafo, i) => (
        <p key={i}>
          <Trechos trechos={paragrafo} />
        </p>
      ))}
    </div>
  );
}

/** A paragraph of a consent, with its words in bold. */
export function Trechos({ trechos }: { trechos: Trecho[] }) {
  return trechos.map((t, j) => (t.negrito ? <strong key={j}>{t.texto}</strong> : t.texto));
}

/** Where the rest is: the terms and the policy. */
export function RestoDoTexto({ lingua }: Pick<TextoMostrado, 'lingua'>) {
  const { resto } = TEXTOS_DO_ACEITE[lingua];
  return (
    <p>
      {resto.antes}
      <a className="c-link" href="/termos">
        {resto.termos}
      </a>
      {resto.entre}
      <a className="c-link" href="/privacidade">
        {resto.privacidade}
      </a>
      .
    </p>
  );
}

/** Which text the form answers: the action gives it to `versaoMostrada`. */
export function Selo({ selo }: Pick<TextoMostrado, 'selo'>) {
  return <input type="hidden" name="selo" value={selo} />;
}

export function CaixaDoAceite({ lingua }: Pick<TextoMostrado, 'lingua'>) {
  return (
    <label className="c-opcao">
      <input type="checkbox" name="aceito" value="sim" required />
      <span>{TEXTOS_DO_ACEITE[lingua].aceito}</span>
    </label>
  );
}
