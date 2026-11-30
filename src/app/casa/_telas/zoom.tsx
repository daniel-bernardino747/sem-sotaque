// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { HOJE, quantosNaLinha, type Experiencia, type Historia, type Ponto, type Zoom } from '@/curriculo/zoom';
import { linguaAtual } from '@/lingua/servidor';

import { CAMINHO } from '../_menu';
import { TEXTOS_DO_ZOOM } from '../_textos/zoom';

import './zoom.css';

/*
 * The map of the Currículo area (V11, V26): the career, an experience and a
 * story. Each is a page with its own address and plain links, so the
 * browser's "back", reloading and a direct link work, and opening one writes
 * nothing.
 */

type Textos = (typeof TEXTOS_DO_ZOOM)['pt'];

const ID_CARREIRA = 'carreira';
const daExperiencia = (e: Experiencia) => `${CAMINHO.curriculo}/${e.id}`;

/** How many points fit in a line (V11). */
const CABEM = { celular: 4, computador: 8 };

/** Where a result came from, in the text's own look: one with no number never gets it (V13). */
const MARCA: Record<Ponto['origem'], string | undefined> = {
  afirmado: 'c-afirmado',
  estimado: 'c-estimado',
  qualitativo: undefined,
};

/** "2021–hoje · 2 bullets", as far as each part is known. */
function resumoDe(e: Experiencia, t: Textos): string {
  const { de, ate } = e.periodo;
  const ateLido = ate === HOJE ? t.hoje : ate;
  const periodo = de === ate ? de : [de, ateLido].filter(Boolean).join('–');
  const anos = e.conclusao ? (e.conclusao.previsto ? t.previsto(e.conclusao.ano) : String(e.conclusao.ano)) : periodo;
  const situacao = e.pulada ? t.pulada : t.bullets(e.bullets);
  return [anos, situacao].filter(Boolean).join(' · ');
}

/** The story's number, in its colour. */
function Placa({ historia }: { historia: Historia }) {
  return <span className={`clio-placa clio-cor-${historia.cor}`}>{historia.numero}</span>;
}

// ---- the career ------------------------------------------------------------------

export async function MapaDaCarreira({ zoom }: { zoom: Zoom }) {
  const t = TEXTOS_DO_ZOOM[await linguaAtual()];
  const { carreira, formacao, soltas } = zoom;
  const vazia = carreira.length === 0 && formacao.length === 0 && !soltas;
  return (
    <section id={ID_CARREIRA} className="c-cartao clio-mapa" aria-labelledby="carreira-titulo">
      <div>
        <h2 id="carreira-titulo">{t.suaCarreira}</h2>
        <p className="c-suave c-pequeno">{vazia ? t.semExperiencias : t.toque}</p>
      </div>
      {carreira.length > 0 && <Paradas experiencias={carreira} t={t} />}
      {formacao.length > 0 && (
        <>
          <h3>{t.formacao}</h3>
          <Paradas experiencias={formacao} t={t} solta />
        </>
      )}
      {soltas && <Paradas experiencias={[soltas]} t={t} solta />}
    </section>
  );
}

