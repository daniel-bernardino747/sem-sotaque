// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { semMarcador } from '@/curriculo/nomes';
import type { LinhaOriginal } from '@/db';
import { ehStack } from '@/geracao/checagens';
import type { Selection } from '@/render';
import { gruposDe } from '@/render/resume';

/** Each new line beside what the person's résumé said before. Only in the panel: the app shows the material (V11). */
export function AntesDepois({ selection, linhas }: { selection: Selection; linhas: LinhaOriginal[] }) {
  const antes = (source: string) => [...new Set(linhas.filter((l) => l.accomplishmentId === source).map((l) => l.texto))];
  const grupos = selection.sections.flatMap((s) =>
    gruposDe(s)
      .map((g) => ({ g, bullets: g.entries.filter((e) => !ehStack(e)) }))
      .filter(({ bullets }) => bullets.length > 0)
      .map(({ g, bullets }) => ({ titulo: [g.heading?.role, g.heading?.organisation].filter(Boolean).join(' · ') || s.title, bullets })),
  );

  return (
    <ul className="antes-depois">
      {grupos.map((grupo, i) => (
        <li key={i}>
          <h3>{grupo.titulo}</h3>
          <ol>
            {grupo.bullets.map((b, j) => {
              const originais = antes(b.source);
              return (
                <li key={j} className="par">
                  <div className="antes">
                    <span className="rotulo">Antes</span>
                    {originais.length ? (
                      originais.map((t, k) => <p key={k}>{semMarcador(t)}</p>)
                    ) : (
                      <p className="novo">Novo: veio das suas respostas.</p>
                    )}
                  </div>
                  <div className="depois">
                    <span className="rotulo">Depois</span>
                    <p lang="en">
                      <Numeros texto={b.text} />
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </li>
      ))}
    </ul>
  );
}

/**
 * Each number in a new line in the colour of where it came from: "~" marks an estimate (the
 * writing rules put it there), so it gets the estimate's ink; the rest were stated.
 */
function Numeros({ texto }: { texto: string }) {
  // Not a digit inside a name ("K8s", "S3"); a sentence's final period stays outside; a range ("~2–3") is one number.
  const partes = texto.split(
    /((?<![\p{L}\d])~?\$?\d(?:[\d.,]*\d)?(?:[–-]\d(?:[\d.,]*\d)?)?(?:\s?(?:%|x\b|k\b|K\b|M\b|B\b)|\+)?(?![\p{L}\d]))/u,
  );
  return partes.map((parte, i) =>
    i % 2 === 1 ? (
      <span key={i} className={parte.startsWith('~') ? 'numero estimado' : 'numero'}>
        {parte}
      </span>
    ) : (
      parte
    ),
  );
}
