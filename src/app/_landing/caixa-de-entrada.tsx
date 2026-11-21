// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { useContagem } from './contagem';
import { LINHAS, NAO_LIDAS, type Linha } from './linhas';
import { semMovimento, som } from './som';
import type { Textos } from './textos';

const INTERVALO = 720;

/**
 * The hero's inbox (the prototype's script 1): served full; with motion allowed
 * it empties on load and the rejections arrive one by one, oldest first, each
 * on top, with a toast and, only if the person turned the sound on, a ding.
 */
export function CaixaDeEntrada({ t }: { t: Textos['caixa'] }) {
  const { n, mudar } = useContagem();
  // null: every row in place. A number: how many have arrived, from the bottom up.
  const [chegadas, setChegadas] = useState<number | null>(null);
  const [animou, setAnimou] = useState(false);
  // Until the client takes over, the rows keep their room unseen (landing.css, "a porta do React").
  const [chegando, setChegando] = useState(true);
  const [aviso, setAviso] = useState<{ de: string; assunto: string } | null>(null);
  const [avisoVisivel, setAvisoVisivel] = useState(false);
  const [somDisponivel, setSomDisponivel] = useState(false);
  const [somLigado, setSomLigado] = useState(false);

  const caixa = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLOListElement>(null);
  const conta = useRef<HTMLSpanElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const timerAviso = useRef<ReturnType<typeof setTimeout>>(undefined);

  function limparTimers() {
    while (timers.current.length) clearTimeout(timers.current.pop());
  }

  function pulsar() {
    const el = conta.current;
    if (!el) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  function mostrarAviso(linha: Linha) {
    setAviso({ de: linha.de, assunto: linha.assunto });
    setAvisoVisivel(true);
    clearTimeout(timerAviso.current);
    timerAviso.current = setTimeout(() => setAvisoVisivel(false), 1500);
  }

  function cheia() {
    limparTimers();
    setChegadas(null);
    setAnimou(false);
    mudar(NAO_LIDAS);
    if (lista.current) lista.current.style.minHeight = '';
    setAvisoVisivel(false);
  }

  function vazia() {
    limparTimers();
    const el = lista.current;
    if (el && !el.style.minHeight) el.style.minHeight = `${el.offsetHeight}px`;
    mudar(0);
    setChegadas(0);
    setAnimou(true);
  }

  function encher() {
    if (semMovimento()) {
      cheia();
      return;
    }
    vazia();
    let lidas = 0;
    // From the oldest (the bottom row) to the newest: each one lands on top.
    for (let i = 0; i < LINHAS.length; i++) {
      const linha = LINHAS[LINHAS.length - 1 - i];
      timers.current.push(
        setTimeout(() => {
          setChegadas(i + 1);
          if (linha) {
            lidas++;
            mudar(lidas);
            pulsar();
            mostrarAviso(linha);
            som().ding();
          }
        }, 450 + i * INTERVALO),
      );
    }
    timers.current.push(
      setTimeout(
        () => {
          if (lista.current) lista.current.style.minHeight = '';
        },
        450 + LINHAS.length * INTERVALO + 600,
      ),
    );
  }

  useEffect(() => {
    const s = som();
    let desassinar = () => {};
    if (s.disponivel) {
      setSomDisponivel(true);
      setSomLigado(s.ligado());
      desassinar = s.assinar(setSomLigado);
    }
    let io: IntersectionObserver | null = null;
    if (!semMovimento() && 'IntersectionObserver' in window && caixa.current) {
      vazia();
      io = new IntersectionObserver(
        (entradas) => {
          for (const e of entradas) {
            if (e.isIntersecting) {
              io?.disconnect();
              encher();
            }
          }
        },
        { threshold: 0.2 },
      );
      io.observe(caixa.current);
    }
    setChegando(false);
    return () => {
      desassinar();
      io?.disconnect();
      limparTimers();
      clearTimeout(timerAviso.current);
    };
    // Once, on load, as the prototype's script runs once.
  }, []);

  function alternarSom() {
    const s = som();
    s.ligar(!s.ligado(), true);
    if (s.ligado()) s.ding();
  }

  function receberDeNovo() {
    const s = som();
    // The click is a gesture: it turns the sound on, unless the person turned it off.
    if (!semMovimento() && !s.mexeu() && !s.ligado()) s.ligar(true, false);
    encher();
  }

  return (
    <div className="pane inbox" id="hero-inbox" role="region" aria-label={t.aria} ref={caixa}>
      <div className="pane-bar inbox-bar">
        <strong>{t.titulo}</strong>
        <span>
          <span className="unread-n" id="hero-count" data-unread="" ref={conta}>
            {n}
          </span>{' '}
          {t.naoLidas}
        </span>
        <span className="example-tag">{t.exemplo}</span>
        <button
          className="sound-btn spacer"
          type="button"
          id="sound-toggle"
          aria-pressed={somLigado}
          hidden={!somDisponivel}
          onClick={alternarSom}
        >
          <svg className="ic-off" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 8h3l4-3.5v11L6 12H3z" strokeLinejoin="round" />
            <path d="m13.5 8 4 4m0-4-4 4" strokeLinecap="round" />
          </svg>
          <svg className="ic-on" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 8h3l4-3.5v11L6 12H3z" strokeLinejoin="round" />
            <path d="M13 7.5a3.5 3.5 0 0 1 0 5M15.2 5.3a6.6 6.6 0 0 1 0 9.4" strokeLinecap="round" />
          </svg>
          <span id="sound-label">{somLigado ? t.somLigado : t.ligarSom}</span>
        </button>
        <button className="linkbtn" type="button" id="replay-hero" onClick={receberDeNovo}>
          {t.deNovo}
        </button>
      </div>
      <ol className={chegando ? 'rows chegando' : 'rows'} id="hero-rows" aria-live="off" ref={lista}>
        {LINHAS.map((linha, i) => {
          const esperando = chegadas !== null && i < LINHAS.length - chegadas;
          const classe = ['row', linha ? 'unread' : 'ghost', esperando && 'is-waiting', animou && !esperando && 'arrive']
            .filter(Boolean)
            .join(' ');
          if (!linha) {
            return (
              <li key={i} className={classe}>
                <span className="av" aria-hidden="true">
                  ?
                </span>
                <div>
                  <div className="row-top">
                    <span className="from">{t.fantasma.de}</span>
                    <span className="when">{t.quando[i]}</span>
                  </div>
                  <p className="subj">
                    Backend Engineer (Remote) <span className="chip chip-ghost">{t.fantasma.semResposta}</span>
                  </p>
                  <p className="prev">{t.fantasma.previa}</p>
                </div>
              </li>
            );
          }
          return (
            <li key={i} className={classe}>
              <span className="av" style={{ '--av': linha.cor } as CSSProperties} aria-hidden="true">
                {linha.av}
              </span>
              <div>
                <div className="row-top">
                  <span className="from">{linha.de}</span>
                  <span className="when">{t.quando[i]}</span>
                </div>
                <p className="subj">{linha.assunto}</p>
                <p className="prev" lang="en">
                  {linha.previa}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="inbox-foot">
        <span className="translate">{t.traducao}</span>
        <span>{t.nenhum}</span>
      </div>
      <div className={avisoVisivel ? 'toast show' : 'toast'} id="hero-toast" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
          <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" />
          <path d="m3 5.5 7 5.5 7-5.5" />
        </svg>
        <div>
          <b id="hero-toast-from">{aviso?.de ?? t.novaMensagem}</b>
          <span id="hero-toast-subj">{aviso?.assunto ?? ''}</span>
        </div>
      </div>
    </div>
  );
}
