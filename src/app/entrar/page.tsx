// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { CODIGO_FONTE } from '@/app/_documento';
import { EscolhaDeLingua } from '@/app/_lingua/escolha-de-lingua';
import { VIEWPORT_CLARO } from '@/app/_visual/viewport';
import { contaAtual } from '@/conta/servidor';
import { linguaAtual } from '@/lingua/servidor';

import { TEXTOS_DA_ENTRADA } from './_textos/entrar';
import { BotoesDeEntrar } from './botoes';
import { MolduraDaEntrada } from './moldura';

export const viewport = VIEWPORT_CLARO;

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${TEXTOS_DA_ENTRADA[await linguaAtual()].titulo} · Clio`, robots: { index: false, follow: false } };
}

/** The sign-in (step 20): GitHub or Google, nothing else, and PT/EN (V22). Signed in already goes home. */
export default async function Entrar({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  if (await contaAtual()) redirect('/casa');
  const [{ erro: codigo }, lingua] = await Promise.all([searchParams, linguaAtual()]);
  const t = TEXTOS_DA_ENTRADA[lingua];
  const erro = codigo === '1' ? t.erros.geral : codigo === 'link' ? t.erros.link : null;

  return (
    <MolduraDaEntrada
      topo={<EscolhaDeLingua />}
      rodape={
        <div className="c-botoes">
          <a className="c-link c-neutro" href="/termos">
            {t.rodape.termos}
          </a>
          <a className="c-link c-neutro" href="/privacidade">
            {t.rodape.privacidade}
          </a>
          <a className="c-link c-neutro" href={CODIGO_FONTE}>
            {t.rodape.codigo}
          </a>
        </div>
      }
    >
      <section className="c-cartao">
        <h1>{t.titulo}</h1>
        <p>{t.texto}</p>
        {erro && (
          <p className="c-erro" role="alert">
            {erro}
          </p>
        )}
        <BotoesDeEntrar caminho={(p) => `/api/auth/${p}`} />
      </section>
      <p className="c-suave c-pequeno">{t.aviso}</p>
    </MolduraDaEntrada>
  );
}
