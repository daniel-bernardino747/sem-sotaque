// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

import { FONTES } from '@/app/_visual/fontes';
import { apagarCancelaAssinatura } from '@/assinatura/cancelar';
import { entradaAtual } from '@/conta/servidor';
import { temCorpus, type Conta, type Sessao } from '@/db';
import { HTML_LANG } from '@/lingua';
import { ProvedorDaLingua } from '@/lingua/cliente';
import { linguaAtual } from '@/lingua/servidor';
import { modo } from '@/modo';

import { abriuOLink, apagarDados, sairDaConta } from '../acoes';
import { CAMINHO, ITENS_DO_MENU, mostraMenu, type Area } from '../_menu';
import { TEXTOS_DA_MOLDURA } from '../_textos/moldura';
import { Abertura } from './abertura';
import { ApagarDados } from './apagar-dados';
import { OuvidoDeErros } from './ouvido-de-erros';

import '@/app/_visual/tokens.css';
import '@/app/_visual/componentes.css';
import '@/app/_visual/moldura.css';

/** Each area's drawing, in a 20 × 20 box. */
const DESENHO: Record<Area, ReactNode> = {
  inicio: <path d="M3 9l7-6 7 6v8h-5v-5H8v5H3z" />,
  conversa: <path d="M3 4h14v10H9l-4 3v-3H3z" />,
  vagas: <path d="M3 7h14v9H3zM7 7V4h6v3M3 11h14" />,
  curriculo: <path d="M5 2.5h7l3 3v12H5zM8 9h4M8 12h4" />,
  conta: (
    <>
      <circle cx="10" cy="7" r="3.2" />
      <path d="M3.8 17c.8-3.2 3.2-4.8 6.2-4.8s5.4 1.6 6.2 4.8" />
    </>
  ),
};

function Icone({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

/**
 * The frame of the routes under `/casa` (V2, V3, V7, V8): the top with the
 * Conta, and the menu, at the foot of a phone and at the left of a computer. For who is
 * signed in, the foot comes after every screen, with "Apagar meus dados", as
 * the consents say (#47); the Conta has its own too. Without the menu, the
 * foot also has "Sair", except in the Conta's area. Keyed by the session: a
 * page drawn again in place for another one starts over.
 */
export async function Moldura({
  area,
  voltar,
  children,
}: {
  /** Where the person is: marked in the menu, or at the top for the Conta. */
  area: Area;
  /**
   * Only while a question is open in a conversation: where its "Voltar" goes.
   * On a phone, the menu gives its room to the keyboard (V8).
   */
  voltar?: string;
  children: ReactNode;
}) {
  const [entrada, lingua] = await Promise.all([entradaAtual(), linguaAtual()]);
  const t = TEXTOS_DA_MOLDURA[lingua];
  const sessao = entrada?.sessao;
  // The key, and what `abriuOLink` takes first. With no session, it is for no page.
  const daPagina = sessao?.id ?? '';
  const comMenu = mostraMenu(entrada);
  const atual = (a: Area) => (a === area ? 'page' : undefined);

  return (
    <div
      key={daPagina}
      className={['clio-base clio-app', voltar && 'clio-conversando', FONTES].filter(Boolean).join(' ')}
      lang={HTML_LANG[lingua]}
    >
      <ProvedorDaLingua lingua={lingua}>
        {/* Past the consent it is recorded already: opening an area writes nothing (V6). */}
        {!comMenu && <Abertura registrar={abriuOLink.bind(null, daPagina)} />}
        <OuvidoDeErros />
        <header className="clio-topo">
          <div className="clio-topo-dentro">
            <span className="clio-marca">Clio</span>
            {voltar && (
              <a className="clio-topo-link clio-voltar" href={voltar}>
                <Icone>
                  <path d="M12 4l-6 6 6 6" />
                </Icone>
                {t.voltar}
              </a>
            )}
            {sessao && (
              <a className="clio-topo-link" href={CAMINHO.conta} aria-current={atual('conta')}>
                <Icone>{DESENHO.conta}</Icone>
                {t.areas.conta}
              </a>
            )}
          </div>
        </header>
        <div className={comMenu ? 'clio-corpo clio-com-menu' : 'clio-corpo'}>
          {comMenu && (
            <nav className="clio-menu" aria-label={t.menu}>
              <ul>
                {ITENS_DO_MENU.map((item) => (
                  <li key={item}>
                    <a href={CAMINHO[item]} aria-current={atual(item)}>
                      <Icone>{DESENHO[item]}</Icone>
                      {t.areas[item]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <main className="clio-tela">
            {!comMenu && area === 'conta' && (
              <p>
                <a className="c-link" href={CAMINHO.inicio}>
                  {t.voltar}
                </a>
              </p>
            )}
            {children}
          </main>
          {entrada && sessao && (
            <footer className="clio-pe">
              {!comMenu && area !== 'conta' && <Sair />}
              <ApagarDaConta conta={entrada.conta} sessao={sessao} />
            </footer>
          )}
        </div>
      </ProvedorDaLingua>
    </div>
  );
}

/** "Sair". Nothing in MODO=local, where nobody signs in. */
export async function Sair() {
  if (modo() === 'local') return null;
  const t = TEXTOS_DA_MOLDURA[await linguaAtual()];
  return (
    <form action={sairDaConta}>
      <button type="submit" className="c-link c-neutro">
        {t.sair}
      </button>
    </form>
  );
}

/** "Apagar meus dados", which says what goes with them for this account. */
export async function ApagarDaConta({ conta, sessao }: { conta: Pick<Conta, 'id'>; sessao: Pick<Sessao, 'id'> }) {
  const [cancelaAssinatura, baixarAntes] = await Promise.all([apagarCancelaAssinatura(conta.id), temCorpus(sessao.id)]);
  return (
    <ApagarDados
      apagar={apagarDados.bind(null, sessao.id)}
      cancelaAssinatura={cancelaAssinatura}
      comConta={modo() !== 'local'}
      baixarAntes={baixarAntes}
    />
  );
}
