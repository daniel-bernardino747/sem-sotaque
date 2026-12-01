// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useRouter } from 'next/navigation';
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type RefObject,
} from 'react';

import type { OpcaoOferta } from '@/avaliador';
import type { Progresso } from '@/interrogatorio/estado';
import { useLingua } from '@/lingua/cliente';

import { CONTINUANDO, TEXTOS_DA_CONVERSA } from '../_textos/conversa';
import { NaoEnviados } from './aviso-nao-enviados';
import { BotaoEnviar } from './botao-enviar';
import { ampliada, espacoApertado, rolaSozinho, type Espaco } from './espaco-da-tela';
import { ContextoDosGuardados } from './memoria-dos-guardados';
import { deixadosNaTela, falasSalvas } from './nao-enviados';
import { fazerTurno, mudarTela, perguntaAtual, telaInicial, type MensagemDoChat, type Pedido } from './turno-na-tela';

import './conversa.css';

/** The questions, the answers and the fixed phrases are never translated (V23). */
const PORTUGUES = 'pt-BR';
/** After a 409, how long until the page looks again: about what a reload took. */
const ESPERA_OCUPADO_MS = 1000;

/**
 * The interrogation chat, mobile first: one question at a time, streamed as
 * the model writes it, with how much of the résumé is covered, "pular esta"
 * and "terminei". Under the offer to stop, what is still pending: going back
 * to one of them, or stopping here. In a retomada (step 14) nothing ends the
 * interrogation: stopping goes back home. What a turn does to the screen is in
 * turno-na-tela.ts.
 */
