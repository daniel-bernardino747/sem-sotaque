// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect, useRef, useState } from 'react';

import { semMovimento, som } from './som';
import type { Textos } from './textos';

/**
 * The invented chat in step II (the prototype's script 4b): served whole; with
 * motion allowed it empties on load and, when it comes into view, plays message
 * by message, with "typing" dots before each one and the résumé line last.
 */
export function Conversa({ t }: { t: Textos['como']['conversa'] }) {
  // Who speaks each bubble: Clio, the person, Clio, the person, then the résumé line.
  const bolhas: { quem: 'c' | 'p' | 'r'; texto: string }[] = [
    { quem: 'c', texto: t.mensagens[0] },
    { quem: 'p', texto: t.mensagens[1] },
    { quem: 'c', texto: t.mensagens[2] },
    { quem: 'p', texto: t.mensagens[3] },
    { quem: 'r', texto: '' },
  ];
  // null: every bubble shown. A number: how many have arrived.
  const [mostradas, setMostradas] = useState<number | null>(null);
  const [animando, setAnimando] = useState(false);
  const [digitando, setDigitando] = useState<'c' | 'p' | null>(null);
  const [comReplay, setComReplay] = useState(false);
  const corpo = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function depois(fn: () => void, ms: number) {
    timers.current.push(setTimeout(fn, ms));
  }
  function limpar() {
    while (timers.current.length) clearTimeout(timers.current.pop());
  }
  function cheia() {
    limpar();
    setDigitando(null);
    setMostradas(null);
    setAnimando(false);
    if (corpo.current) corpo.current.style.minHeight = '';
  }
  function vazia() {
    limpar();
    const el = corpo.current;
    if (el && !el.style.minHeight) el.style.minHeight = `${el.offsetHeight}px`;
    setDigitando(null);
    setMostradas(0);
    setAnimando(true);
  }
  function tocar() {
    if (semMovimento()) {
      cheia();
      return;
    }
    vazia();
    let tempo = 400;
    bolhas.forEach((b, i) => {
      if (b.quem === 'r') {
        tempo += 600;
        depois(() => {
          setDigitando(null);
          setMostradas(i + 1);
        }, tempo);
        tempo += 400;
        return;
      }
      depois(() => setDigitando(b.quem as 'c' | 'p'), tempo);
      // The prototype times by the bubble's text, its "Clio" label included.
      tempo += b.quem === 'p' ? 850 : Math.min(1500, Math.max(750, (b.texto.length + 4) * 13));
      depois(() => {
        setDigitando(null);
        setMostradas(i + 1);
        som().ding();
      }, tempo);
      tempo += 550;
    });
    depois(() => {
      if (corpo.current) corpo.current.style.minHeight = '';
    }, tempo + 100);
  }

  useEffect(() => {
    let io: IntersectionObserver | null = null;
    if (!semMovimento() && 'IntersectionObserver' in window && caixa.current) {
      vazia();
      setComReplay(true);
      io = new IntersectionObserver(
        (entradas) => {
          for (const e of entradas) {
            if (e.isIntersecting) {
              io?.disconnect();
              tocar();
            }
          }
        },
        { threshold: 0.35 },
      );
      io.observe(caixa.current);
    }
    const lista = timers.current;
    return () => {
      io?.disconnect();
      while (lista.length) clearTimeout(lista.pop());
    };
    // Once, on load.
  }, []);

  function classe(i: number, base: string) {
    if (mostradas !== null && i >= mostradas) return `${base} cvs-wait`;
    return animando ? `${base} cvs-in` : base;
  }

  return (
    <div className="cvs" id="cvs" role="group" aria-label={t.aria} ref={caixa}>
      <div className="cvs-head">
        <span>{t.cabeca}</span>
        <span className="cvs-tools">
          <button className="linkbtn" type="button" id="cvs-replay" hidden={!comReplay} onClick={tocar}>
            {t.verDeNovo}
          </button>
          <span className="example-tag">{t.exemplo}</span>
        </span>
      </div>
      <div className="cvs-body" id="cvs-body" ref={corpo}>
        {bolhas.map((b, i) =>
          b.quem === 'r' ? (
            <p key={i} className={classe(i, 'cvs-bub cvs-r')}>
              <span className="cvs-who">{t.linha}</span>
              <span lang="en">
                Cut support tickets about stuck orders from{' '}
                <span className="c-estimado cvs-est" title={t.estimadoTitle}>
                  ~30
                </span>{' '}
                a week to <span className="c-afirmado">1–2</span> by building the order-status panel the support team checks first.
              </span>
            </p>
          ) : (
            <p key={i} className={classe(i, `cvs-bub ${b.quem === 'c' ? 'cvs-c' : 'cvs-p'}`)}>
              <span className="cvs-who">{b.quem === 'c' ? 'Clio' : t.voce}</span>
              {b.texto}
            </p>
          ),
        )}
        {/* After the last bubble shown: the ones still to come are display:none, so this sits where the next one will. */}
        <p className={digitando === 'p' ? 'cvs-typing cvs-me' : 'cvs-typing'} id="cvs-typing" aria-hidden="true" hidden={!digitando}>
          <span></span>
          <span></span>
          <span></span>
        </p>
      </div>
    </div>
  );
}
