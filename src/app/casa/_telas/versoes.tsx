// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { versoesEntregues, type Geracao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { TEXTOS_DO_CURRICULO } from '../_textos/curriculo';
import { dataCurta } from './data-curta';

import './curriculo.css';

type NaLista = Awaited<ReturnType<typeof versoesEntregues>>[number];

/** Where the PDF of a Version is: the general résumé's, or a Vaga's. Its route checks whose it is. */
export const enderecoDoPdf = (versao: number, vagaId: string | null = null) =>
  `${vagaId ? `/casa/vagas/${vagaId}` : '/casa'}/pdf?v=${versao}`;

/** The PDF's two buttons, to download it and to open it, on a phone and on a computer. */
export async function BotoesDoPdf({
  pdf,
  principal = false,
  descricao,
}: {
  /** From `enderecoDoPdf`. */
  pdf: string;
  /** Whether downloading is the screen's main action. */
  principal?: boolean;
  /** The id of what says which Version it is. */
  descricao?: string;
}) {
  const t = TEXTOS_DO_CURRICULO[await linguaAtual()];
  return (
    <div className="c-botoes">
      <a
        href={`${pdf}&baixar=1`}
        download="resume.pdf"
        className={principal ? 'c-botao c-primario' : 'c-botao'}
        aria-describedby={descricao}
      >
        {t.baixar}
      </a>
      <a href={pdf} target="_blank" rel="noopener" className="c-botao" aria-describedby={descricao}>
        {t.abrir}
      </a>
    </div>
  );
}

/** Older Versions, each with its date and its PDF to open. */
export async function ListaDeVersoes({ versoes, vagaId }: { versoes: NaLista[]; vagaId?: string | null }) {
  const lingua = await linguaAtual();
  return (
    <ul className="clio-curriculo-versoes">
      {versoes.map((v) => (
        <li key={v.versao}>
          <a className="c-link" href={enderecoDoPdf(v.versao, vagaId)} target="_blank" rel="noopener">
            {TEXTOS_DO_CURRICULO[lingua].versao(v.versao, dataCurta(v.terminadaEm, lingua))}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * While `geracao` is written, or after it failed: the Versions of the same
 * résumé that were ready before it, the newest with its buttons. Nothing when
 * there is none. Never one as new as `geracao`, which may end while the page is
 * read. It reads no PDF: the waiting screen reads the page every few seconds.
 */
export async function VersoesProntas({ geracao }: { geracao: Pick<Geracao, 'sessaoId' | 'vagaId' | 'versao'> }) {
  const { sessaoId, vagaId } = geracao;
  const [ultima, ...anteriores] = (await versoesEntregues(sessaoId, vagaId)).filter((v) => v.versao < geracao.versao);
  if (!ultima) return null;
  const lingua = await linguaAtual();
  const t = TEXTOS_DO_CURRICULO[lingua];
  return (
    <section className="c-cartao" aria-labelledby="prontas-antes">
      <h2 id="prontas-antes">{t.versoes}</h2>
      <p>{t.prontasAntes}</p>
      <p id="ultima-pronta">
        <strong>{t.versao(ultima.versao, dataCurta(ultima.terminadaEm, lingua))}</strong>
      </p>
      <BotoesDoPdf pdf={enderecoDoPdf(ultima.versao, vagaId)} descricao="ultima-pronta" />
      {anteriores.length > 0 && <ListaDeVersoes versoes={anteriores} vagaId={vagaId} />}
    </section>
  );
}
