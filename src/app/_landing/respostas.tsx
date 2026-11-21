// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

import { semMovimento, som } from './som';
import type { Textos } from './textos';

/** The replies, from the same invented companies as the inbox, to Rodrigo. */
const EMAILS = [
  {
    av: 'B',
    cor: '#dff1e9',
    de: 'Brightloop · Engineering',
    assunto: 'Re: Backend Engineer, next steps',
    previa: 'Hi Rodrigo, thanks for applying. Your work on the charges API caught our attention. Do you have 30 minutes next week?',
    r: '-3deg',
  },
  {
    av: 'H',
    cor: '#e6e1f3',
    de: 'Halvor Pay · Talent',
    assunto: 'Interview invitation: Senior Backend Engineer',
    previa: 'We’d love to hear more about your payments work. Here’s a link to pick a time that suits you.',
    r: '2.5deg',
  },
  {
    av: 'K',
    cor: '#dfeaf0',
    de: 'Kestrel Labs',
    assunto: 'Next round: technical interview',
    previa: 'Thanks for the great first call. The next step is a 60-minute session with two of our engineers.',
    r: '1.5deg',
  },
  {
    av: 'O',
    cor: '#efe6dc',
    de: 'Oakfield Data',
    assunto: 'Your application stood out',
    previa: 'Your résumé made the impact easy to see. Are you free Thursday for a quick chat with the hiring manager?',
    r: '-2deg',
  },
];

/**
 * "Depois, o e-mail que você quer abrir" (the prototype's script 7): the
 * replies float in place; when the section first comes into view, and on
 * "Receber de novo", they arrive again, with a ding each if the sound is on.
 */
export function Respostas({ t }: { t: Textos['resposta'] }) {
  const palco = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function chegar() {
    const el = palco.current;
    if (semMovimento() || !el) return;
    while (timers.current.length) clearTimeout(timers.current.pop());
    el.classList.remove('okm-vem');
    void el.offsetWidth;
    el.classList.add('okm-vem');
    for (let k = 0; k < EMAILS.length; k++) timers.current.push(setTimeout(() => som().ding(), 250 + k * 380));
    timers.current.push(setTimeout(() => el.classList.remove('okm-vem'), 3200));
  }

  useEffect(() => {
    let io: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window && !semMovimento() && palco.current) {
      io = new IntersectionObserver(
        (entradas) => {
          for (const e of entradas) {
            if (e.isIntersecting) {
              io?.disconnect();
              chegar();
            }
          }
        },
        { threshold: 0.4 },
      );
      io.observe(palco.current);
    }
    const lista = timers.current;
    return () => {
      io?.disconnect();
      while (lista.length) clearTimeout(lista.pop());
    };
    // Once, on load.
  }, []);

  return (
    <>
      <div className="okm-head">
        <h2 id="h-resposta">{t.titulo}</h2>
        <div className="okm-tools">
          <span className="example-tag">{t.exemplo}</span>
          <button className="linkbtn" type="button" id="replay-reply" onClick={chegar}>
            {t.deNovo}
          </button>
        </div>
      </div>
      <div className="okm-palco" id="okm-palco" role="region" aria-label={t.aria} ref={palco}>
        {EMAILS.map((m, i) => (
          <article key={m.de} className={`okm okm-${i + 1}`} style={{ '--r': m.r, '--i': i } as CSSProperties}>
            <div className="okm-top">
              <span className="okm-av" style={{ '--av': m.cor } as CSSProperties} aria-hidden="true">
                {m.av}
              </span>
              <div className="okm-de">
                <b>{m.de}</b>
                <span>{t.emails[i].quando}</span>
              </div>
              <span className="okm-chip">{t.emails[i].chip}</span>
            </div>
            <p className="okm-subj" lang="en">
              {m.assunto}
            </p>
            <p className="okm-prev" lang="en">
              {m.previa}
            </p>
          </article>
        ))}
      </div>
    </>
  );
}
