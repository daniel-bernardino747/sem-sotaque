// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { createContext, useContext, useEffect, useId, useReducer, useRef, useState, type Dispatch, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

import { useLingua } from '@/lingua/cliente';

import { TEXTOS_DA_CONVERSA } from '../_textos/conversa';
import { aindaNaoSalvos, mudarGuardados, type Guardados, type MudancaDosGuardados, type NaoEnviado } from './nao-enviados';

import './nao-enviados.css';

interface MemoriaDaPagina {
  guardados: Guardados;
  mudar: Dispatch<MudancaDosGuardados>;
}

export const ContextoDosGuardados = createContext<MemoriaDaPagina>({ guardados: {}, mudar: () => {} });

/** Only the way to change it: this does not change with what is kept. */
export const useGuardar = () => useContext(ContextoDosGuardados).mudar;

/**
 * Keeps the texts not saved while the server changes the screen, only in
 * React's memory. It is in the layout of `/casa` (casa/layout.tsx): going
 * from there to `/entrar` ("Sair") or `/apagado` drops it, as a reload does.
 */
export function MemoriaDosGuardados({ children }: { children: ReactNode }) {
  const [guardados, mudar] = useReducer(mudarGuardados, {});
  useEffect(() => {
    // The browser may keep the whole page for its "Back", even after signing
    // out: the texts go before it is frozen.
    const saiu = () => flushSync(() => mudar({ t: 'saiu' }));
    window.addEventListener('pagehide', saiu);
    return () => window.removeEventListener('pagehide', saiu);
  }, []);
  return <ContextoDosGuardados value={{ guardados, mudar }}>{children}</ContextoDosGuardados>;
}

type Feito = { t: 'copiou' | 'selecionou'; qual: number | null } | { t: 'descartou' };

/**
 * The texts of this conversation that were not saved, for the person to copy
 * or discard. `salvas` is what the person said in it, as it is saved: one of
 * them is not shown.
 */
export function NaoEnviados({ conversa, salvas }: { conversa: string; salvas: string[] }) {
  const t = TEXTOS_DA_CONVERSA[useLingua()].naoEnviados;
  const { guardados, mudar } = useContext(ContextoDosGuardados);
  const textos = aindaNaoSalvos(guardados[conversa] ?? [], salvas);
  const titulo = useId();
  const caixa = useRef<HTMLElement>(null);
  const [feito, setFeito] = useState<Feito | null>(null);
  /** The same words twice in a row are announced twice. */
  const [vez, setVez] = useState(0);

  const tem = textos.length > 0;
  useEffect(() => {
    // The field that had the focus went away with the conversation: the
    // focus comes here, which also brings this into view.
    if (tem && document.activeElement === document.body) caixa.current?.focus();
  }, [tem]);

  if (!tem && !feito) return null;

  function dizer(novo: Feito) {
    setFeito(novo);
    setVez((v) => v + 1);
  }

  function descartar(texto: NaoEnviado) {
    mudar({ t: 'descartou', conversa, texto });
    dizer({ t: 'descartou' });
    // Its button goes away with it.
    caixa.current?.focus();
  }

  return (
    <section
      ref={caixa}
      tabIndex={-1}
      aria-labelledby={tem ? titulo : undefined}
      className={tem ? 'c-aviso c-alerta clio-nao-enviados' : 'c-oculto'}
    >
      {tem && (
        <>
          <div role="alert">
            <p id={titulo}>
              <strong>{t.titulo(textos.length)}</strong>
            </p>
            <p>{t.explica(textos.length)}</p>
          </div>
          <ul>
            {textos.map((n, i) => (
              <Texto
                key={`${n.salvoCom} ${n.texto}`}
                texto={n.texto}
                qual={textos.length > 1 ? i + 1 : null}
                aoCopiar={dizer}
                aoDescartar={() => descartar(n)}
              />
            ))}
          </ul>
        </>
      )}
      <p role="status">{feito && <span key={vez}>{feito.t === 'descartou' ? t.descartado : t[feito.t](feito.qual)}</span>}</p>
    </section>
  );
}

function Texto({
  texto,
  qual,
  aoCopiar,
  aoDescartar,
}: {
  texto: string;
  /** Its number, when there are more. */
  qual: number | null;
  aoCopiar: (feito: Feito) => void;
  aoDescartar: () => void;
}) {
  const t = TEXTOS_DA_CONVERSA[useLingua()].naoEnviados;
  const campo = useRef<HTMLTextAreaElement>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      aoCopiar({ t: 'copiou', qual });
    } catch {
      // No permission, or a self-host without https: selected, the browser's own copy works.
      campo.current?.focus();
      campo.current?.select();
      aoCopiar({ t: 'selecionou', qual });
    }
  }

  return (
    <li>
      <label className="c-campo">
        {t.rotulo(qual)}
        {/* In no form and with no name. `autoComplete`: the browser does not save it with the tab's history. */}
        <textarea ref={campo} readOnly autoComplete="off" rows={3} lang="pt-BR" value={texto} />
      </label>
      <div className="c-botoes">
        <button type="button" className="c-botao" aria-label={qual ? t.copiarQual(qual) : undefined} onClick={() => void copiar()}>
          {t.copiar}
        </button>
        <button type="button" className="c-botao" aria-label={qual ? t.descartarQual(qual) : undefined} onClick={aoDescartar}>
          {t.descartar}
        </button>
      </div>
    </li>
  );
}
