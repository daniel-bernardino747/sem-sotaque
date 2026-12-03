// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/*
 * PROTÓTIPO — jogar fora. Spike da linha de uma história no mapa da
 * experiência (`/casa/curriculo/<experiência>`): hoje a mesma coisa aparece
 * três vezes (o nome, o bullet e o rótulo do ponto). Quatro variantes, com
 * `?variante=` e a barra de baixo; `hoje` é a tela atual.
 */

import type { Experiencia, Historia, Ponto } from '@/curriculo/zoom';

import { Bullets, MARCA, Placa, Trilho } from './zoom';
import type { TEXTOS_DO_ZOOM } from '../_textos/zoom';

import './prototipo-linha.css';

type Textos = (typeof TEXTOS_DO_ZOOM)['pt'];

export const VARIANTES_DA_LINHA = [
  { chave: 'hoje', nome: 'Hoje (3 vezes)' },
  { chave: 'a', nome: 'O bullet é o título' },
  { chave: 'b', nome: 'Índice compacto' },
  { chave: 'c', nome: 'Prévia do currículo' },
  { chave: 'd', nome: 'O resultado é o título' },
] as const;

export type Variante = (typeof VARIANTES_DA_LINHA)[number]['chave'];

export const varianteDe = (v: string | string[] | undefined): Variante =>
  VARIANTES_DA_LINHA.find((x) => x.chave === v)?.chave ?? 'hoje';

const comNumero = (p: Ponto) => p.origem !== 'qualitativo';

interface Props {
  experiencia: Experiencia;
  href: (h: Historia) => string;
  t: Textos;
}

// ---- A: the bullet is the title -------------------------------------------------
// No name: the line is named by its bullet. Points without a number are already
// in the bullet, so the line carries only the numbers; with none, no line.