export function Chat({
  conversa: chave,
  daPagina,
  endereco,
  inicial,
  progressoInicial,
  opcoesIniciais,
  repetir,
  continuarAoAbrir,
  terminar,
  retomada,
  casa,
  curriculo,
  daVaga = false,
  local = false,
}: {
  /** Whose texts not saved it shows, and leaves (`chaveDaConversa`). */
  conversa: string;
  /** The session the page was made for: every turn says it. */
  daPagina: string;
  endereco: string;
  inicial: MensagemDoChat[];
  progressoInicial: Progresso;
  /** Under the offer to stop: the pending subjects. */
  opcoesIniciais: OpcaoOferta[];
  /** The last question, when the person comes back to it after a while. */
  repetir: string | null;
  continuarAoAbrir: boolean;
  terminar: () => Promise<void>;
  /** The interrogation already ended: the person came back from the home. */
  retomada: boolean;
  /** The home (or the Vaga, in a Vaga's conversation) and the résumé page, where an end leads. */
  casa: string;
  curriculo: string;
  /** `casa` is a Vaga, and the way back says so. */
  daVaga?: boolean;
  /** `MODO=local`: a failure may be a subscription that fell (step 28), fixed in the configuration. */
  local?: boolean;
}) {
  const t = TEXTOS_DA_CONVERSA[useLingua()];
  const rota = useRouter();
  const [tela, despachar] = useReducer(
    mudarTela,
    { mensagens: inicial, progresso: progressoInicial, opcoes: opcoesIniciais },
    telaInicial,
  );
  const { mensagens, escrevendo, rascunho, progresso, opcoes, erro, encerrado, reler } = tela;
  const [confirmandoFim, setConfirmandoFim] = useState(false);
  const [desistiuDoFim, setDesistiuDoFim] = useState(false);

  const conversa = useRef<HTMLDivElement>(null);
  const pergunta = useRef<HTMLDivElement>(null);
  const aviso = useRef<HTMLDivElement>(null);
  const comecou = useRef(false);
  /** A turn is running: two taps before the next render are one turn. */
  const emCurso = useRef(false);

  const espaco = useEspaco(conversa);
  const apertada = encerrado ? null : espaco;
  const comPoucoEspaco = apertada !== null;
  useFocoQueNaoSePerde(conversa, pergunta);

  const { mudar: mudarGuardados } = useContext(ContextoDosGuardados);
  const telaAtual = useRef(tela);
  useLayoutEffect(() => {
    telaAtual.current = tela;
  });
  // The page, read again, may have no chat: the conversation ended in another
  // tab. Whatever took this screen away, what was not saved stays in the open
  // page's memory.
  useLayoutEffect(
    () => () => mudarGuardados({ t: 'deixou', conversa: chave, textos: deixadosNaTela(telaAtual.current) }),
    [chave, mudarGuardados],
  );

  const ocupado = escrevendo !== null;
  const semTexto = !rascunho.trim();
  const abertos = progresso.total - progresso.fechadas;
  const semPergunta = !mensagens.some((m) => m.papel === 'assistente');
  // The question waiting for an answer is set apart; everything before it recedes.
  const atual = perguntaAtual(tela);
  const historico = atual ? mensagens.slice(0, -1) : mensagens;
  const rotuloVolta = daVaga ? t.voltarParaAVaga : t.voltarParaAPagina;

  async function enviar(pedido: Pedido) {
    if (emCurso.current) return;
    emCurso.current = true;
    await fazerTurno(endereco, daPagina, pedido, despachar);
    emCurso.current = false;
  }

  useEffect(() => {
    if (continuarAoAbrir && !comecou.current) {
      comecou.current = true;
      void enviar({ tipo: 'continuar' });
    }
    // Only on the first render: the page decides whether a question is owed.
  }, []);

  // Read the page again, so the screen shows what was saved and nothing else.
  // Unlike a reload, it keeps what is being typed; like one, the page may lead
  // somewhere else (the session ended in another tab).
  useEffect(() => {
    if (!reler) return;
    const espera = setTimeout(() => rota.refresh(), reler === 'ocupado' ? ESPERA_OCUPADO_MS : 0);
    return () => clearTimeout(espera);
  }, [reler, rota]);

  useEffect(() => {
    if (!reler) return;
    despachar({ t: 'salvas', mensagens: inicial, progresso: progressoInicial, opcoes: opcoesIniciais });
    // Only after a 409, which called no model, go on as the reload did. After
    // a turn, asking again by itself could call the model without end.
    if (reler === 'ocupado' && continuarAoAbrir) void enviar({ tipo: 'continuar' });
    // Only when the page brings what it read.
  }, [inicial, progressoInicial, opcoesIniciais]);

  useEffect(() => {
    const confirmacao = document.querySelector('.clio-pe [role="alertdialog"]');
    const rola = rolaSozinho({
      topoDaConfirmacao: confirmacao?.getBoundingClientRect().top ?? null,
      altura: window.innerHeight,
      focoNaConversa: Boolean(conversa.current?.contains(document.activeElement)),
    });
    if (!rola) return;
    conversa.current?.scrollIntoView({ block: 'end' });
    // With little height, the block scrolls on its own: the error cannot be below its fold.
    if (erro) aviso.current?.scrollIntoView({ block: 'nearest' });
  }, [mensagens, escrevendo, erro, comPoucoEspaco]);

  function responder(e?: FormEvent) {
    e?.preventDefault();
    const texto = rascunho.trim();
    if (!texto || ocupado) return;
    void enviar({ tipo: 'resposta', texto });
  }

  return (
    <div
      ref={conversa}
      className={apertada ? 'clio-conversa clio-apertada' : 'clio-conversa'}
      style={apertada ? variaveis(apertada) : undefined}
    >
      <h1 className="c-oculto">{t.titulo}</h1>
      <div className="clio-cobertura" role="status">
        <span className="clio-cobertura-texto">
          <span>{t.cobertura}</span> <strong>{progresso.cobertura}%</strong>
        </span>
        <span className="c-barra" aria-hidden="true">
          <span style={{ width: `${progresso.cobertura}%` }} />
        </span>
      </div>

      <ol className="clio-historico" lang={PORTUGUES}>
        {historico.map((m) => (
          <li key={m.id} className={m.papel === 'assistente' ? 'clio-perguntou' : 'clio-respondeu'}>
            {m.texto}
          </li>
        ))}
      </ol>

      <NaoEnviados conversa={chave} salvas={falasSalvas(tela)} />

      <div className="clio-agora">
        <div className="clio-agora-rola">
          {atual && atual.texto === repetir && (
            <p className="clio-divisor" lang={PORTUGUES}>
              {CONTINUANDO}
            </p>
          )}
          {/* Where the focus goes when what had it goes away. */}
          <div className="clio-pergunta" ref={pergunta} tabIndex={-1} lang={PORTUGUES}>
            {(atual || ocupado) && <img className="c-rosto" src="/clio/clio-rosto.webp" alt="Clio" width={44} height={44} />}
            {/*
             * Only a finished question is put here, so a screen reader hears it
             * once and whole: neither each piece as it streams nor the history.
             */}
            <div aria-live="polite" aria-atomic="true">
              {atual && <p key={atual.id}>{atual.texto}</p>}
            </div>
            {ocupado &&
              (escrevendo ? (
                <p aria-hidden="true">{escrevendo}</p>
              ) : (
                <span className="clio-pontos" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ))}
          </div>

          {opcoes.length > 0 && !ocupado && !encerrado && (
            <div className="clio-oferta">
              {retomada ? (
                <a href={casa} className="c-botao c-primario">
                  {t.oferta.pararNaRetomada}
                </a>
              ) : (
                <form action={terminar}>
                  <BotaoEnviar pendente={t.fim.terminando} className="c-botao c-primario">
                    {t.oferta.parar}
                  </BotaoEnviar>
                </form>
              )}
              <p>{t.oferta.pendentes}</p>
              <ul>
                {opcoes.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      className="c-botao clio-pendente"
                      lang={PORTUGUES}
                      onClick={() => void enviar({ tipo: 'escolher', id: o.id })}
                    >
                      {o.rotulo}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {erro && (
            <div ref={aviso} role="alert" className="c-aviso c-alerta">
              <p>{t.erro}</p>
              {local && (
                <p>
                  {t.erroLocal.antes}
                  <a className="c-link" href="/casa/configuracao">
                    {t.erroLocal.link}
                  </a>
                  {t.erroLocal.depois}
                </p>
              )}
              <button type="button" className="c-botao" onClick={() => void enviar({ tipo: 'continuar', deNovo: true })}>
                {t.tentar}
              </button>
            </div>
          )}
        </div>

        {encerrado ? (
          <div className="clio-fim">
            <a href={retomada ? casa : curriculo} className="c-botao c-primario">
              {retomada ? rotuloVolta : t.verCurriculo}
            </a>
          </div>
        ) : confirmandoFim ? (
          <div className="clio-compositor">
            <form action={terminar} className="clio-folha" role="alertdialog" aria-labelledby="fim-titulo">
              <p id="fim-titulo">
                {abertos > 0 ? (
                  <>
                    <strong>{t.fim.ficaram(abertos)}</strong> {t.fim.ficaramTexto}
                  </>
                ) : (
                  <strong>{t.fim.tudoFechado}</strong>
                )}
              </p>
              <div className="c-botoes c-empilha">
                <BotaoEnviar pendente={t.fim.terminando} className="c-botao c-primario">
                  {abertos > 0 ? t.fim.terminarMesmo : t.fim.terminar}
                </BotaoEnviar>
                {/* The focus goes to the button that ends nothing. */}
                <button
                  type="button"
                  className="c-botao"
                  autoFocus
                  onClick={() => {
                    setDesistiuDoFim(true);
                    setConfirmandoFim(false);
                  }}
                >
                  {t.fim.seguir}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <form className="clio-compositor" onSubmit={responder}>
            <div className="clio-resposta">
              <textarea
                name="resposta"
                // Otherwise, the browser keeps what is typed with the tab's history.
                autoComplete="off"
                rows={1}
                lang={PORTUGUES}
                value={rascunho}
                placeholder={t.suaResposta}
                aria-label={t.suaResposta}
                onChange={(e) => despachar({ t: 'rascunho', texto: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) responder();
                }}
              />
              {/* A tap does not take the focus from the field: the phone's keyboard stays open. */}
              <button
                type="submit"
                className="clio-enviar"
                aria-label={t.enviar}
                aria-disabled={ocupado || semTexto}
                onMouseDown={(e) => e.preventDefault()}
              >
                <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                  <path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <div className="clio-atalhos">
              <button
                type="button"
                className="c-link c-neutro"
                aria-disabled={ocupado || semPergunta}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (!ocupado && !semPergunta) void enviar({ tipo: 'pular' });
                }}
              >
                {t.pular}
              </button>
              {retomada ? (
                <a href={casa} className="c-link">
                  {rotuloVolta}
                </a>
              ) : (
                <button
                  type="button"
                  className="c-link"
                  autoFocus={desistiuDoFim}
                  aria-disabled={ocupado}
                  onClick={() => {
                    if (!ocupado) setConfirmandoFim(true);
                  }}
                >
                  {t.terminei}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const variaveis = ({ altura, teclado, topo }: Espaco) =>
  ({ '--clio-altura': `${altura}px`, '--clio-teclado': `${teclado}px`, '--clio-topo': `${topo}px` }) as CSSProperties;

type Ref = RefObject<HTMLElement | null>;

/** The room left on the screen, as the keyboard opens and closes. */
function useEspaco(conversa: Ref): Espaco | null {
  const [espaco, setEspaco] = useState<Espaco | null>(null);
  useEffect(() => {
    const visivel = window.visualViewport;
    if (!visivel) return;
    const medir = () => {
      const novo = espacoApertado(visivel, document.documentElement.clientHeight);
      setEspaco((antes) => (JSON.stringify(antes) === JSON.stringify(novo) ? antes : novo));
    };
    const mudouDeTamanho = () => {
      medir();
      // The keyboard opened: the foot of the page moved, and the question with it.
      if (document.activeElement instanceof HTMLTextAreaElement && !ampliada(visivel)) {
        conversa.current?.scrollIntoView({ block: 'end' });
      }
    };
    medir();
    visivel.addEventListener('resize', mudouDeTamanho);
    visivel.addEventListener('scroll', medir);
    return () => {
      visivel.removeEventListener('resize', mudouDeTamanho);
      visivel.removeEventListener('scroll', medir);
    };
  }, [conversa]);
  return espaco;
}

/**
 * When what had the focus goes away (a pending subject picked, "Tentar de
 * novo", the field at the end), the focus goes to the question, not to the top
 * of the page. It does not open the phone's keyboard.
 */
function useFocoQueNaoSePerde(conversa: Ref, pergunta: Ref) {
  const comFoco = useRef<Element | null>(null);
  useEffect(() => {
    const raiz = conversa.current;
    if (!raiz) return;
    const entrou = (e: FocusEvent) => {
      comFoco.current = e.target as Element;
    };
    const saiu = (e: FocusEvent) => {
      // Chrome says so before it takes an element off the page, too: only
      // after the change can it be told from a focus that left on its own.
      queueMicrotask(() => {
        const alvo = e.target as Element;
        // Going to another window, it is still the page's active element.
        if (alvo === comFoco.current && alvo.isConnected && alvo !== document.activeElement) comFoco.current = null;
      });
    };
    raiz.addEventListener('focusin', entrou);
    raiz.addEventListener('focusout', saiu);
    return () => {
      raiz.removeEventListener('focusin', entrou);
      raiz.removeEventListener('focusout', saiu);
    };
  }, [conversa]);
  useLayoutEffect(() => {
    if (!comFoco.current || comFoco.current.isConnected) return;
    comFoco.current = null;
    if (document.activeElement === document.body) pergunta.current?.focus({ preventScroll: true });
  });
}
