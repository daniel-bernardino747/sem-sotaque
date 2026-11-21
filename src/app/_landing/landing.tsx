// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { CSSProperties } from 'react';

import { CODIGO_FONTE } from '../_documento';
import { AntesDepois } from './antes-depois';
import { CaixaDeEntrada } from './caixa-de-entrada';
import { NaoLidas, ProvedorDaContagem } from './contagem';
import { Conversa } from './conversa';
import { Fio } from './fio';
import { FONTES } from './fontes';
import type { Lingua } from './lingua';
import { NAO_LIDAS } from './linhas';
import { Pastas } from './pastas';
import { PorVaga } from './por-vaga';
import { Respostas } from './respostas';
import { TEXTOS } from './textos';
import { TrocaDeLingua } from './troca-de-lingua';
import './landing.css';

/** Where every "Entrar" goes, and the price's "Assinar": sign in, then the paywall in the home (step 21). */
const ENTRAR = '/entrar';

const ROSTO = '/clio/clio-rosto.webp';

const CHECK = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d="m4 10.5 4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const RELOGIO = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    <circle cx="10" cy="10" r="7" />
    <path d="M10 6v4l2.5 2" strokeLinecap="round" />
  </svg>
);

/** The hand-drawn numerals of "Como funciona": a ring and the strokes of I, II, III, each drawn in its own time. */
const NUMERAIS: { d: string; s?: CSSProperties }[][] = [
  [
    { d: 'M12.5 8.2C17.4 4.6 26.6 4.9 31.4 10.3C36.6 16.1 35.3 26.6 29 31.6C22.6 36.7 12.6 35.5 7.9 29.4C3.6 23.8 4.6 14.6 10.2 9.6C11.6 8.4 13.4 7.4 15.4 6.8', s: { '--t': '.55s' } as CSSProperties },
    { d: 'M20.2 12.8C20 17.7 20.1 22.6 19.8 27.5', s: { '--d': '.35s' } as CSSProperties },
    { d: 'M16.8 12.9C19 12.6 21.2 12.4 23.5 12.2', s: { '--d': '.55s', '--t': '.18s' } as CSSProperties },
    { d: 'M16.5 27.9C18.8 27.7 21.1 27.5 23.6 27.4', s: { '--d': '.68s', '--t': '.18s' } as CSSProperties },
  ],
  [
    { d: 'M27.6 7.9C22.4 4.7 13.6 5.4 9 10.9C4.2 16.6 5.3 26.4 11.3 31.4C17.4 36.4 27.4 35.4 32.3 29.2C36.6 23.8 35.8 14.9 30.4 10C29 8.7 27.2 7.7 25.1 7', s: { '--t': '.55s' } as CSSProperties },
    { d: 'M16.9 12.9C16.7 17.8 16.9 22.7 16.6 27.6', s: { '--d': '.35s' } as CSSProperties },
    { d: 'M23.3 12.7C23.1 17.6 23.4 22.5 23.1 27.5', s: { '--d': '.5s' } as CSSProperties },
    { d: 'M13.6 13C17.8 12.5 22.2 12.3 26.5 12.1', s: { '--d': '.68s', '--t': '.2s' } as CSSProperties },
    { d: 'M13.4 27.9C17.7 27.7 22 27.5 26.6 27.3', s: { '--d': '.82s', '--t': '.2s' } as CSSProperties },
  ],
  [
    { d: 'M10.4 10.2C14.6 5.3 24.2 4.2 30 8.9C35.6 13.4 36.4 23.1 31.8 29.1C27 35.3 16.9 36.4 10.9 31.6C5.2 27 4.4 18.3 8.6 12.4C9.6 11 11 9.7 12.6 8.7', s: { '--t': '.55s' } as CSSProperties },
    { d: 'M14.3 13C14.1 17.9 14.3 22.8 14 27.6', s: { '--d': '.35s', '--t': '.22s' } as CSSProperties },
    { d: 'M20.1 12.8C19.9 17.7 20.2 22.6 19.9 27.5', s: { '--d': '.47s', '--t': '.22s' } as CSSProperties },
    { d: 'M25.9 12.7C25.7 17.6 26 22.5 25.7 27.4', s: { '--d': '.59s', '--t': '.22s' } as CSSProperties },
    { d: 'M11.4 13.1C17.2 12.6 23 12.3 28.7 12.1', s: { '--d': '.74s', '--t': '.2s' } as CSSProperties },
    { d: 'M11.2 27.9C17 27.7 22.8 27.4 28.8 27.2', s: { '--d': '.88s', '--t': '.2s' } as CSSProperties },
  ],
];

