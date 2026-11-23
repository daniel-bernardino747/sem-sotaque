// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import { lerLinha, type Leitura } from './teste-de-linha';
import type { Textos } from './textos';

const LUPA = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="8.5" cy="8.5" r="6" />
    <path d="m13 13 5 5" strokeLinecap="round" />
  </svg>
);

/** The line with its findings marked, as the inbox marks "other candidates". */
function Marcada({ linha, trechos }: { linha: string; trechos: Leitura['trechos'] }) {
  const partes = [];
  let ate = 0;
  for (const t of trechos) {
    if (t.inicio > ate) partes.push(linha.slice(ate, t.inicio));
    partes.push(
      <mark key={t.inicio} className={`bs-mark bs-${t.tipo}`}>
        {linha.slice(t.inicio, t.fim)}
      </mark>,
    );
    ate = t.fim;
  }
  partes.push(linha.slice(ate));
  return <p className="bs-linha">{partes}</p>;
}

/**
 * The search box of the top bar: paste a line of your résumé and see what the
 * Clio would ask about it (teste-de-linha.ts, fixed rules). Nothing leaves the
 * browser. The panel opens under the box on focus, with examples, and closes
 * on Esc or a click outside.
 */
export function Busca({ t }: { t: Textos['busca'] }) {
  const [texto, setTexto] = useState('');
  const [lida, setLida] = useState<{ linha: string; leitura: Leitura } | null>(null);
  const [aberta, setAberta] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    if (!aberta) return;
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberta(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberta(false);
        campo.current?.blur();
      }
    };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberta]);

  function testar(linha: string) {
    const limpa = linha.trim().replace(/\s+/g, ' ');
    if (!limpa) return;
    setTexto(limpa);
    setLida({ linha: limpa, leitura: lerLinha(limpa) });
    setAberta(true);
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    testar(texto);
  }

  function limpar() {
    setTexto('');
    setLida(null);
    campo.current?.focus();
  }

  return (
    <div className="busca" ref={raiz}>
      <form className="search" role="search" aria-label={t.rotulo} onSubmit={enviar}>
        {LUPA}
        <label htmlFor={`${id}-campo`} className="sr-only">
          {t.rotulo}
        </label>
        <input
          id={`${id}-campo`}
          ref={campo}
          type="text"
          value={texto}
          placeholder={t.placeholder}
          autoComplete="off"
          spellCheck={false}
          maxLength={300}
          aria-controls={`${id}-painel`}
          aria-expanded={aberta}
          onChange={(e) => {
            setTexto(e.target.value);
            if (!e.target.value) setLida(null);
          }}
          onFocus={() => setAberta(true)}
        />
        <button type="button" className="bs-testar" disabled={!texto.trim()} onClick={() => testar(texto)}>
          {t.testar}
        </button>
      </form>

      <div id={`${id}-painel`} className="bs-painel" hidden={!aberta} aria-live="polite">
        {lida ? (
          <>
            <Marcada linha={lida.linha} trechos={lida.leitura.trechos} />
            {lida.leitura.perguntas.length ? (
              <>
                <h2 className="bs-titulo">{t.perguntasTitulo}</h2>
                <ol className="bs-perguntas">
                  {lida.leitura.perguntas.map((p) => (
                    <li key={`${p.tipo}:${p.trecho}`} className={`bs-p-${p.tipo}`}>
                      {t.perguntas[p.tipo].replace('{x}', p.trecho)}
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="bs-certo">{t.tudoCerto}</p>
            )}
            <div className="bs-pe">
              <span>{t.chamada}</span>
              <a href="#como" onClick={() => setAberta(false)}>
                {t.verComo}
              </a>
              <button type="button" className="linkbtn" onClick={limpar}>
                {t.limpar}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="bs-titulo">{t.exemplosTitulo}</h2>
            <ul className="bs-exemplos">
              {t.exemplos.map((ex) => (
                <li key={ex}>
                  <button type="button" onClick={() => testar(ex)}>
                    {ex}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="bs-privado">{t.privado}</p>
      </div>
    </div>
  );
}
