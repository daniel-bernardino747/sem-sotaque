// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { linkDeContato } from '@/app/contato';
import {
  cabecalhoDaSessao,
  geracoesRestantes,
  GERACOES_POR_VAGA,
  versoesEntregues,
  type curriculoEntregue,
  type Geracao,
  type VagaComRequisitos,
} from '@/db';
import { linguaAtual } from '@/lingua/servidor';

import { enviarCabecalhoDaVaga, gerarParaAVaga, tentarDeNovoNaVaga } from '../acoes';
import { TEXTOS_DO_CURRICULO } from '../_textos/curriculo';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { AvisoDoCaminho } from './aviso-do-caminho';
import { BotaoEnviar } from './botao-enviar';
import { FormularioCabecalho } from './cabecalho';
import { ConviteDaConversa } from './convite-da-conversa';
import { dataCurta } from './resultado';

import './curriculo.css';
import './vagas.css';

/** The newest delivered Version of a Vaga's résumé. */
export type CurriculoEntregue = NonNullable<Awaited<ReturnType<typeof curriculoEntregue>>>;

/**
 * A confirmed Vaga's résumé (step 17), in its tab: the header form for someone
 * with no résumé yet, the failure, "Gerar agora", or the newest Version with
 * its PDF, "Gerar de novo" while generations are left, and the older Versions.
 * Until there is one, the conversation's questions come first. The waiting
 * screen is the page's (`/casa/vagas/<id>`). The interview questions are never
 * shown here: they are Premium (P12).
 */
export async function CurriculoDaVaga({
  sessaoId,
  vaga,
  geracao,
  curriculo,
  emAberto,
}: {
  sessaoId: string;
  vaga: VagaComRequisitos;
  /** Its newest generation, which is not running. */
  geracao: Geracao | null;
  /** None after a failure, until "Tentar de novo" goes through. */
  curriculo: CurriculoEntregue | null;
  /** The questions of its conversation still open. */
  emAberto: number;
}) {
  const lingua = await linguaAtual();
  const t = TEXTOS_DAS_VAGAS[lingua].curriculo;
  const geral = TEXTOS_DO_CURRICULO[lingua];

  if (!(await cabecalhoDaSessao(sessaoId))) {
    return (
      <>
        {emAberto > 0 && <ConviteDaConversa vagaId={vaga.id} emAberto={emAberto} principal />}
        <section className="c-cartao">
          <h2>{t.titulo}</h2>
          <p>{t.faltaTopo}</p>
          <FormularioCabecalho enviar={enviarCabecalhoDaVaga.bind(null, vaga.id)} rotulo={t.gerar} principal={emAberto === 0} />
        </section>
      </>
    );
  }

  // Never with Clio's face (V14).
  if (geracao?.erro) {
    return (
      <section className="c-aviso c-alerta">
        <div role="alert" className="clio-vaga-falhou">
          <h2>{t.falhou}</h2>
          <p>{geral.falhou.texto}</p>
          <AvisoDoCaminho erro={geracao.erro} lingua={lingua} />
        </div>
        <form action={tentarDeNovoNaVaga.bind(null, vaga.id)}>
          <BotaoEnviar pendente={geral.falhou.recomecando} className="c-botao">
            {geral.falhou.tentar}
          </BotaoEnviar>
        </form>
      </section>
    );
  }

  const gerar = gerarParaAVaga.bind(null, vaga.id);
  if (!curriculo) {
    return (
      <>
        {emAberto > 0 && <ConviteDaConversa vagaId={vaga.id} emAberto={emAberto} principal />}
        <section className="c-cartao">
          <h2>{t.titulo}</h2>
          <p>{t.gerarDica}</p>
          <form action={gerar} className="c-botoes c-empilha">
            <BotaoEnviar pendente={geral.comecando} className={emAberto > 0 ? 'c-botao' : 'c-botao c-primario'}>
              {t.gerar}
            </BotaoEnviar>
          </form>
        </section>
      </>
    );
  }

  const [restantes, versoes] = await Promise.all([geracoesRestantes(sessaoId, vaga.id), versoesEntregues(sessaoId, vaga.id)]);
  const anteriores = versoes.filter((v) => v.versao !== curriculo.versao);
  const pdf = (versao: number) => `/casa/vagas/${vaga.id}/pdf?v=${versao}`;

  return (
    <>
      <div className="c-linha">
        <div className="c-botoes">
          <a href={`${pdf(curriculo.versao)}&baixar=1`} download="resume.pdf" className="c-botao c-primario">
            {geral.baixar}
          </a>
          <a href={pdf(curriculo.versao)} target="_blank" rel="noopener" className="c-botao">
            {geral.abrir}
          </a>
        </div>
        <span className="c-suave c-pequeno">{t.versaoDe(curriculo.versao, GERACOES_POR_VAGA)}</span>
      </div>

      <div className="clio-vaga-pdf">
        <object data={pdf(curriculo.versao)} type="application/pdf" aria-label={t.pdf}>
          <p>
            {t.semVisor}{' '}
            <a className="c-link" href={pdf(curriculo.versao)}>
              {geral.abrir}
            </a>
          </p>
        </object>
      </div>

      {restantes > 0 ? (
        <div className="c-linha">
          <form action={gerar}>
            <BotaoEnviar pendente={geral.comecando} className="c-botao">
              {geral.gerarDeNovo}
            </BotaoEnviar>
          </form>
          <p className="c-suave c-pequeno">{t.restam(restantes)}</p>
        </div>
      ) : (
        <section className="c-cartao">
          <p>{t.limite(GERACOES_POR_VAGA)}</p>
          <div className="c-botoes c-empilha">
            {/* For Daniel, who reads it in Portuguese. */}
            <a
              href={linkDeContato('Oi, Daniel! Cheguei no limite de currículos para uma vaga na Clio e queria gerar mais um.')}
              className="c-botao"
            >
              {t.chamar}
            </a>
          </div>
        </section>
      )}

      {anteriores.length > 0 && (
        <section className="c-cartao" aria-labelledby="versoes-da-vaga">
          <h2 id="versoes-da-vaga">{geral.versoes}</h2>
          <ul className="clio-curriculo-versoes">
            {anteriores.map((v) => (
              <li key={v.versao}>
                <a className="c-link" href={pdf(v.versao)} target="_blank" rel="noopener">
                  {geral.versao(v.versao, dataCurta(v.terminadaEm, lingua))}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
