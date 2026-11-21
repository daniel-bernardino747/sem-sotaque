// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { semMovimento } from './som';

/**
 * The line down "Como funciona" (the prototype's script 4a): it draws as the
 * page scrolls, never back, and each hand-drawn numeral I–III is sketched when
 * the line reaches it. The steps are server markup passed in as `children`; the
 * numerals are found by their `.num` class and drawn by adding `drawn`, as in
 * the prototype. With reduced motion the line is simply there.
 */
export function Fio({ children }: { children: ReactNode }) {
  const fio = useRef<HTMLDivElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const tinta = useRef<SVGLineElement>(null);

  useEffect(() => {
    const thread = fio.current;
    const rail = trilho.current;
    const ink = tinta.current;
    if (!thread || !rail || !ink) return;
    const nums = Array.from(thread.querySelectorAll<HTMLElement>('.num'));
    if (!nums.length) return;
    const ativo = !semMovimento() && 'requestAnimationFrame' in window;
    let len = 0;
    let offs: number[] = [];
    let maxP = 0;
    let pedido = false;
    let feito = false;

    function pintar() {
      if (!ativo || !ink) return;
      ink.style.strokeDashoffset = String(len * (1 - maxP));
      const desenhado = len * maxP;
      nums.forEach((n, i) => {
        if (maxP > 0 && desenhado >= offs[i] - 1) n.classList.add('drawn');
      });
    }

    function medirTrilho() {
      if (!thread || !rail || !ink) return;
      const tr = thread.getBoundingClientRect();
      const a = nums[0].getBoundingClientRect();
      const b = nums[nums.length - 1].getBoundingClientRect();
      const topo = a.top + a.height / 2 - tr.top;
      const fundo = b.top + b.height / 2 - tr.top;
      rail.style.top = `${topo}px`;
      rail.style.bottom = 'auto';
      rail.style.height = `${Math.max(0, fundo - topo)}px`;
      len = Math.max(1, fundo - topo);
      offs = nums.map((n) => {
        const r = n.getBoundingClientRect();
        return r.top + r.height / 2 - tr.top - topo;
      });
      if (ativo) ink.style.strokeDasharray = `${len} ${len + 20}`;
      pintar();
    }

    function medir() {
      pedido = false;
      if (feito || !rail) return;
      const r = rail.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight * 0.62 - r.top) / Math.max(1, r.height)));
      if (p > maxP) {
        maxP = p;
        pintar();
      }
      if (maxP >= 1) {
        feito = true;
        window.removeEventListener('scroll', aoRolar);
      }
    }

    function aoRolar() {
      if (!pedido) {
        pedido = true;
        requestAnimationFrame(medir);
      }
    }

    if (ativo) {
      thread.classList.add('is-sketch');
      window.addEventListener('scroll', aoRolar, { passive: true });
    }
    medirTrilho();
    if (ativo) medir();

    let rz: ReturnType<typeof setTimeout> | undefined;
    function aoRedimensionar() {
      clearTimeout(rz);
      rz = setTimeout(() => {
        medirTrilho();
        if (ativo) medir();
      }, 120);
    }
    window.addEventListener('resize', aoRedimensionar);
    // The chat in step II changes height while its messages arrive: measure again.
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => medirTrilho()) : null;
    ro?.observe(thread);

    return () => {
      window.removeEventListener('scroll', aoRolar);
      window.removeEventListener('resize', aoRedimensionar);
      clearTimeout(rz);
      ro?.disconnect();
    };
  }, []);

  return (
    <div className="thread" id="thread" ref={fio}>
      <div className="thread-rail" id="thread-rail" aria-hidden="true" ref={trilho}>
        <svg>
          <line className="thread-track" x1="2" y1="0" x2="2" y2="100%" />
          <line className="thread-ink" id="thread-ink" x1="2" y1="0" x2="2" y2="100%" ref={tinta} />
        </svg>
      </div>
      {children}
    </div>
  );
}
