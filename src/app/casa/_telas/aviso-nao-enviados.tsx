// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useContext, useEffect, useId, useRef, useState } from 'react';

import { useLingua } from '@/lingua/cliente';

import { TEXTOS_DA_CONVERSA } from '../_textos/conversa';
import { ContextoDosGuardados } from './memoria-dos-guardados';
import { aindaNaoSalvos, type NaoEnviado } from './nao-enviados';

import './nao-enviados.css';

type Feito = { t: 'copiou' | 'selecionou'; qual: number | null } | { t: 'descartou' };

/**
 * The texts of this conversation that were not saved, for the person to copy
 * or discard. `salvas` is what the person said in it, as it is saved: one of
 * them is not shown.
 */
export function NaoEnviados({
  conversa,
  salvas,
  comFoco = false,
}: {
  conversa: string;
  salvas: string[];
  /** It took the place of the conversation, and of the field that had the focus. */
  comFoco?: boolean;
}) {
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
    if (tem) mudar({ t: 'conferiu', conversa, salvas });
  }, [tem, mudar, conversa, salvas]);
  useEffect(() => {
    // The focus also brings this into view.
    if (comFoco && tem && document.activeElement === document.body) caixa.current?.focus();
  }, [comFoco, tem]);

  // After the last one is discarded, this stays to say so, with the focus.
  if (!tem && feito?.t !== 'descartou') return null;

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
      className={tem ? 'c-aviso c-alerta clio-nao-enviados' : 'c-aviso clio-nao-enviados'}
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
                key={i}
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
        <button type="button" className="c-link c-risco" aria-label={qual ? t.descartarQual(qual) : undefined} onClick={aoDescartar}>
          {t.descartar}
        </button>
      </div>
    </li>
  );
}
