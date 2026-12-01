// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CODIGO_FONTE } from '@/app/_documento';
import { TEXTOS_DA_LINGUA } from '@/app/_lingua/_textos/lingua';
import { EscolhaDeLingua } from '@/app/_lingua/escolha-de-lingua';
import { assinaturaDaConta, temCorpus, type Conta as ContaDaPessoa, type Sessao } from '@/db';
import { inglesDisponivel, linguaAtual } from '@/lingua/servidor';
import { modo } from '@/modo';
import { antesDaCasa } from '@/sessao/tela';

import { gerirAssinatura, mudarLeitura } from '../acoes';
import { TEXTOS_DA_CONTA, type TextosDaConta } from '../_textos/conta';
import { BotaoEnviar } from './botao-enviar';
import { ApagarDaConta, Sair } from './moldura';

/**
 * What the person rarely needs, in one place (V3). Each card shows only to
 * whom its action is for; the action checks the account again. Clio's face is
 * never here (V14). MODO=local has only the language, the Corpus, the
 * Configuração and erasing: nobody signs in, pays or reads.
 */
export async function Conta({ conta, sessao }: { conta: ContaDaPessoa; sessao: Sessao }) {
  const local = modo() === 'local';
  const ligada = sessao.podeLerEm !== null;
  const [corpus, assinatura, lingua] = await Promise.all([
    temCorpus(sessao.id),
    local ? null : assinaturaDaConta(conta.id),
    linguaAtual(),
  ]);
  const t = TEXTOS_DA_CONTA[lingua];

  return (
    <>
      <h1>{t.titulo}</h1>

      {inglesDisponivel() && (
        <section className="c-cartao">
          <div className="c-linha">
            <h2>{TEXTOS_DA_LINGUA[lingua].titulo}</h2>
            <EscolhaDeLingua />
          </div>
          <p className="c-suave c-pequeno">{TEXTOS_DA_LINGUA[lingua].dica}</p>
        </section>
      )}

      {corpus && (
        <section className="c-cartao">
          <h2>{t.corpus.titulo}</h2>
          <p>{t.corpus.texto}</p>
          {/* To the page that says what is in the file and warns of the confidential companies (step 27). */}
          <div className="c-botoes">
            <a className="c-botao" href="/casa/exportar">
              {t.corpus.baixar}
            </a>
          </div>
        </section>
      )}

      {/* While a consent is owed, it can only be turned off: turning it on asks for more than was accepted. */}
      {!local && (ligada || !antesDaCasa(sessao)) && <Leitura sessaoId={sessao.id} ligada={ligada} t={t.leitura} />}

      {/* Any subscription, ended ones too: the portal keeps the invoices. */}
      {assinatura && (
        <section className="c-cartao">
          <h2>{t.assinatura.titulo}</h2>
          <form action={gerirAssinatura.bind(null, sessao.id)} className="c-botoes">
            <BotaoEnviar pendente={t.assinatura.abrindo} className="c-botao">
              {t.assinatura.gerir}
            </BotaoEnviar>
          </form>
        </section>
      )}

      {/* How the app reaches the model (step 28): only MODO=local chooses. */}
      {local && (
        <section className="c-cartao">
          <h2>{t.configuracao.titulo}</h2>
          <p>{t.configuracao.texto}</p>
          <div className="c-botoes">
            <a className="c-botao" href="/casa/configuracao">
              {t.configuracao.abrir}
            </a>
          </div>
        </section>
      )}

      {/* The terms and the policy are the hosted service's: MODO=local has neither. */}
      {!local && (
        <div className="c-linha">
          <div className="c-botoes">
            <a className="c-link c-neutro" href="/termos">
              {t.termos}
            </a>
            <a className="c-link c-neutro" href="/privacidade">
              {t.privacidade}
            </a>
            <a className="c-link c-neutro" href={CODIGO_FONTE}>
              {t.codigo}
            </a>
          </div>
          <Sair />
        </div>
      )}

      <div>
        <ApagarDaConta conta={conta} sessao={sessao} />
      </div>
    </>
  );
}

/** "Pode ler para melhorar o produto" (step 22), on or off. */
function Leitura({ sessaoId, ligada, t }: { sessaoId: string; ligada: boolean; t: TextosDaConta['leitura'] }) {
  return (
    <section className="c-cartao">
      <h2>{t.titulo}</h2>
      <p>{ligada ? t.ligada : t.desligada}</p>
      <form action={mudarLeitura.bind(null, sessaoId)} className="c-botoes">
        <input type="hidden" name="leitura" value={ligada ? 'desligar' : 'ligar'} />
        <BotaoEnviar pendente={t.guardando} className="c-botao">
          {ligada ? t.desligar : t.ligar}
        </BotaoEnviar>
      </form>
    </section>
  );
}
