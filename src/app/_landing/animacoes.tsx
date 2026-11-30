// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';

import { semMovimento } from './som';
import type { Textos } from './textos';

type Emb = Textos['emBreve'];

/**
 * The phases of an animation, as a number that climbs from 0 to `marcos.length`
 * at the given times (ms), while `ativo` (its dialog is open). After `ciclo` ms
 * it starts over, with `volta` one higher. With reduced motion, it goes
 * straight to the last phase and stays. `deNovo` starts it over by hand.
 */
function useFases(ativo: boolean, marcos: number[], ciclo: number) {
  const [fase, setFase] = useState(0);
  const [volta, setVolta] = useState(0);
  const [pedido, setPedido] = useState(0);

  useEffect(() => {
    if (!ativo) {
      setFase(0);
      return;
    }
    if (semMovimento()) {
      setFase(marcos.length);
      return;
    }
    setFase(0);
    const timers = marcos.map((ms, i) => setTimeout(() => setFase(i + 1), ms));
    timers.push(setTimeout(() => setVolta((v) => v + 1), ciclo));
    return () => timers.forEach(clearTimeout);
  }, [ativo, volta, pedido]); // marcos and ciclo are constants of each animation

  return { fase, volta, deNovo: () => setPedido((p) => p + 1) };
}

/** "on" from phase `n` on: the class that brings an element in. */
const em = (fase: number, n: number) => (fase >= n ? ' on' : '');

/**
 * A sentence with its numbers marked by where they came from (V13): a "~N" is
 * an estimate, and `afirmado` is the one it states. The marks light up with
 * `marcar`, keeping their room before it. `extra` goes right after an estimate
 * (the origin chip), outside its mark.
 */
export function comNumeros(frase: string, marcar: boolean, afirmado?: string, extra?: ReactNode) {
  const on = marcar ? ' on' : '';
  return frase.split(/(~\d+)/).flatMap((pedaco, i): ReactNode[] => {
    if (/^~\d+$/.test(pedaco))
      return [
        <span key={i} className={`c-estimado an-num${on}`}>
          {pedaco}
        </span>,
        extra && <Fragment key={`${i}-extra`}>{extra}</Fragment>,
      ];
    const onde = afirmado ? pedaco.indexOf(afirmado) : -1;
    if (!afirmado || onde < 0) return [pedaco];
    return [
      pedaco.slice(0, onde),
      <span key={i} className={`c-afirmado an-num${on}`}>
        {afirmado}
      </span>,
      pedaco.slice(onde + afirmado.length),
    ];
  });
}

/** The size each animation is drawn at; on a bigger stage it is zoomed to fill it, the same in every phase. */
const DESENHO = { largura: 680, altura: 400 };

function Moldura({ rotulo, deNovo, aoRepetir, children }: { rotulo: string; deNovo: string; aoRepetir: () => void; children: ReactNode }) {
  const palco = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = palco.current;
    if (!el || !('ResizeObserver' in window)) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      // narrow stage: the CSS stacks the animation in one column, at its own size
      const grande = width >= 600;
      el.toggleAttribute('data-grande', grande);
      const esc = Math.min(width / DESENHO.largura, height / DESENHO.altura, 1.9);
      el.style.setProperty('--esc', grande ? String(Math.max(1, esc)) : '1');
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="sched-anim-wrap">
      <div className="sched-anim" role="img" aria-label={rotulo} ref={palco}>
        {children}
      </div>
      <button type="button" className="linkbtn sched-replay" onClick={aoRepetir}>
        {deNovo}
      </button>
    </div>
  );
}

/*
 * O seu pitch: the job (1), Rodrigo's stories (2), the three that answer the
 * job light up with the requirement's number (3), the pitch card with its three
 * sentences one by one (4–6), the "~30" with its origin (7), the clock (8).
 */
const MARCOS_PITCH = [0, 1100, 2300, 3500, 4300, 5100, 5900, 6700];

