// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { Fragment, useEffect, useRef, useState } from 'react';

import { semMovimento } from './som';
import type { Textos } from './textos';

type Palavra = string | { w: string; k: 'est' | 'af' };

/** The app's own marks (componentes.css). On a span: a browser paints a <mark> yellow, the colour of an estimate. */
const MARCA = { est: 'c-estimado', af: 'c-afirmado' };

/**
 * Rodrigo's three bullets (`scripts/personas.ts`, `sabe-os-numeros`): the
 * "before" is his résumé, in Portuguese on both pages; the "after" is the line
 * the interrogation and the generation wrote, word by word, with each number
 * marked by where it came from.
 */
const EXEMPLOS: { antes: string; depois: Palavra[] }[] = [
  {
    antes: 'Implementei a idempotência na API de cobranças, eliminando cobranças duplicadas.',
    depois: ['Ended', { w: '~30', k: 'est' }, 'support', 'tickets', 'a', 'month', 'about', 'duplicate', 'charges,', 'with', { w: 'none', k: 'af' }, 'in', 'the', 'following', { w: '3', k: 'af' }, 'months,', 'by', 'making', 'the', 'charges', 'API', 'idempotent.'],
  },
  {
    antes: 'Automatizei a geração de relatórios de frete que o financeiro fazia em planilha.',
    depois: ['Cut', 'freight', 'reporting', 'from', { w: '~2', k: 'est' }, 'days', 'a', 'month', 'of', 'manual', 'spreadsheet', 'work', 'to', { w: 'one', k: 'af' }, 'click', 'by', 'automating', 'report', 'generation', 'for', 'the', 'finance', 'team.'],
  },
  {
    antes: 'O painel de pedidos reduziu os chamados do suporte.',
    depois: ['Cut', 'support', 'tickets', 'about', 'stuck', 'orders', 'from', { w: '~30', k: 'est' }, 'a', 'week', 'to', { w: '1–2', k: 'af' }, 'by', 'building', 'the', 'order-status', 'panel', 'the', 'support', 'team', 'checks', 'first.'],
  },
];

const ESPERA = 120;
const PASSO = 70;

/**
 * "Antes e depois de um bullet" (the prototype's script 3): tabs swap the
 * example, and the "after" is rewritten word by word when it first comes into
 * view, on a tab, and on "Reescrever de novo". Served whole: if the script
 * stops halfway, dropping `ab-anim` shows every word.
 */
export function AntesDepois({ t }: { t: Textos['antesDepois'] }) {
  const [ex, setEx] = useState(0);
  const [anim, setAnim] = useState(false);
  const [acesas, setAcesas] = useState(0);
  const raiz = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function limpar() {
    while (timers.current.length) clearTimeout(timers.current.pop());
    setAnim(false);
  }

  function escrever(i: number) {
    limpar();
    if (semMovimento()) return;
    const total = EXEMPLOS[i].depois.length;
    setAcesas(0);
    setAnim(true);
    for (let j = 0; j < total; j++) timers.current.push(setTimeout(() => setAcesas(j + 1), ESPERA + j * PASSO));
    timers.current.push(setTimeout(() => setAnim(false), ESPERA + total * PASSO + 300));
  }

  function escolher(i: number) {
    setEx(i);
    escrever(i);
  }

  useEffect(() => {
    let io: IntersectionObserver | null = null;
    if (!semMovimento() && 'IntersectionObserver' in window && raiz.current) {
      io = new IntersectionObserver(
        (es) => {
          for (const e of es) {
            if (e.isIntersecting) {
              io?.disconnect();
              escrever(0);
            }
          }
        },
        { threshold: 0.5 },
      );
      io.observe(raiz.current);
    }
    const lista = timers.current;
    return () => {
      io?.disconnect();
      while (lista.length) clearTimeout(lista.pop());
    };
    // Once, on load.
  }, []);

  const exemplo = EXEMPLOS[ex];
  const textos = t.exemplos[ex];

  return (
    <div className={anim ? 'ab ab-anim' : 'ab'} id="ab" role="group" aria-labelledby="ab-titulo" ref={raiz}>
      <div className="ab-topo">
        <p className="ab-titulo" id="ab-titulo">
          {t.titulo} <span className="example-tag">{t.exemplo}</span>
        </p>
        <div className="ab-abas" role="group" aria-label={t.abasAria}>
          {t.abas.map((aba, i) => (
            <button key={aba} className="ab-aba" type="button" data-ex={i} aria-pressed={i === ex} onClick={() => escolher(i)}>
              {aba}
            </button>
          ))}
        </div>
      </div>
      <div className="ab-corpo">
        <div className="ab-linha ab-antes">
          <span className="ab-k">{t.antes}</span>
          {textos.glosa ? (
            <div>
              <p lang="pt-BR" id="ab-antes">
                {exemplo.antes}
              </p>
              <p className="ab-gloss">
                <span className="ab-gloss-k">{t.emIngles}</span>
                <span id="ab-gloss">{textos.glosa}</span>
              </p>
            </div>
          ) : (
            <p lang="pt-BR" id="ab-antes">
              {exemplo.antes}
            </p>
          )}
        </div>
        <div className="ab-linha ab-depois">
          <span className="ab-k">{t.depois}</span>
          <p lang="en" id="ab-depois" aria-live="polite">
            {exemplo.depois.map((p, j) => {
              const classe = j < acesas ? 'ab-w on' : 'ab-w';
              return (
                <Fragment key={`${ex}-${j}`}>
                  {typeof p === 'string' ? (
                    <span className={classe}>{p}</span>
                  ) : (
                    <span className={`${classe} ab-n ${MARCA[p.k]}`} data-k={p.k === 'est' ? t.estimado : t.afirmado}>
                      {p.w}
                    </span>
                  )}
                  {j < exemplo.depois.length - 1 && ' '}
                </Fragment>
              );
            })}
          </p>
        </div>
      </div>
      <div className="ab-pe">
        <ul className="ab-origem" id="ab-origem" aria-label={t.origemAria}>
          {textos.origem.map((o, i) => (
            <li key={o.n}>
              <span className={`ab-n ${MARCA[i === 0 ? 'est' : 'af']}`}>{o.n}</span>
              <span>{o.t}</span>
            </li>
          ))}
        </ul>
        <div className="ab-lado">
          <p>{t.lado}</p>
          <button className="linkbtn" type="button" id="ab-replay" onClick={() => escrever(ex)}>
            {t.reescrever}
          </button>
        </div>
      </div>
    </div>
  );
}
