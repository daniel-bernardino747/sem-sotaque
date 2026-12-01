// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CONSENTIMENTO_VAGAS_VERSAO, textoDoConsentimento } from '@/conteudo/consentimento';
import { cotaDeVagas, SEM_LIMITE_DE_VAGAS, type Sessao } from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { colarVaga, responderVagas } from '../acoes';
import { CAMINHO } from '../_menu';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { ColarVaga } from './colar-vaga';
import { dataCurta } from './data-curta';
import { Trechos } from './texto-consentimento';

import './vagas.css';

/**
 * "Achei uma vaga" (`/casa/vagas/nova`): the Vagas consent the first time (and
 * again after a no), the limit once the quarter's quota is used (step 21), or
 * the paste form.
 */
export async function VagaNova({ sessao }: { sessao: Sessao }) {
  if (!sessao.vagasConsentiuEm) {
    return (
      <>
        <TodasAsVagas />
        <Aceite sessaoId={sessao.id} />
      </>
    );
  }

  const [{ usadas, limite, zeraEm }, lingua] = await Promise.all([cotaDeVagas(sessao.id), linguaAtual()]);
  const t = TEXTOS_DAS_VAGAS[lingua].nova;
  const data = zeraEm && dataCurta(zeraEm, lingua);
  if (usadas >= limite) {
    return (
      <>
        <TodasAsVagas />
        <h1>{t.limite(limite)}</h1>
        <p>{[data && t.zeraNaRenovacao(data), t.apagarNaoDevolve].filter(Boolean).join(' ')}</p>
      </>
    );
  }

  return (
    <>
      <TodasAsVagas />
      <h1>{TEXTOS_DAS_VAGAS[lingua].achei}</h1>
      <p>{t.texto}</p>
      <ColarVaga colar={colarVaga.bind(null, sessao.id)} />
      {/* MODO=local has no limit (contaLocal): nothing to count. */}
      {limite < SEM_LIMITE_DE_VAGAS && (
        <p className="c-suave c-pequeno">{[t.restam(limite - usadas), data && t.zera(data)].filter(Boolean).join(' ')}</p>
      )}
    </>
  );
}

/** The way back to the list. */
export async function TodasAsVagas() {
  return (
    <p>
      <a className="c-link" href={CAMINHO.vagas}>
        {TEXTOS_DAS_VAGAS[await linguaAtual()].todas}
      </a>
    </p>
  );
}

/**
 * The Vagas consent, in Portuguese whatever the interface's language: its
 * English is not approved (#35), and nobody accepts in one language what is
 * written in another. So its title and its buttons are in Portuguese too. The
 * words are the file's, unchanged, and Clio's face is never here (V14).
 */
function Aceite({ sessaoId }: { sessaoId: string }) {
  return (
    <section className="clio-vaga-aceite" lang="pt-BR">
      <h1>Antes da primeira vaga</h1>
      <div className="c-cartao">
        {textoDoConsentimento(CONSENTIMENTO_VAGAS_VERSAO).map((paragrafo, i) => (
          <p key={i}>
            <Trechos trechos={paragrafo} />
          </p>
        ))}
      </div>
      <form action={responderVagas.bind(null, sessaoId)} className="c-botoes c-empilha">
        <button type="submit" name="resposta" value="sim" className="c-botao c-primario">
          Aceito, colar a vaga
        </button>
        <button type="submit" name="resposta" value="nao" className="c-botao">
          Agora não
        </button>
      </form>
    </section>
  );
}
