// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { redirect } from 'next/navigation';

import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { entradaAtual } from '@/conta/servidor';
import { corpusDaSessao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { MolduraNova } from '../_telas/moldura-nova';
import { TEXTOS_DE_EXPORTAR } from '../_textos/exportar';

import '../_telas/ajustes.css';

export const metadata = { robots: { index: false, follow: false } };
export const viewport = VIEWPORT_CLARO;

/**
 * "Baixar meu Corpus" (step 27): what the file holds and the button that
 * downloads it. Open to any signed-in account, with or without a
 * subscription (C6), so it never goes through `sessaoDaRota`. Reading the
 * account (`entradaAtual`) makes it per request, `MODO=local` included.
 */
export default async function PaginaDeExportar() {
  const entrada = await entradaAtual();
  if (!entrada?.sessao) redirect('/entrar');
  const [corpus, lingua] = await Promise.all([corpusDaSessao(entrada.sessao.id), linguaAtual()]);
  const t = TEXTOS_DE_EXPORTAR[lingua];
  const vazio = corpus.affiliations.length === 0 && corpus.accomplishments.length === 0;
  const confidenciais = corpus.affiliations.some((a) => a.confidencial);

  return (
    <MolduraNova area="conta">
      <h1>{t.titulo}</h1>
      {vazio ? (
        <p>{t.vazio}</p>
      ) : (
        <>
          <section className="c-cartao">
            <p>{t.texto}</p>
            <ul className="clio-corpus-usos">
              <li>{t.levar}</li>
              <li>{t.mostrar}</li>
            </ul>
            <p>{t.fora}</p>
          </section>
          {confidenciais && (
            <p className="c-aviso" role="note">
              {t.confidenciais}
            </p>
          )}
          <div className="c-botoes c-empilha">
            <a className="c-botao c-primario" href="/casa/exportar/arquivo" download>
              {t.baixar}
            </a>
          </div>
        </>
      )}
    </MolduraNova>
  );
}
