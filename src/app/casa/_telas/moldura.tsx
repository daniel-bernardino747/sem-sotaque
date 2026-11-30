// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Fragment, type ReactNode } from 'react';

import { LinksLegais } from '@/app/_documento';
import { Faixa } from '@/app/marca';
import { apagarCancelaAssinatura } from '@/assinatura/cancelar';
import { assinaturaDaConta, sessaoDaConta, temCorpus } from '@/db';
import { contaAtual } from '@/conta/servidor';
import { ProvedorDaLingua } from '@/lingua/cliente';
import { modo } from '@/modo';

import { abriuOLink, apagarDados, gerirAssinatura, sairDaConta } from '../acoes';
import { Abertura } from './abertura';
import { ApagarDados } from './apagar-dados';
import { OuvidoDeErros } from './ouvido-de-erros';

/**
 * What every route under `/casa` draws around its screen: the band, and
 * "Gerenciar assinatura" (with a subscription, step 21), "Sair" and "apagar
 * meus dados" at the foot. `MODO=local` has neither of the first two: nobody
 * signs in or pays. Always in Portuguese, for the client components too.
 */
export async function Moldura({ children }: { children: ReactNode }) {
  const conta = await contaAtual();
  const local = modo() === 'local';
  const [cancelaAssinatura, assinatura] = conta && !local
    ? await Promise.all([apagarCancelaAssinatura(conta.id), assinaturaDaConta(conta.id)])
    : [false, null];
  const sessao = conta ? await sessaoDaConta(conta.id) : null;
  // "Apagar meus dados" offers the file first (step 27), when there is something in it.
  const baixarAntes = sessao ? await temCorpus(sessao.id) : false;
  // What the frame's actions take first. With no session, none of them is for this page.
  const daPagina = sessao?.id ?? '';
  return (
    <ProvedorDaLingua lingua="pt">
      <Abertura registrar={abriuOLink} />
      <OuvidoDeErros />
      <Faixa />
      <main>{children}</main>
      <footer>
        {/* Any subscription, ended ones too: the portal keeps the invoices. */}
        {assinatura && (
          <form action={gerirAssinatura.bind(null, daPagina)}>
            <button type="submit" className="discreto">
              Gerenciar assinatura
            </button>
          </form>
        )}
        {!local && (
          <form action={sairDaConta}>
            <button type="submit" className="discreto">
              Sair
            </button>
          </form>
        )}
        {/* How the app reaches the model (step 28): only MODO=local chooses. */}
        {local && (
          <a href="/casa/configuracao" className="discreto">
            Configuração
          </a>
        )}
        <ApagarDados
          apagar={apagarDados.bind(null, daPagina)}
          cancelaAssinatura={cancelaAssinatura}
          comConta={!local}
          baixarAntes={baixarAntes}
        />
        {/* The terms and the policy are the hosted service's: MODO=local has neither. */}
        {!local && <LinksLegais />}
      </footer>
    </ProvedorDaLingua>
  );
}

/** "Voltar para a minha página", at the top of a route that is not the home. */
export function VoltarParaACasa() {
  return (
    <p className="voltar">
      <a href="/casa">Voltar para a minha página</a>
    </p>
  );
}