function Numeral({ i }: { i: number }) {
  return (
    <span className="num" aria-hidden="true">
      <svg viewBox="0 0 40 40">
        {NUMERAIS[i].map((p, j) => (
          <path key={j} className={j === 0 ? 'ring' : undefined} pathLength={1} style={p.s} d={p.d} />
        ))}
      </svg>
    </span>
  );
}

/**
 * The landing (step 29): the approved prototype `14-clio-avatar.html` (and its
 * English twin), as server markup with the moving parts as client components.
 * Every company, the job and Rodrigo are invented, and each block that shows
 * them says so. The price is said once, in "Quanto custa", after the pain, the
 * before × after and the chat; the "Assinar" up top take you there first.
 */
export function Landing({ lingua }: { lingua: Lingua }) {
  const t = TEXTOS[lingua];
  return (
    <div className={`landing ${FONTES}`} lang={t.htmlLang}>
      <ProvedorDaContagem inicial={NAO_LIDAS}>
        <a className="skip" href="#conteudo">
          {t.pular}
        </a>

        <header className="topbar">
          <div className="topbar-in">
            <a className="brand" href="#entrada" aria-label={t.marcaAria}>
              <img className="clio-av" src={ROSTO} width="160" height="160" alt="" />
              Clio
            </a>
            <div className="search" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="8.5" cy="8.5" r="6" />
                <path d="m13 13 5 5" strokeLinecap="round" />
              </svg>
              <q>other candidates</q>
              <span className="count">
                <NaoLidas /> {t.resultados}
              </span>
            </div>
            <div className="top-actions">
              <TrocaDeLingua lingua={lingua} aria={t.linguaAria} />
              <a className="enter" href={ENTRAR}>
                {t.entrar}
              </a>
              <a className="btn btn-primary btn-small" href="#preco">
                {t.assinar}
              </a>
            </div>
          </div>
        </header>

        <div className="app">
          <div className="hr-topo">
            <h1 id="h-hero" className="hr-titulo">
              {t.hero.titulo}
            </h1>
            <div className="hr-musa" id="hr-musa">
              <img src="/clio/avatar-clio.webp" width="399" height="440" alt={t.hero.musaAlt} />
            </div>
          </div>
          <Pastas t={t.pastas} assinar={t.assinar} />

          <main id="conteudo">
            {/* 1. A caixa de entrada */}
            <section className="hero hr" id="entrada" aria-labelledby="h-hero">
              <div className="hr-grid">
                <div className="hr-texto">
                  <p className="lede">{t.hero.lede}</p>
                  <div className="cta-row">
                    <a className="btn btn-primary" href="#preco">
                      {t.assinar}
                    </a>
                    <a className="btn btn-ghost" href="#virada">
                      {t.hero.ctaVirada}
                    </a>
                  </div>
                </div>
                <CaixaDeEntrada t={t.caixa} />
              </div>
            </section>

            {/* 2. Os rascunhos */}
            <section className="pane pane-pad" id="rascunhos" aria-labelledby="h-rascunhos">
              <h2 id="h-rascunhos">{t.rascunhos.titulo}</h2>
              <ul className="drafts">
                {t.rascunhos.itens.map((item) => (
                  <li key={item}>
                    <span className="dlabel">{t.rascunhos.rotulo}</span>
                    <span className="dtext">{item}</span>
                    <span className="to">{t.rascunhos.para}</span>
                  </li>
                ))}
              </ul>
              <p className="lede">{t.rascunhos.lede}</p>
            </section>

            {/* 3. A virada */}
            <section className="pane pane-pad" id="virada" aria-labelledby="h-virada">
              <div className="sender">
                <img className="clio-av" src={ROSTO} width="160" height="160" alt="" />
                <div>
                  <b>Clio</b>
                  <span>{t.virada.assunto}</span>
                </div>
              </div>
              <h2 className="big-line" id="h-virada">
                {t.virada.titulo}
              </h2>
              <div className="mailbody">{t.virada.corpo}</div>
              <AntesDepois t={t.antesDepois} />
            </section>

            {/* 4. Como funciona */}
            <section className="pane pane-pad" id="como" aria-labelledby="h-como">
              <h2 id="h-como">{t.como.titulo}</h2>
              <Fio>
                <ol className="thread-list">
                  <li className="step">
                    <Numeral i={0} />
                    <div>
                      <h3>{t.como.passos[0].h}</h3>
                      <p>{t.como.passos[0].p}</p>
                      <span className="attach">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="#fff" stroke="#545c67" strokeWidth="1.5" strokeLinejoin="round" />
                          <path d="M14 2.5V7h4.5" fill="none" stroke="#545c67" strokeWidth="1.5" />
                          <rect x="3.5" y="12" width="11" height="6" rx="1.2" fill="#a3302a" />
                          <text x="9" y="16.6" textAnchor="middle" fontSize="4.6" fontFamily="Arial,sans-serif" fontWeight="700" fill="#fff">
                            PDF
                          </text>
                        </svg>
                        {t.como.anexo.nome} <small>{t.como.anexo.rotulo}</small>
                      </span>
                    </div>
                  </li>
                  <li className="step">
                    <Numeral i={1} />
                    <div>
                      <h3>{t.como.passos[1].h}</h3>
                      <p>{t.como.passos[1].p}</p>
                      <Conversa t={t.como.conversa} />
                    </div>
                  </li>
                  <li className="step">
                    <Numeral i={2} />
                    <div>
                      <h3>{t.como.passos[2].h}</h3>
                      <p>{t.como.passos[2].p}</p>
                    </div>
                  </li>
                </ol>
              </Fio>
            </section>

            {/* 5. Por vaga */}
            <section className="pane pane-pad" id="vaga" aria-labelledby="h-vaga">
              <h2 id="h-vaga">{t.vaga.titulo}</h2>
              <PorVaga t={t.vaga} lingua={lingua} />
              <p className="uv-foot">{t.vaga.rodape}</p>
            </section>

            {/* 6. Número */}
            <section className="pane pane-pad" aria-labelledby="h-numero">
              <div className="numbers">
                <svg className="tilde-art" viewBox="0 0 200 120" role="img" aria-label={t.numero.aria}>
                  {/* The fonts come from next/font under generated names: the SVG reaches them through the page's variables. */}
                  <text x="4" y="86" style={{ fontFamily: 'var(--font-display)' }} fontWeight="800" fontSize="84" fill="#13161b" letterSpacing="-4">
                    ~30
                  </text>
                  <path d="M18 96c10 8 30 10 48 4" fill="none" stroke="#0a6a5a" strokeWidth="2.5" strokeLinecap="round" />
                  <text x="10" y="116" style={{ fontFamily: 'var(--font-mono)' }} fontSize="11.5" fill="#0a6a5a">
                    {t.numero.citacao}
                  </text>
                </svg>
                <div>
                  <h2 id="h-numero">{t.numero.titulo}</h2>
                  <p style={{ marginTop: 14 }}>{t.numero.texto}</p>
                </div>
              </div>
            </section>

            {/* 7. A resposta diferente */}
            <section className="pane pane-pad reply-pane okm-pane" id="resposta" aria-labelledby="h-resposta">
              <Respostas t={t.resposta} />
              <p className="honest">{t.resposta.honesto}</p>
            </section>

            {/* 8. Em breve */}
            <section className="pane pane-pad" id="em-breve" aria-labelledby="h-breve">
              <h2 id="h-breve">{t.emBreve.titulo}</h2>
              <ul className="scheduled">
                {t.emBreve.itens.map((item) => (
                  <li key={item.b}>
                    {RELOGIO}
                    <div>
                      <b>{item.b}</b>
                      <span className="d">{item.d}</span>
                    </div>
                    <span className="soon-tag">{t.emBreve.tag}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* 9. Preço: the one place the price is said */}
            <section className="pane" id="preco" aria-labelledby="h-preco">
              <div className="price">
                <div className="price-main">
                  <h2 id="h-preco">{t.preco.titulo}</h2>
                  <p className="amount">
                    R$ 99<small> {t.preco.porTrimestre}</small>
                  </p>
                  <p className="per">{t.preco.per}</p>
                  <a className="btn btn-primary" href={ENTRAR}>
                    {t.assinar}
                  </a>
                  <p className="signin">
                    {t.preco.jaTem} <a href={ENTRAR}>{t.entrar}</a>
                  </p>
                </div>
                <div className="terms">
                  <ul>
                    {t.preco.termos.map((termo) => (
                      <li key={termo}>
                        {CHECK}
                        <span>{termo}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="oss">
                    {t.preco.oss} <a href={CODIGO_FONTE}>{CODIGO_FONTE.replace(/^https:\/\//, '')}</a>.
                  </p>
                </div>
              </div>
            </section>
          </main>
        </div>

        <footer>
          <div className="foot-in">
            <nav aria-label={t.rodape.aria}>
              <ul>
                <li>
                  <a href="/termos">{t.rodape.termos}</a>
                </li>
                <li>
                  <a href="/privacidade">{t.rodape.privacidade}</a>
                </li>
                <li>
                  <a href={CODIGO_FONTE}>{t.rodape.codigo}</a>
                </li>
              </ul>
            </nav>
            <span className="made">{t.rodape.feito}</span>
          </div>
        </footer>
      </ProvedorDaContagem>
    </div>
  );
}
