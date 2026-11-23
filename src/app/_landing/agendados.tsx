// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useRef, useState } from 'react';

import { AnimPitch, AnimTreino } from './animacoes';
import type { Textos } from './textos';

/** The animation of each item, in the order of `t.itens`. */
const ANIMACOES = [AnimPitch, AnimTreino];

/**
 * "Agendados" (section 8): what is not built yet, each with a "Veja mais" that
 * opens a native <dialog> telling how its flow will work, with an animation of
 * it (animacoes.tsx) that plays only while its dialog is open.
 * Esc closes it (the browser does), and so do "Fechar" and a click outside.
 */
const RELOGIO = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    <circle cx="10" cy="10" r="7" />
    <path d="M10 6v4l2.5 2" strokeLinecap="round" />
  </svg>
);

export function Agendados({ t }: { t: Textos['emBreve'] }) {
  const dialogos = useRef<(HTMLDialogElement | null)[]>([]);
  const [aberto, setAberto] = useState<number | null>(null);

  return (
    <>
      <ul className="scheduled">
        {t.itens.map((item, i) => (
          <li key={item.b}>
            {RELOGIO}
            <div>
              <b>{item.b}</b>
              <span className="d">{item.d}</span>
              <button
                type="button"
                className="sched-more"
                aria-haspopup="dialog"
                aria-controls={`agendado-${i}`}
                onClick={() => {
                  dialogos.current[i]?.showModal();
                  setAberto(i);
                }}
              >
                {t.vejaMais}
              </button>
            </div>
            <span className="soon-tag">{t.tag}</span>
          </li>
        ))}
      </ul>

      {/* the dialogs sit after the list, so its row styles never reach inside them */}
      {t.itens.map((item, i) => {
        const id = `agendado-${i}`;
        const Animacao = ANIMACOES[i];
        return (
          <dialog
            key={item.b}
            id={id}
            className="sched-modal"
            aria-labelledby={`${id}-t`}
            onClose={() => setAberto(null)}
            ref={(el) => {
              dialogos.current[i] = el;
            }}
            onClick={(e) => {
              // a click on the backdrop lands on the <dialog> itself, outside its box
              if (e.target === e.currentTarget) e.currentTarget.close();
            }}
          >
            <div className="sched-box">
              <div className="sched-head">
                <h3 id={`${id}-t`}>{item.b}</h3>
                <button
                  type="button"
                  className="sched-x"
                  aria-label={t.fechar}
                  onClick={() => dialogos.current[i]?.close()}
                >
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="m5 5 10 10M15 5 5 15" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <div className="sched-texto">
                <p>{item.modal.texto}</p>
                <ol className="sched-steps">
                  {item.modal.passos.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ol>
                <p className="sched-note">{t.aviso}</p>
              </div>
              {Animacao && <Animacao t={t} rotulo={item.modal.animacao} ativo={aberto === i} />}
            </div>
          </dialog>
        );
      })}
    </>
  );
}
