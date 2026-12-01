// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { corpusDaSessao, formatoDaImportacao, type Corpus, type Sessao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { comecarPerguntas, enviarArquivoDoCorpus, enviarCurriculo } from '../acoes';
import { avisoDaEntrevista, TEXTOS_DE_IMPORTAR } from '../_textos/importar';
import { BotaoEnviar } from './botao-enviar';
import { EnvioArquivoDoCorpus } from './envio-arquivo-do-corpus';
import { EnvioCurriculo } from './envio-curriculo';

import './importar.css';

/**
 * The import screen: the form at `consentiu`, the draft Corpus it found at
 * `importou`. Nothing is edited here; the interrogation corrects it. A Corpus
 * file (step 27) is a third door, only here: a session past `consentiu` has a
 * Corpus, and a file never goes over one.
 *
 * The draft is the last screen before the first question, so there the app in
 * English says the interview is in Portuguese (V23). Nothing sent is translated.
 */
export async function Importar({ sessao }: { sessao: Sessao }) {
  const lingua = await linguaAtual();
  const t = TEXTOS_DE_IMPORTAR[lingua];

  if (sessao.estado === 'consentiu') {
    return (
      <>
        <h1>{t.titulo}</h1>
        <p>{t.texto}</p>
        <EnvioCurriculo enviar={enviarCurriculo.bind(null, sessao.id)} />
        <p className="clio-importar-ou">{t.ou}</p>
        <EnvioArquivoDoCorpus enviar={enviarArquivoDoCorpus.bind(null, sessao.id)} />
      </>
    );
  }

  const [corpus, formato] = await Promise.all([corpusDaSessao(sessao.id), formatoDaImportacao(sessao.id)]);
  const doArquivo = formato === 'corpus';
  const aviso = avisoDaEntrevista(lingua);
  const comecar = (
    <form action={comecarPerguntas.bind(null, sessao.id)} className="c-botoes c-empilha">
      <BotaoEnviar pendente={t.rascunho.abrindo} className="c-botao c-primario">
        {doArquivo ? t.rascunho.continuar : t.rascunho.comecar}
      </BotaoEnviar>
    </form>
  );
  return (
    <>
      <h1>{doArquivo ? t.rascunho.chegou : t.rascunho.encontrei(corpus.affiliations.length, corpus.accomplishments.length)}</h1>
      <p>{doArquivo ? t.rascunho.chegouTexto : t.rascunho.texto}</p>
      <Encontrado corpus={corpus} porFora={t.rascunho.porFora} />
      {aviso ? (
        <section className="c-cartao c-centro">
          <img className="c-rosto c-grande" src="/clio/clio-rosto.webp" alt="" width={88} height={88} />
          <h2>{aviso.titulo}</h2>
          <p>{aviso.texto}</p>
          {comecar}
        </section>
      ) : (
        comecar
      )}
    </>
  );
}

function Encontrado({ corpus, porFora }: { corpus: Corpus; porFora: string }) {
  const semLugar = corpus.accomplishments.filter((a) => !a.affiliationId);
  return (
    <div className="clio-importar-rascunho">
      {corpus.affiliations.map((af) => (
        <section key={af.id} className="c-cartao">
          <h2 lang="pt-BR">{af.organizacao}</h2>
          <Subtitulo partes={[af.cargo, af.periodoOriginal]} />
          <Feitos itens={corpus.accomplishments.filter((a) => a.affiliationId === af.id)} />
        </section>
      ))}
      {semLugar.length > 0 && (
        <section className="c-cartao">
          <h2>{porFora}</h2>
          <Feitos itens={semLugar} />
        </section>
      )}
    </div>
  );
}

function Subtitulo({ partes }: { partes: (string | null)[] }) {
  const texto = partes.filter(Boolean).join(' · ');
  return texto ? (
    <p className="c-suave" lang="pt-BR">
      {texto}
    </p>
  ) : null;
}

function Feitos({ itens }: { itens: Corpus['accomplishments'] }) {
  if (itens.length === 0) return null;
  return (
    <ul>
      {itens.map((a) => (
        <li key={a.id} lang="pt-BR">
          {a.enunciado}
        </li>
      ))}
    </ul>
  );
}
