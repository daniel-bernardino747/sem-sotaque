// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Metadata } from 'next';

import { LinksLegais } from '@/app/_documento';
import type { Trecho } from '@/conteudo/consentimento';
import { documentoNaLingua, type NomeDoDocumento } from '@/conteudo/documento';
import { HTML_LANG } from '@/lingua';
import { linguaAtual } from '@/lingua/servidor';

import { TEXTOS_PUBLICOS } from './_textos/publica';
import { MolduraPublica } from './moldura';

import './documento.css';

/** A paragraph's runs, the bold ones in `<strong>`. */
function Trechos({ trechos }: { trechos: Trecho[] }) {
  return trechos.map((t, i) => (t.negrito ? <strong key={i}>{t.texto}</strong> : t.texto));
}

/** The browser's title, in the language of the page's `<html>`, which marks it. */
export async function tituloDoDocumento(nome: NomeDoDocumento): Promise<Metadata> {
  return { title: `${TEXTOS_PUBLICOS[await linguaAtual()].links[nome]} · Clio` };
}

/**
 * `/termos` and `/privacidade` (step 22): public, one column. The frame is in
 * the language of the app; the text says its own, Portuguese until there is
 * an approved one in English (V24).
 */
export async function Documento({ nome }: { nome: NomeDoDocumento }) {
  const lingua = await linguaAtual();
  const texto = documentoNaLingua(nome, lingua);
  return (
    <MolduraPublica lingua={lingua} rodape={<LinksLegais lingua={lingua} visual="novo" />}>
      <article className="c-cartao clio-documento" lang={HTML_LANG[texto.lingua]}>
        {texto.blocos.map((b, i) => {
          if (b.tipo === 'titulo') return <h1 key={i}>{b.texto}</h1>;
          if (b.tipo === 'secao') return <h2 key={i}>{b.texto}</h2>;
          if (b.tipo === 'lista') {
            return (
              <ul key={i}>
                {b.itens.map((item, j) => (
                  <li key={j}>
                    <Trechos trechos={item} />
                  </li>
                ))}
              </ul>
            );
          }
          return (
            <p key={i}>
              <Trechos trechos={b.trechos} />
            </p>
          );
        })}
      </article>
    </MolduraPublica>
  );
}
