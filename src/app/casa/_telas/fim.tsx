// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useActionState, useEffect, useRef, useState } from 'react';

import { useLingua } from '@/lingua/cliente';

import type { EstadoFim } from '../acoes';
import { CAIXA_DO_DEPOIMENTO, SEM_A_CAIXA, TEXTOS_DO_FIM } from '../_textos/fim';
import { BotaoEnviar } from './botao-enviar';

type Acao = (anterior: EstadoFim, form: FormData) => Promise<EstadoFim>;

const INICIAL: EstadoFim = { erro: null, enviados: 0, valores: {} };
const valor = (estado: EstadoFim, nome: string, i = 0) => estado.valores[nome]?.[i] ?? '';

function Erro({ erro }: { erro: EstadoFim['erro'] }) {
  const t = TEXTOS_DO_FIM[useLingua()].erros;
  return erro ? (
    <p role="alert" className="c-erro">
      {erro.tipo === 'sem_contato' ? t.sem_contato(erro.nome) : t[erro.tipo]}
    </p>
  ) : null;
}

/** "Conhece outro dev…": one row to start, more on demand. */
export function FormularioIndicacao({ enviar, jaIndicou }: { enviar: Acao; jaIndicou: number }) {
  const t = TEXTOS_DO_FIM[useLingua()].indicar;
  const [estado, acao] = useActionState(enviar, INICIAL);
  const [linhas, setLinhas] = useState(1);
  const total = Math.max(linhas, estado.valores.nome?.length ?? 0);
  const indicou = jaIndicou > 0 || estado.enviados > 0;
  return (
    <>
      {indicou && (
        <p className="c-aviso" role="status">
          {t.anotado}
        </p>
      )}
      <form action={acao} className="clio-form">
        {Array.from({ length: total }, (_, i) => (
          <fieldset key={i} className="clio-fim-pessoa">
            <legend className="c-oculto">{t.pessoa(i + 1)}</legend>
            <label className="c-campo">
              <span>{t.nome}</span>
              <input name="nome" type="text" autoComplete="off" defaultValue={valor(estado, 'nome', i)} />
            </label>
            <label className="c-campo">
              <span>{t.contato}</span>
              <input name="contato" type="text" autoComplete="off" defaultValue={valor(estado, 'contato', i)} />
            </label>
          </fieldset>
        ))}
        <button type="button" className="c-link" onClick={() => setLinhas(total + 1)}>
          {t.mais}
        </button>
        <Erro erro={estado.erro} />
        <BotaoEnviar pendente={t.guardando} className="c-botao">
          {t.enviar}
        </BotaoEnviar>
      </form>
    </>
  );
}

/**
 * The testimonial and the comment. The testimonial's checkbox is its own
 * consent: unticked, never required, not the entry one (`aceito`), and in
 * Portuguese whatever the language.
 */
export function FormularioOpiniao({ enviar, jaEnviou }: { enviar: Acao; jaEnviou: boolean }) {
  const t = TEXTOS_DO_FIM[useLingua()].opiniao;
  const [estado, acao] = useActionState(enviar, INICIAL);
  if (jaEnviou || estado.enviados > 0) {
    return (
      <p className="c-aviso" role="status">
        {t.recebido}
      </p>
    );
  }
  return (
    <form action={acao} className="clio-form">
      <label className="c-campo">
        <span>{t.depoimento}</span>
        <textarea name="depoimento" rows={4} defaultValue={valor(estado, 'depoimento')} />
      </label>
      <label className="c-opcao" lang="pt-BR">
        <input
          type="checkbox"
          name="depoimento_pode_usar"
          value="sim"
          defaultChecked={valor(estado, 'depoimento_pode_usar') === 'sim'}
        />
        <span>
          {CAIXA_DO_DEPOIMENTO} <small className="c-suave">{SEM_A_CAIXA}</small>
        </span>
      </label>
      <label className="c-campo">
        <span>{t.comentario}</span>
        <textarea name="comentario" rows={3} defaultValue={valor(estado, 'comentario')} />
      </label>
      <Erro erro={estado.erro} />
      <BotaoEnviar pendente={t.enviando} className="c-botao">
        {t.enviar}
      </BotaoEnviar>
    </form>
  );
}

/**
 * Leaving the section without sending closes the session too: once the
 * person has reached the section, the page going away (tab closed, app
 * switched) sends a beacon, with the session the page was made for in its
 * body (a string goes as text/plain, with no CORS preflight). On a tall
 * screen it may be in sight from the start, and opening the page changes
 * nothing (V6): reaching it takes a scroll, or the focus getting there.
 * Renders nothing.
 */
export function SaidaDaSecao({ alvo, url, daPagina }: { alvo: string; url: string; daPagina: string }) {
  const visto = useRef(false);
  useEffect(() => {
    const secao = document.getElementById(alvo);
    if (!secao) return;
    let enviado = false;
    const aoChegar = () => {
      const { top, bottom } = secao.getBoundingClientRect();
      if (top < window.innerHeight && bottom > 0) visto.current = true;
    };
    const sair = () => {
      if (!visto.current || enviado) return;
      enviado = navigator.sendBeacon(url, JSON.stringify({ daPagina }));
    };
    const aoMudar = () => {
      if (document.visibilityState === 'hidden') sair();
    };
    window.addEventListener('scroll', aoChegar, { passive: true });
    secao.addEventListener('focusin', aoChegar);
    document.addEventListener('visibilitychange', aoMudar);
    window.addEventListener('pagehide', sair);
    return () => {
      window.removeEventListener('scroll', aoChegar);
      secao.removeEventListener('focusin', aoChegar);
      document.removeEventListener('visibilitychange', aoMudar);
      window.removeEventListener('pagehide', sair);
    };
  }, [alvo, url, daPagina]);
  return null;
}