/** One stop per experience. `solta`: off the career's line. */
function Paradas({ experiencias, t, solta }: { experiencias: Experiencia[]; t: Textos; solta?: boolean }) {
  return (
    <ol className={solta ? 'clio-paradas clio-soltas' : 'clio-paradas'}>
      {experiencias.map((e) => (
        <li key={e.id} className={e.historias.length ? undefined : 'clio-vazia'}>
          <a href={daExperiencia(e)}>
            <i aria-hidden="true" />
            {e.nome ? <b lang="pt-BR">{e.nome}</b> : <b>{t.outras}</b>}{' '}
            {e.cargo && (
              <span className="c-pequeno" lang="pt-BR">
                {e.cargo}
              </span>
            )}{' '}
            <small>{resumoDe(e, t)}</small>
            <span className="clio-placas" aria-hidden="true">
              {[...e.historias]
                .sort((x, y) => x.numero - y.numero)
                .map((h) => (
                  <Placa key={h.id} historia={h} />
                ))}
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}

// ---- an experience ---------------------------------------------------------------

export async function MapaDaExperiencia({ experiencia }: { experiencia: Experiencia }) {
  const t = TEXTOS_DO_ZOOM[await linguaAtual()];
  const { historias } = experiencia;
  const origens = (['afirmado', 'estimado', 'qualitativo'] as const).filter((o) => historias.some((h) => h.pontos.some((p) => p.origem === o)));
  return (
    <>
      <section className="c-cartao clio-mapa">
        <Caminho t={t} />
        <div>
          {experiencia.nome ? <h1 lang="pt-BR">{experiencia.nome}</h1> : <h1>{t.outras}</h1>}
          {experiencia.cargo && <p lang="pt-BR">{experiencia.cargo}</p>}
          <p className="c-suave c-pequeno">{resumoDe(experiencia, t)}</p>
        </div>
        {historias.length > 0 ? (
          <ol className="clio-linhas">
            {historias.map((h) => (
              <li key={h.id} className={`clio-linha clio-cor-${h.cor}`}>
                <h2>
                  {/* The link covers the whole line (zoom.css), and is named only by the number and the name. */}
                  <a href={`${daExperiencia(experiencia)}/${h.id}`}>
                    <Placa historia={h} /> <span lang="pt-BR">{h.nome}</span>
                  </a>
                </h2>
                <Bullets historia={h} t={t} />
                {h.pontos.length > 0 ? <Trilho pontos={h.pontos} t={t} /> : <p className="c-suave c-pequeno">{t.semResultado}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <>
            <p>{experiencia.pulada ? t.vocePulou : t.semHistorias}</p>
            <IrParaAConversa t={t} />
          </>
        )}
      </section>
      {origens.length > 0 && (
        <p className="clio-legenda c-pequeno">
          {origens.map((o) => (
            <span key={o}>
              <i className={`clio-bola ${o === 'qualitativo' ? 'clio-sem-numero' : ''}`} aria-hidden="true" />
              <span className={MARCA[o]}>{t.origem[o]}</span>
            </span>
          ))}
        </p>
      )}
    </>
  );
}

/** A story's line and its points, in the order they were saved. */
function Trilho({ pontos, t }: { pontos: Ponto[]; t: Textos }) {
  const total = pontos.length;
  const celular = quantosNaLinha(total, CABEM.celular);
  const computador = quantosNaLinha(total, CABEM.computador);
  return (
    <ul className="clio-trilho">
      {pontos.slice(0, computador).map((p, i) => (
        <li key={p.id} className={i < celular ? 'clio-estacao' : 'clio-estacao clio-fora-cel'}>
          <i className={p.origem === 'qualitativo' ? 'clio-bola clio-sem-numero' : 'clio-bola'} aria-hidden="true" />
          <span className="clio-rotulo" lang="pt-BR" aria-hidden="true">
            <Rotulo ponto={p} />
          </span>
          <span className="clio-so-leitor">
            <span lang="pt-BR">{p.texto}</span>
            {`, ${t.origem[p.origem]}`}
          </span>
        </li>
      ))}
      {total > celular && <Mais n={total - celular} t={t} so="clio-fora-pc" />}
      {total > computador && <Mais n={total - computador} t={t} so="clio-fora-cel" />}
    </ul>
  );
}

/** A word that may be too wide for a point's place: not a number, which is never cut. */
const PODE_NAO_CABER = /^[^\s\d]{7,}$/;

/** A word too wide for its place ends in "…" (zoom.css), instead of breaking or touching the next point. */
function Rotulo({ ponto }: { ponto: Ponto }) {
  return (
    <span className={MARCA[ponto.origem]}>
      {ponto.rotulo.split(/(\s+)/).map((parte, i) => (PODE_NAO_CABER.test(parte) ? <span key={i} className="clio-longa">{parte}</span> : parte))}
    </span>
  );
}

/** The last place of a line, for the points that do not fit. `so`: out of the other width. */
function Mais({ n, t, so }: { n: number; t: Textos; so: 'clio-fora-cel' | 'clio-fora-pc' }) {
  return (
    <li className={`clio-estacao ${so}`}>
      <span className="clio-mais" aria-hidden="true">
        +{n}
      </span>{' '}
      <span className="clio-rotulo" aria-hidden="true">
        {t.mais}
      </span>
      <span className="clio-so-leitor">{t.maisLido(n)}</span>
    </li>
  );
}

// ---- a story ---------------------------------------------------------------------

export async function TelaDaHistoria({ experiencia, historia }: { experiencia: Experiencia; historia: Historia }) {
  const t = TEXTOS_DO_ZOOM[await linguaAtual()];
  return (
    <section className={`c-cartao clio-mapa clio-historia clio-cor-${historia.cor}`}>
      <Caminho t={t} experiencia={experiencia} />
      <h1>
        <Placa historia={historia} /> <span lang="pt-BR">{historia.nome}</span>
      </h1>
      <Bullets historia={historia} t={t} />

      <h2>{t.contou}</h2>
      <p className="clio-texto" lang="pt-BR">
        {historia.enunciado}
      </p>

      <h2>{t.resultados}</h2>
      {historia.pontos.length > 0 ? (
        <ul className="clio-resultados">
          {historia.pontos.map((p) => (
            <li key={p.id}>
              <i className={p.origem === 'qualitativo' ? 'clio-bola clio-sem-numero' : 'clio-bola'} aria-hidden="true" />
              <div>
                <span className={MARCA[p.origem]} lang="pt-BR">
                  {p.texto}
                </span>{' '}
                <small>{t.origem[p.origem]}</small>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t.semResultado}</p>
      )}

      <h2>{t.original}</h2>
      {historia.originais.length > 0 ? (
        historia.originais.map((texto) => (
          <p key={texto} className="clio-texto" lang="pt-BR">
            {texto}
          </p>
        ))
      ) : (
        <p>{t.semOriginal}</p>
      )}

      <IrParaAConversa t={t} />
    </section>
  );
}

// ---- shared ----------------------------------------------------------------------

function Bullets({ historia, t }: { historia: Historia; t: Textos }) {
  if (historia.bullets.length === 0) return <p className="clio-sem-bullet">{t.semBullet}</p>;
  return historia.bullets.map((bullet) => (
    <p key={bullet} className="clio-bullet" lang="en">
      {bullet}
    </p>
  ));
}

/** The way back, level by level. */
function Caminho({ t, experiencia }: { t: Textos; experiencia?: Experiencia }) {
  return (
    <nav className="clio-caminho" aria-label={t.onde}>
      <span aria-hidden="true">‹</span>
      <a href={`${CAMINHO.curriculo}#${ID_CARREIRA}`}>{t.carreira}</a>
      {experiencia && (
        <>
          <span aria-hidden="true">/</span>
          <a href={daExperiencia(experiencia)} lang={experiencia.nome ? 'pt-BR' : undefined}>
            {experiencia.nome ?? t.outras}
          </a>
        </>
      )}
    </nav>
  );
}

/** Where the person goes on. It opens the Conversa, not a point of the story (V6). */
function IrParaAConversa({ t }: { t: Textos }) {
  return (
    <div className="c-botoes c-empilha">
      <a className="c-botao" href={CAMINHO.conversa}>
        {t.conversa}
      </a>
    </div>
  );
}
