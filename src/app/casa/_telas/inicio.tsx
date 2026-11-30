// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { AVISO_DO_NOME, mostraAvisoDoNome } from '@/app/nome';
import { cobertura as coberturaDoCorpus, emRetomada, estadoDoPlano, filaAberta } from '@/avaliador';
import { AVISO_DA_POLITICA, mostraAvisoDaPolitica } from '@/conteudo/consentimento';
import { corpusDaSessao, vagasAbertas, vagasDaSessao, type Corpus, type Sessao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';
import { modo } from '@/modo';
import { proximoPasso, type Passo } from '@/sessao/proximo-passo';

import { contarAlgo, continuarConversa } from '../acoes';
import { CAMINHO } from '../_menu';
import { TEXTOS_DO_INICIO } from '../_textos/inicio';
import { BotaoEnviar } from './botao-enviar';
import { ListaDeVagas } from './lista-de-vagas';

/** Where each step leads: plain links, which call no action (V6). */
const DESTINO: Record<Passo, string> = {
  comecar: CAMINHO.conversa,
  continuar: CAMINHO.conversa,
  curriculo: CAMINHO.curriculo,
  vaga: '/casa/vagas/nova',
};

const VAGAS_RECENTES = 3;

/** How many things the conversation can go back to: the open queue once it ended, the drafts before. */
function quantasAbertas(corpus: Corpus, terminou: boolean): number {
  if (terminou) return filaAberta(corpus).length;
  return corpus.accomplishments.filter((a) => !a.pulado && a.metrics.length === 0).length;
}

/**
 * Início (`/casa`, V2): what to do now, the coverage and the recent Vagas.
 * Opening it writes nothing and starts nothing (V6), so it asks
 * `vagasAbertas`, never `vagasLiberadas`.
 */
export async function Inicio({ sessao }: { sessao: Sessao }) {
  const [corpus, plano, abertas, vagas, lingua] = await Promise.all([
    corpusDaSessao(sessao.id),
    estadoDoPlano(sessao.id),
    vagasAbertas(sessao.id),
    vagasDaSessao(sessao.id),
    linguaAtual(),
  ]);
  const t = TEXTOS_DO_INICIO[lingua];
  const { estado } = sessao;
  const terminou = emRetomada(estado);
  const emAberto = quantasAbertas(corpus, terminou);
  // The interrogation leaves its last subject in the plan. As in `retomar`, only these are
  // still open by themselves; a record still open is already counted.
  const comPergunta = plano?.assunto?.tipo === 'novo' || plano?.assunto?.tipo === 'anotacao';
  const { passo, tambem } = proximoPasso({ estado, vagasAbertas: abertas, emAberto: emAberto > 0 || comPergunta });
  // Before the first checkpoint there is no plan: an imported Corpus file (step 27) already has its coverage.
  const coberto = plano?.cobertura ?? coberturaDoCorpus(corpus);

  return (
    <>
      <Avisos sessao={sessao} />
      <h1>{t.titulo}</h1>

      <section className="c-cartao">
        {passo === 'comecar' ? (
          <img className="c-rosto" src="/clio/clio-rosto.webp" alt="" width={44} height={44} />
        ) : (
          <span className="c-suave c-pequeno">{t.agora}</span>
        )}
        <h2>{t.passos[passo].titulo}</h2>
        <p>{t.passos[passo].texto}</p>
        <div className="c-botoes c-empilha">
          <a className="c-botao c-primario" href={DESTINO[passo]}>
            {t.passos[passo].botao}
          </a>
          {tambem && (
            <a className="c-botao" href={DESTINO[tambem]}>
              {t.passos[tambem].botao}
            </a>
          )}
        </div>
        {[passo, tambem].includes('continuar') && emAberto > 0 && (
          <p className="c-suave c-pequeno">{t.abertas(emAberto)}</p>
        )}
        {/* Here too while a question is open, when the Conversa does not offer it. */}
        {['interrogando', 'pronto', 'encerrado'].includes(estado) && (
          <div className="c-botoes">
            {terminou && emAberto > 0 && <AteAConversaParada />}
            <form action={contarAlgo}>
              <BotaoEnviar pendente={t.abrindo} className="c-link">
                {t.contarNovo}
              </BotaoEnviar>
            </form>
          </div>
        )}
      </section>

      <section className="c-cartao">
        <div className="c-linha">
          <h2>{t.cobertura}</h2>
          <strong>{`${coberto}%`}</strong>
        </div>
        <div className="c-barra" aria-hidden="true">
          <span style={{ width: `${coberto}%` }} />
        </div>
        <p className="c-suave c-pequeno">{t.coberturaDica}</p>
      </section>

      {vagas.length > 0 && (
        <>
          <div className="c-linha">
            <h2>{t.recentes}</h2>
            <a className="c-link" href={CAMINHO.vagas}>
              {t.verTodas}
            </a>
          </div>
          <ListaDeVagas vagas={vagas.slice(0, VAGAS_RECENTES)} />
        </>
      )}
    </>
  );
}

/**
 * Temporary: until #29, the link to an ended conversation comes back here, or
 * shows the subject it ended on: only this reopens the queue. Delete it, its
 * text and its test once #29 is in.
 */
async function AteAConversaParada() {
  const t = TEXTOS_DO_INICIO[await linguaAtual()];
  return (
    <form action={continuarConversa}>
      <BotaoEnviar pendente={t.abrindo} className="c-link">
        {t.voltarAoAberto}
      </BotaoEnviar>
    </form>
  );
}

/**
 * The new name and the new policy, each until its date. MODO=local has neither
 * (it has no policy). Their English is not approved, so they stay in Portuguese (#35).
 */
function Avisos({ sessao }: { sessao: Sessao }) {
  if (modo() === 'local') return null;
  return (
    <>
      {mostraAvisoDoNome(sessao.createdAt) && (
        <div className="c-aviso" role="note" lang="pt-BR">
          <p>{AVISO_DO_NOME}</p>
        </div>
      )}
      {mostraAvisoDaPolitica(sessao.textoConsentimentoVersao) && (
        <div className="c-aviso" role="note" lang="pt-BR">
          <p>{AVISO_DA_POLITICA}</p>
          <a className="c-link" href="/privacidade">
            Ler a política
          </a>
        </div>
      )}
    </>
  );
}
