// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import './vagas.css';

/** The tab a key goes to, around the ends; null for a key that is not the tabs'. */
export function abaDaTecla(tecla: string, atual: number, total: number): number | null {
  switch (tecla) {
    case 'ArrowRight':
      return (atual + 1) % total;
    case 'ArrowLeft':
      return (atual - 1 + total) % total;
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return null;
  }
}

export interface Aba<Id extends string> {
  id: Id;
  titulo: string;
  painel: ReactNode;
}

/**
 * A Vaga's tabs (V10). Tab stops once, at the one that is open; the keys move
 * between them and open each. Every panel stays on the page, only hidden: what
 * was typed or marked in one is still there after looking at the other.
 */
export function AbasDaVaga<Id extends string>({ rotulo, abas, inicial }: { rotulo: string; abas: Aba<Id>[]; inicial: NoInfer<Id> }) {
  const [aberta, setAberta] = useState<Id>(inicial);
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);

  function aoTeclar(evento: KeyboardEvent, atual: number) {
    // With a modifier, the key is the browser's (Alt+← goes back a page).
    if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    const proxima = abaDaTecla(evento.key, atual, abas.length);
    if (proxima === null) return;
    evento.preventDefault();
    setAberta(abas[proxima].id);
    botoes.current[proxima]?.focus();
  }

  return (
    <>
      <div className="clio-vaga-abas" role="tablist" aria-label={rotulo}>
        {abas.map((aba, i) => (
          <button
            key={aba.id}
            ref={(botao) => {
              botoes.current[i] = botao;
            }}
            type="button"
            role="tab"
            id={`aba-${aba.id}`}
            className="clio-vaga-aba"
            aria-controls={`painel-${aba.id}`}
            aria-selected={aba.id === aberta}
            tabIndex={aba.id === aberta ? 0 : -1}
            onClick={() => setAberta(aba.id)}
            onKeyDown={(evento) => aoTeclar(evento, i)}
          >
            {aba.titulo}
          </button>
        ))}
      </div>
      {abas.map((aba) => (
        <div
          key={aba.id}
          role="tabpanel"
          id={`painel-${aba.id}`}
          className="clio-vaga-painel"
          aria-labelledby={`aba-${aba.id}`}
          tabIndex={0}
          hidden={aba.id !== aberta}
        >
          {aba.painel}
        </div>
      ))}
    </>
  );
}