export function VarianteA({ experiencia, href, t }: Props) {
  return (
    <ol className="clio-linhas">
      {experiencia.historias.map((h) => {
        const numeros = h.pontos.filter(comNumero);
        const semNumero = h.pontos.length - numeros.length;
        return (
          <li key={h.id} className={`clio-linha clio-cor-${h.cor}`}>
            <h2 className="pl-a-titulo">
              <a href={href(h)}>
                <Placa historia={h} />
                {h.bullets[0] ? (
                  <span lang="en">{h.bullets[0]}</span>
                ) : (
                  <span>
                    <span className="pl-sem-bullet">{t.semBullet}</span> <span className="c-suave" lang="pt-BR">· {h.nome}</span>
                  </span>
                )}
              </a>
            </h2>
            {h.bullets.slice(1).map((b) => (
              <p key={b} className="clio-bullet pl-recuo" lang="en">
                {b}
              </p>
            ))}
            {numeros.length > 0 && (
              <div className="pl-recuo">
                <Trilho pontos={numeros} t={t} />
              </div>
            )}
            {(semNumero > 0 || h.pontos.length === 0) && (
              <p className="c-suave c-pequeno pl-recuo">
                {h.pontos.length === 0 ? t.semResultado : `+ ${semNumero} ${semNumero === 1 ? 'resultado sem número' : 'resultados sem número'}`}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// ---- B: a compact index ---------------------------------------------------------
// One row per story: the number, a one-line name and how many results. The
// bullet and the results live one level down, in the story.

export function VarianteB({ experiencia, href, t }: Props) {
  return (
    <ol className="pl-indice">
      {experiencia.historias.map((h) => (
        <li key={h.id} className={`clio-cor-${h.cor}`}>
          <a href={href(h)}>
            <Placa historia={h} />
            <span className="pl-indice-nome" lang={h.bullets[0] ? 'en' : 'pt-BR'}>
              {h.bullets[0] ?? h.nome}
            </span>
            <span className="pl-indice-bolas" aria-hidden="true">
              {h.pontos.slice(0, 6).map((p) => (
                <i key={p.id} className={p.origem === 'qualitativo' ? 'clio-bola clio-sem-numero' : 'clio-bola'} />
              ))}
              {h.pontos.length > 6 && <small>+{h.pontos.length - 6}</small>}
            </span>
            <small className="pl-indice-meta">
              {h.bullets.length === 0 ? t.semBullet : h.pontos.length === 0 ? t.semResultado : `${h.pontos.length} ${h.pontos.length === 1 ? 'resultado' : 'resultados'}`}
            </small>
          </a>
        </li>
      ))}
    </ol>
  );
}

// ---- C: a preview of the résumé -------------------------------------------------
// The experience as it reads in the résumé: the bullets, with each saved number
// marked where it appears. A number the bullet does not say comes after it.

const NUMERO = /~?\s?(?:R\$\s?|US\$\s?|\$)?\d[\d.,]*(?:\s?(?:–|-|a|to)\s?\d[\d.,]*)?\s?(?:%|ms|s|min|h|k|mil|x|leads)?/g;

function numerosDe(pontos: Ponto[]): { texto: string; origem: Ponto['origem'] }[] {
  return pontos
    .filter(comNumero)
    .flatMap((p) => (p.texto.match(NUMERO) ?? []).map((n) => ({ texto: n.replace(/^~\s?/, '').trim(), origem: p.origem })))
    .filter((n) => n.texto.length > 0);
}

function Marcado({ bullet, pontos }: { bullet: string; pontos: Ponto[] }) {
  const numeros = numerosDe(pontos).sort((x, y) => y.texto.length - x.texto.length);
  if (numeros.length === 0) return <>{bullet}</>;
  const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const partes = bullet.split(new RegExp(`(${numeros.map((n) => escapar(n.texto)).join('|')})`, 'g'));
  return (
    <>
      {partes.map((parte, i) => {
        const n = numeros.find((x) => x.texto === parte);
        return n ? (
          <span key={i} className={MARCA[n.origem]}>
            {parte}
          </span>
        ) : (
          parte
        );
      })}
    </>
  );
}

export function VarianteC({ experiencia, href, t }: Props) {
  return (
    <ol className="pl-previa">
      {experiencia.historias.map((h) => {
        const fora = h.pontos.filter((p) => comNumero(p) && !h.bullets.some((b) => numerosDe([p]).some((n) => b.includes(n.texto))));
        return (
          <li key={h.id} className={`clio-cor-${h.cor}`}>
            <a href={href(h)} className="pl-previa-placa" aria-label={`${h.numero}. ${h.nome}`}>
              <Placa historia={h} />
            </a>
            <div>
              {h.bullets.length > 0 ? (
                h.bullets.map((b) => (
                  <p key={b} className="pl-previa-bullet" lang="en">
                    <Marcado bullet={b} pontos={h.pontos} />
                  </p>
                ))
              ) : (
                <p className="pl-previa-vazio">
                  <b>{t.semBullet}</b> <span lang="pt-BR">— {h.nome}</span>
                </p>
              )}
              {fora.length > 0 && (
                <p className="pl-previa-fora c-pequeno">
                  <span className="c-suave">Fora do bullet:</span>{' '}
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
      })}
    </ol>
  );
}

// ---- D: the result is the title -------------------------------------------------
// What the story proves, big: its first number. The bullet under it, whole.
// The rest of the results are only a count; they are in the story.

export function VarianteD({ experiencia, href, t }: Props) {
  return (
    <ol className="pl-placar">
      {experiencia.historias.map((h) => {
        const [destaque, ...resto] = [...h.pontos.filter(comNumero), ...h.pontos.filter((p) => !comNumero(p))];
        const numerico = destaque && comNumero(destaque);
        return (
          <li key={h.id} className={`clio-cor-${h.cor}`}>
            <a href={href(h)}>
              <span className="pl-placar-topo">
                <Placa historia={h} />
                {numerico ? (
                  <span className={`pl-placar-numero ${MARCA[destaque.origem] ?? ''}`} lang="pt-BR">
                    {destaque.texto}
                  </span>
                ) : (
                  <span className="pl-placar-sem c-suave">{h.pontos.length ? 'Resultado sem número' : t.semResultado}</span>
                )}
              </span>
              {h.bullets[0] ? (
                <span className="pl-placar-bullet" lang="en">
                  {h.bullets[0]}
                </span>
              ) : (
                <span className="pl-placar-bullet">
                  <b>{t.semBullet}</b> <span lang="pt-BR">— {h.nome}</span>
                </span>
              )}
              {resto.length > 0 && (
                <small className="c-suave">
                  + {resto.length} {resto.length === 1 ? 'resultado' : 'resultados'}
                </small>
              )}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

// ---- today, for comparison ------------------------------------------------------

export function VarianteHoje({ experiencia, href, t }: Props) {
  return (
    <ol className="clio-linhas">
      {experiencia.historias.map((h) => (
        <li key={h.id} className={`clio-linha clio-cor-${h.cor}`}>
          <h2>
            <a href={href(h)}>
              <Placa historia={h} /> <span lang="pt-BR">{h.nome}</span>
            </a>
          </h2>
          <Bullets historia={h} t={t} />
          {h.pontos.length > 0 ? <Trilho pontos={h.pontos} t={t} /> : <p className="c-suave c-pequeno">{t.semResultado}</p>}
        </li>
      ))}
    </ol>
  );
}

export function LinhasDoPrototipo({ variante, ...props }: Props & { variante: Variante }) {
  const V = { hoje: VarianteHoje, a: VarianteA, b: VarianteB, c: VarianteC, d: VarianteD }[variante];
  return <V {...props} />;
}
