// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { foraDoBullet, HOJE, marcarBullet, type Experiencia, type Historia, type Ponto, type Trecho, type Zoom } from '@/curriculo/zoom';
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
  const marcados = historias.flatMap((h) => [...h.bullets.flatMap((b) => marcarBullet(b, h.pontos)), ...foraDoBullet(h.bullets, h.pontos)]);
  const origens = (['afirmado', 'estimado'] as const).filter((o) => marcados.some((m) => m.origem === o));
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
          <ol className="clio-previas">
            {historias.map((h) => (
              <HistoriaNoCurriculo key={h.id} historia={h} href={`${daExperiencia(experiencia)}/${h.id}`} t={t} />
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
            <span key={o} className={MARCA[o]}>
              {t.origem[o]}
            </span>
          ))}
        </p>
      )}
    </>
  );
}

/**
 * A story as it reads in the résumé (V27): its number, its bullets with the
 * saved numbers marked where they are said, and the ones no bullet says.
 */
function HistoriaNoCurriculo({ historia: h, href, t }: { historia: Historia; href: string; t: Textos }) {
  const fora = foraDoBullet(h.bullets, h.pontos);
  return (
    <li className={`clio-previa clio-cor-${h.cor}`}>
      <h2>
        {/* The link covers the whole story (zoom.css), and is named by its number and its name. */}
        <a href={href}>
          <span aria-hidden="true">
            <Placa historia={h} />
          </span>
          <span className="c-oculto">
            {t.historia(h.numero)}
            <span lang="pt-BR">{h.nome}</span>
          </span>
        </a>
      </h2>
      <div className="clio-previa-texto">
        {h.bullets.length > 0 ? (
          h.bullets.map((b) => (
            <p key={b} className="clio-previa-bullet" lang="en">
              <Marcado trechos={marcarBullet(b, h.pontos)} />
            </p>
          ))
        ) : (
          <p className="clio-previa-vazio">
            <b>{t.semBullet}</b> — <span lang="pt-BR">{h.nome}</span>
          </p>
        )}
        {fora.length > 0 && (
          <p className="clio-fora c-pequeno">
            <span className="c-suave">{t.foraDoBullet}</span>{' '}
            {fora.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ' · '}
                <span className={MARCA[p.origem]} lang="pt-BR">
                  {p.texto}
                </span>
              </span>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}

/** A bullet's pieces, each number in the look of its origin (V13). */
function Marcado({ trechos }: { trechos: Trecho[] }) {
  return trechos.map((x, i) =>
    x.origem ? (
      <span key={i} className={MARCA[x.origem]}>
        {x.texto}
      </span>
    ) : (
      x.texto
    ),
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