export function AnimPitch({ t, rotulo, ativo }: { t: Emb; rotulo: string; ativo: boolean }) {
  const p = t.pitch;
  const { fase, deNovo } = useFases(ativo, MARCOS_PITCH, 10000);
  const numeroDe = (h: number) => p.casam.indexOf(h);

  return (
    <Moldura rotulo={rotulo} deNovo={t.deNovo} aoRepetir={deNovo}>
      <div className="an-pitch" aria-hidden="true">
        <div className="an-col">
          <div className={`an-card an-vaga${em(fase, 1)}`}>
            <b>{p.vaga}</b>
            <ol>
              {p.requisitos.map((r, i) => (
                <li key={r} className={em(fase, 3)}>
                  <span className="an-n">{i + 1}</span>
                  <span className="an-req">{r}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className={`an-carreira${em(fase, 2)}`}>
            <span className="an-label">{p.carreira}</span>
            <ul>
              {p.historias.map((h, i) => {
                const n = numeroDe(i);
                const casa = n >= 0;
                return (
                  <li
                    key={h}
                    className={`an-hist${fase >= 3 ? (casa ? ' casa' : ' apaga') : ''}`}
                    style={{ transitionDelay: fase >= 2 && fase < 3 ? `${i * 70}ms` : '0ms' }}
                  >
                    {casa && fase >= 3 && <span className="an-n">{n + 1}</span>}
                    {h}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className={`an-card an-saida${em(fase, 4)}`}>
          <div className="an-saida-head">
            <b>{p.cartao}</b>
            <span className={`an-tempo${em(fase, 8)}`}>{p.tempo}</span>
          </div>
          {p.frases.map((f, i) => (
            <p key={f} className={`an-frase${em(fase, 4 + i)}`}>
              <span className="an-rotulo">
                <span className="an-n">{i + 1}</span>
                {p.rotulos[i]}
              </span>
              {comNumeros(f, fase >= 7, undefined, <span className={`an-origem${em(fase, 7)}`}>{p.origem}</span>)}
            </p>
          ))}
        </div>
      </div>
    </Moldura>
  );
}

/*
 * Treino: the question (1), the story slides in (2), S, T, A, R one by one
 * (3–6), the opening line in English (7), the numbers marked and the follow-up
 * question (8). Each loop takes the next question: behavioral, then technical.
 */
const MARCOS_TREINO = [0, 1300, 2100, 2600, 3100, 3600, 4500, 6000];

export function AnimTreino({ t, rotulo, ativo }: { t: Emb; rotulo: string; ativo: boolean }) {
  const tr = t.treino;
  const { fase, volta, deNovo } = useFases(ativo, MARCOS_TREINO, 10000);
  const v = tr.voltas[volta % tr.voltas.length];

  return (
    <Moldura rotulo={rotulo} deNovo={t.deNovo} aoRepetir={deNovo}>
      <div className="an-treino" aria-hidden="true">
        <div className="an-col an-falas">
          <div className={`an-bolha${em(fase, 1)}`}>
            <span className="an-label">
              {tr.entrevistador} · <span className="an-chip">{v.tipo}</span>
            </span>
            <p>{v.pergunta}</p>
          </div>
          <div className={`an-bolha an-segue${em(fase, 8)}`}>
            <span className="an-label">
              {tr.entrevistador} · <span className="an-chip an-chip-cava">{tr.cava}</span>
            </span>
            <p>{v.seguinte}</p>
          </div>
        </div>

        <div className={`an-card an-historia${em(fase, 2)}`}>
          <span className="an-label">
            {tr.voce} · <b>{v.historia}</b>
          </span>
          <ul className="an-star">
            {(['S', 'T', 'A', 'R'] as const).map((letra, i) => (
              <li key={letra} className={em(fase, 3 + i)}>
                <span className="an-letra">{letra}</span>
                <span>{comNumeros(v.star[i], fase >= 8, v.afirmado)}</span>
              </li>
            ))}
          </ul>
          <p className={`an-abertura${em(fase, 7)}`}>{comNumeros(v.abertura, fase >= 8)}</p>
        </div>
      </div>
    </Moldura>
  );
}
