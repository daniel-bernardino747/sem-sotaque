// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TelaSemAcesso } from '@/assinatura/acesso';
import { linguaAtual } from '@/lingua/servidor';

import { assinar, gerirAssinatura } from '../acoes';
import { TEXTOS_SEM_ACESSO, type ComLink } from '../_textos/sem-acesso';
import { FormAssinar } from './assinar';
import { BotaoEnviar } from './botao-enviar';
import { Recarregar } from './recarregar';

import './sem-acesso.css';

/**
 * The home of an account without access (step 21, decision 2): only this,
 * with no menu and without Clio's face (V7, V14).
 * `assinar` is the paywall; `esperando`, back from a paid Checkout, reloads
 * until the webhook opens the home; `pendente` sends to the portal to fix
 * the card, never to a second subscription. With a Corpus, the person can
 * still take it (step 27, C6): exporting needs no subscription.
 */
export async function SemAcesso({ sessaoId, tela, temCorpus }: { sessaoId: string; tela: TelaSemAcesso; temCorpus: boolean }) {
  const t = TEXTOS_SEM_ACESSO[await linguaAtual()];
  const baixar = temCorpus && (
    <p>
      <Frase t={t.baixar} href="/casa/exportar" />
    </p>
  );

  if (tela === 'esperando') {
    return (
      <>
        <Recarregar />
        <h1>{t.esperando.titulo}</h1>
        <p>{t.esperando.texto}</p>
      </>
    );
  }

  if (tela === 'pendente') {
    return (
      <>
        <h1>{t.pendente.titulo}</h1>
        <section className="c-cartao">
          <p>{t.pendente.texto}</p>
          <form action={gerirAssinatura.bind(null, sessaoId)} className="c-botoes c-empilha">
            <BotaoEnviar pendente={t.pendente.abrindo} className="c-botao c-primario">
              {t.pendente.gerir}
            </BotaoEnviar>
          </form>
        </section>
        {baixar}
      </>
    );
  }

  return (
    <>
      <h1>{t.assinar.titulo}</h1>
      <section className="c-cartao">
        <p>{t.assinar.preco}</p>
        <ul className="clio-condicoes">
          {t.assinar.condicoes.map((condicao) => (
            <li key={condicao}>{condicao}</li>
          ))}
        </ul>
        <FormAssinar assinar={assinar.bind(null, sessaoId)} />
        <p className="c-suave c-pequeno">{t.assinar.stripe}</p>
      </section>
      <p>
        <Frase t={t.assinar.termos} href="/termos" /> <Frase t={t.assinar.privacidade} href="/privacidade" />
      </p>
      {baixar}
    </>
  );
}

/** A sentence with its link inside. */
function Frase({ t, href }: { t: ComLink; href: string }) {
  return (
    <>
      {t.antes}
      <a className="c-link" href={href}>
        {t.link}
      </a>
      {t.depois}
    </>
  );
}
