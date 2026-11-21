// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { NaoLidas } from './contagem';
import type { Textos } from './textos';

type Secao = keyof Textos['pastas']['nomes'];

const ICONES: Record<Secao, ReactNode> = {
  entrada: (
    <>
      <path d="M2.5 11.5h4l1.5 2.5h4l1.5-2.5h4" />
      <path d="M4.5 4h11l2 7.5V16h-15v-4.5z" strokeLinejoin="round" />
    </>
  ),
  rascunhos: <path d="M12.5 3.5l4 4L7 17H3v-4z" strokeLinejoin="round" />,
  virada: (
    <>
      <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" />
      <path d="m3 5.5 7 5.5 7-5.5" />
    </>
  ),
  como: <path d="M3 4.5h14v9H8l-4 3v-3H3z" strokeLinejoin="round" />,
  vaga: (
    <path
      d="M15.5 9.5 9.8 15.2a3.5 3.5 0 0 1-5-5l6.4-6.4a2.3 2.3 0 0 1 3.3 3.3l-6.4 6.4a1.2 1.2 0 0 1-1.7-1.7l5.7-5.7"
      strokeLinecap="round"
    />
  ),
  resposta: (
    <>
      <path d="M8 5 3 10l5 5" />
      <path d="M3.5 10H12a5 5 0 0 1 5 5v1" strokeLinecap="round" />
    </>
  ),
  'em-breve': (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6v4l2.5 2" strokeLinecap="round" />
    </>
  ),
  preco: (
    <>
      <path d="M3 4h7.5l6.5 6.5-6.5 6.5L3 10.5z" strokeLinejoin="round" />
      <circle cx="7" cy="8" r="1.2" />
    </>
  ),
};

const SECOES = Object.keys(ICONES) as Secao[];

/**
 * The side "folders" (the prototype's last script): one per section, the one
 * in the middle band of the screen marked current. On a phone they become a
 * scrolling strip under the top bar (landing.css).
 */
export function Pastas({ t, assinar }: { t: Textos['pastas']; assinar: string }) {
  const [atual, setAtual] = useState<Secao | null>(null);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting && (SECOES as string[]).includes(e.target.id)) setAtual(e.target.id as Secao);
        }
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    for (const id of SECOES) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  return (
    <nav className="folders" aria-label={t.aria}>
      <a className="btn btn-primary compose" href="#preco">
        {assinar}
      </a>
      <ul>
        {SECOES.map((s) => (
          <li key={s}>
            <a href={`#${s}`} data-sec={s} aria-current={atual === s ? 'true' : undefined}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                {ICONES[s]}
              </svg>
              {t.nomes[s]}
              {s === 'entrada' && <NaoLidas className="badge" />}
              {s === 'rascunhos' && <span className="badge">3</span>}
              {s === 'em-breve' && <span className="badge soon">{t.emBreve}</span>}
            </a>
          </li>
        ))}
      </ul>
      <p className="owner">{t.dono}</p>
    </nav>
  );
}
