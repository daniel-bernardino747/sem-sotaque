// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { semMovimento } from './som';
import type { Lingua } from './lingua';
import type { Textos } from './textos';

type Aba = 'cv' | 'ats' | 'gap';
const ABAS: Aba[] = ['cv', 'ats', 'gap'];
type Estado = 'idle' | 'running' | 'done';

/** A term of the ad, coloured by what the reading found once it has run. */
function K({ s, children }: { s: 'ok' | 'miss'; children: string }) {
  return (
    <span className="uv-k" data-s={s}>
      {children}
    </span>
  );
}

/**
 * "Por vaga" (the prototype's script 5): an invented ad for an invented
 * company, read against Rodrigo's career. Served with the result in place;
 * with motion allowed it clears on load and runs when it comes into view: the
 * log, then the three tabs (résumé, the ATS reading, what is not covered).
 * The tabs follow the ARIA tabs pattern (arrows, Home, End).
 *
 * The app does not read like an ATS yet: its tab says so, and nothing else
 * here may use it (step 29).
 */
export function PorVaga({ t, lingua }: { t: Textos['vaga']; lingua: Lingua }) {
  // Portuguese words inside the English blocks carry their own lang, on the Portuguese page only.
  const pt = lingua === 'pt' ? 'pt-BR' : undefined;
  const [estado, setEstado] = useState<Estado>('done');
  const [log, setLog] = useState(() => t.log.map((texto) => ({ texto, feito: true })));
  const [rodou, setRodou] = useState(true);
  const [saida, setSaida] = useState(true);
  const [entrando, setEntrando] = useState(false);
  const [aba, setAba] = useState<Aba>('cv');

  const ferramenta = useRef<HTMLDivElement>(null);
  const painelSaida = useRef<HTMLDivElement>(null);
  const saidaEl = useRef<HTMLDivElement>(null);
  const abas = useRef<Partial<Record<Aba, HTMLButtonElement | null>>>({});
  const estadoAtual = useRef<Estado>('done');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function mudarEstado(e: Estado) {
    estadoAtual.current = e;
    setEstado(e);
  }

  function selecionar(a: Aba, focar: boolean) {
    setAba(a);
    if (focar) abas.current[a]?.focus();
  }

  function aoTeclar(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    let n: Aba | null = null;
    if (e.key === 'ArrowRight') n = ABAS[(i + 1) % ABAS.length];
    if (e.key === 'ArrowLeft') n = ABAS[(i - 1 + ABAS.length) % ABAS.length];
    if (e.key === 'Home') n = ABAS[0];
    if (e.key === 'End') n = ABAS[ABAS.length - 1];
    if (n) {
      e.preventDefault();
      selecionar(n, true);
    }
  }

  function reservar() {
    const painel = painelSaida.current;
    if (painel && !painel.style.minHeight && saidaEl.current && !saidaEl.current.hidden) {
      painel.style.minHeight = `${painel.offsetHeight}px`;
    }
  }

  function zerar() {
    while (timers.current.length) clearTimeout(timers.current.pop());
    reservar();
    setLog([{ texto: t.pronto, feito: false }]);
    setRodou(false);
    setSaida(false);
    setEntrando(false);
    mudarEstado('idle');
  }

  function rodar() {
    if (estadoAtual.current === 'running') return;
    if (estadoAtual.current === 'done') zerar();
    mudarEstado('running');
    const reduzido = semMovimento();
    const intervalo = reduzido ? 0 : 420;
    let i = 0;
    function proximo() {
      if (i === 0) setLog([]);
      else setLog((l) => l.map((linha, k) => (k === l.length - 1 ? { ...linha, feito: true } : linha)));
      if (i === 1) setRodou(true);
      if (i < t.log.length) {
        const texto = t.log[i];
        setLog((l) => [...l, { texto, feito: false }]);
        i++;
        if (intervalo) timers.current.push(setTimeout(proximo, intervalo));
        else proximo();
        return;
      }
      setRodou(true);
      setSaida(true);
      if (!reduzido) setEntrando(true);
      selecionar('cv', false);
      if (painelSaida.current) painelSaida.current.style.minHeight = '';
      mudarEstado('done');
    }
    if (intervalo) timers.current.push(setTimeout(proximo, 350));
    else proximo();
  }

  useEffect(() => {
    function aoRedimensionar() {
      if (estadoAtual.current === 'done' && painelSaida.current) painelSaida.current.style.minHeight = '';
    }
    window.addEventListener('resize', aoRedimensionar);
    let io: IntersectionObserver | null = null;
    if (!semMovimento() && 'IntersectionObserver' in window && ferramenta.current) {
      zerar();
      io = new IntersectionObserver(
        (entradas) => {
          for (const e of entradas) {
            if (e.isIntersecting) {
              io?.disconnect();
              if (estadoAtual.current === 'idle') rodar();
            }
          }
        },
        { threshold: 0.35 },
      );
      io.observe(ferramenta.current);
    }
    const lista = timers.current;
    return () => {
      window.removeEventListener('resize', aoRedimensionar);
      io?.disconnect();
      while (lista.length) clearTimeout(lista.pop());
    };
    // Once, on load.
  }, []);

  const rotulo = estado === 'idle' ? t.gerar : estado === 'running' ? t.gerando : t.limpar;
  const til = (
    <span className="c-estimado uv-est" title={t.cv.estimadoTitle}>
      ~30
    </span>
  );

  return (
    <div className="uv-tool" id="uv-tool" ref={ferramenta}>
      <div className="uv-bar">
        <div className="uv-dots" aria-hidden="true">
          <i></i>
          <i></i>
          <i></i>
        </div>
        <div className="uv-path">
          clio / {t.pasta} / <b>senior-backend-payments</b>
        </div>
        <span className="uv-tag">{t.tag}</span>
      </div>

      <div className="uv-grid">
        <div className={rodou ? 'uv-pane uv-ran' : 'uv-pane'} id="uv-job-pane">
          <div className="uv-pane-head">
            <h3>{t.anuncio}</h3>
            <span>{t.requisitos}</span>
          </div>
          <div className="uv-job" lang="en">
            <h4>Senior Backend Engineer, Payments</h4>
            <p className="uv-co">
              <span lang={pt}>{t.empresa}</span> · Remote, LATAM · Full-time
            </p>
            <p>We&apos;re hiring a backend engineer to own parts of our billing platform.</p>
            <ul>
              <li>
                Build and run <K s="ok">payment APIs</K> in <K s="ok">Node.js</K> and <K s="ok">TypeScript</K>
              </li>
              <li>
                Design for <K s="ok">idempotency</K> and safe <K s="ok">retries</K>
              </li>
              <li>
                Work with <K s="ok">PostgreSQL</K> at scale
              </li>
              <li>
                Ship event-driven services on <K s="miss">Kafka</K>
              </li>
              <li>
                Deploy on <K s="ok">AWS</K>, with <K s="miss">Kubernetes</K>
              </li>
              <li>
                Join the <K s="ok">on-call</K> rotation
              </li>
              <li>
                Work closely with <K s="ok">support</K> and <K s="ok">finance</K> teams
              </li>
            </ul>
            <p>
              Nice to have: <K s="miss">Go</K>.
            </p>
          </div>
          <div className="uv-legend" role="list" aria-label={t.legendaAria}>
            <span role="listitem">
              <i style={{ background: 'var(--uv-ok)' }}></i>
              {t.legenda[0]}
            </span>
            <span role="listitem">
              <i style={{ background: 'var(--uv-miss)' }}></i>
              {t.legenda[1]}
            </span>
          </div>
          <div className="uv-run-row">
            <button
              className="uv-run"
              id="uv-run"
              type="button"
              aria-disabled={estado === 'running' ? true : undefined}
              onClick={() => {
                if (estadoAtual.current !== 'running') rodar();
              }}
            >
              <svg viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3 1.8v10.4L12 7z" fill="currentColor" />
              </svg>
              <span id="uv-run-label">{rotulo}</span>
            </button>
            <span className="uv-run-note">{t.nota}</span>
          </div>
        </div>

        <div className="uv-pane" id="uv-out-pane" ref={painelSaida}>
          <ol className="uv-log" id="uv-log" aria-live="polite">
            {log.map((linha, i) => (
              <li key={`${i}-${linha.texto}`} className={linha.feito ? 'uv-done' : undefined}>
                {linha.texto}
              </li>
            ))}
          </ol>

          <div className="uv-idle" id="uv-idle" hidden={saida}>
            <svg viewBox="0 0 340 120" role="img" aria-label={t.esbocoAria}>
              <rect x="1" y="1" width="338" height="118" rx="6" fill="none" stroke="#323a44" strokeDasharray="4 4" />
              <rect x="18" y="18" width="120" height="10" rx="2" fill="#262c34" />
              <rect x="18" y="40" width="300" height="6" rx="2" fill="#1f242b" />
              <rect x="18" y="56" width="270" height="6" rx="2" fill="#1f242b" />
              <rect x="18" y="72" width="290" height="6" rx="2" fill="#1f242b" />
              <rect x="18" y="92" width="200" height="6" rx="2" fill="#1f242b" />
            </svg>
            <p>{t.vazio}</p>
          </div>

          <div className={entrando ? 'uv-out uv-in' : 'uv-out'} id="uv-out" hidden={!saida} ref={saidaEl}>
            <div className="uv-tabs" role="tablist" aria-label={t.abasAria}>
              {ABAS.map((a, i) => (
                <button
                  key={a}
                  className="uv-tab"
                  role="tab"
                  id={`uv-t-${a}`}
                  aria-controls={`uv-p-${a}`}
                  aria-selected={aba === a}
                  tabIndex={aba === a ? 0 : -1}
                  type="button"
                  ref={(el) => {
                    abas.current[a] = el;
                  }}
                  onClick={() => selecionar(a, false)}
                  onKeyDown={(e) => aoTeclar(e, i)}
                >
                  {a === 'cv' && t.abas.cv}
                  {a === 'ats' && (
                    <>
                      {t.abas.ats} <span className="uv-n">{t.abas.emBreve}</span>
                    </>
                  )}
                  {a === 'gap' && (
                    <>
                      {t.abas.gap} <span className="uv-n uv-miss">3</span>
                    </>
                  )}
                </button>
              ))}
            </div>

            <div className="uv-tabpanel" role="tabpanel" id="uv-p-cv" aria-labelledby="uv-t-cv" tabIndex={0} hidden={aba !== 'cv'}>
              <div className="uv-cv" lang="en">
                <div className="uv-cv-name">
                  <strong>Rodrigo S.</strong>
                  <span lang={pt}>{t.cv.persona}</span>
                </div>
                <p className="uv-cv-sum">
                  Backend engineer building <span className="uv-kw">payment APIs</span> and internal tools in{' '}
                  <span className="uv-kw">Node.js</span>, <span className="uv-kw">TypeScript</span> and{' '}
                  <span className="uv-kw">PostgreSQL</span> on <span className="uv-kw">AWS</span>, working side by side with{' '}
                  <span className="uv-kw">support</span> and <span className="uv-kw">finance</span>.
                </p>
                <h4 lang={pt}>{t.cv.experiencia}</h4>
                <ul>
                  <li>
                    Ended {til} support tickets a month about duplicate charges, with <span className="c-afirmado">none</span> in the
                    following <span className="c-afirmado">3</span> months, by making the charges API <span className="uv-kw">idempotent</span>, so <span className="uv-kw">retries</span> are safe.
                  </li>
                  <li>
                    Cut support tickets about stuck orders from {til} a week to <span className="c-afirmado">1–2</span> by building the
                    order-status panel the support team checks first.
                  </li>
                  <li>
                    Cut freight reporting from{' '}
                    <span className="c-estimado uv-est" title={t.cv.estimadoTitle}>
                      ~2
                    </span>{' '}
                    days a month of manual spreadsheet work to <span className="c-afirmado">one</span> click by automating report generation for the{' '}
                    <span className="uv-kw">finance</span> team.
                  </li>
                  <li>
                    Shared the weekly <span className="uv-kw">on-call</span> rotation for the charges API.
                  </li>
                </ul>
                <div className="uv-cv-foot" lang={pt}>
                  <span>{t.cv.versao}</span>
                  <span>
                    <span className="c-estimado uv-est" title={t.cv.estimadoTitle}>
                      ~
                    </span>{' '}
                    {t.cv.legendaTil}
                  </span>
                </div>
              </div>
            </div>

            <div className="uv-tabpanel" role="tabpanel" id="uv-p-ats" aria-labelledby="uv-t-ats" tabIndex={0} hidden={aba !== 'ats'}>
              <p className="uv-callout uv-aviso">{t.ats.aviso}</p>
              <table className="uv-ats">
                <caption className="sr-only">{t.ats.caption}</caption>
                <thead>
                  <tr>
                    {t.ats.colunas.map((c) => (
                      <th key={c} scope="col">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {t.ats.linhas.map((l) => (
                    <tr key={l.termo}>
                      <td lang="en">{l.termo}</td>
                      <td>
                        <span className={`uv-st uv-st-${l.tipo}`}>{l.leitura}</span>
                      </td>
                      <td className="uv-why">{l.porque}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="uv-callout">{t.ats.callout}</p>
            </div>

            <div className="uv-tabpanel" role="tabpanel" id="uv-p-gap" aria-labelledby="uv-t-gap" tabIndex={0} hidden={aba !== 'gap'}>
              <p className="uv-gaps-note">{t.lacunas.nota}</p>
              <div className="uv-gaps">
                {t.lacunas.itens.map((g) => (
                  <div key={g.termo} className="uv-gap">
                    <div className="uv-gap-h">
                      <b lang="en">{g.termo}</b>
                      <span className="uv-st uv-st-miss">{t.lacunas.naoCoberto}</span>
                    </div>
                    <p>{g.p}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
