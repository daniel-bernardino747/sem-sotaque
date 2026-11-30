// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { linkDeContato } from '@/app/contato';
import {
  cabecalhoDaSessao,
  type curriculoEntregue,
  geracoesRestantes,
  GERACOES_POR_VAGA,
  versoesEntregues,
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
import { ConversaDaVaga } from './conversa-da-vaga';
import { dataCurta } from './resultado';

import './curriculo.css';

/** The newest delivered Version of a Vaga's résumé. */
export type CurriculoEntregue = NonNullable<Awaited<ReturnType<typeof curriculoEntregue>>>;

/**
 * A confirmed Vaga's résumé (step 17), under its checklist: the header form
 * for someone with no résumé yet, "Gerar agora", the failure, or the newest
 * Version with its PDF, its map and the older Versions, and "Gerar de novo"
 * while generations are left. The waiting screen is the page's (`/vagas/<id>`).
 * The interview questions are never shown here: they are Premium (P12).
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
  const maisGeracoes = linkDeContato('Oi, Daniel! Cheguei no limite de currículos para uma vaga na Clio e queria gerar mais um.');
  const [cabecalho, restantes] = await Promise.all([
    cabecalhoDaSessao(sessaoId),
    geracoesRestantes(sessaoId, vaga.id),
  ]);
  const gerar = gerarParaAVaga.bind(null, sessaoId, vaga.id);

  if (!cabecalho) {
    return (
      <>
        {emAberto > 0 && <ConversaDaVaga vagaId={vaga.id} emAberto={emAberto} />}
        <section className="c-cartao">
          <h2>{t.titulo}</h2>
          <p>{t.faltaTopo}</p>
          <FormularioCabecalho enviar={enviarCabecalhoDaVaga.bind(null, vaga.id)} rotulo={t.gerar} visual="novo" />
        </section>
      </>
    );
  }

  if (geracao?.erro) {
    return (
      <section className="curriculo-da-vaga" aria-labelledby="curriculo-da-vaga">
        <h2 id="curriculo-da-vaga">Não consegui terminar o currículo desta vaga</h2>
        <p>Algo deu errado do meu lado, não do seu. Tudo o que você me contou está guardado.</p>
        <AvisoDoCaminho erro={geracao.erro} />
        <form action={tentarDeNovoNaVaga.bind(null, sessaoId, vaga.id)} className="seguir">
          <BotaoEnviar pendente="Recomeçando…" className="primario">
            Tentar de novo
          </BotaoEnviar>
        </form>
      </section>
    );
  }

  if (!curriculo) {
    return (
      <>
        {emAberto > 0 && <ConversaDaVaga vagaId={vaga.id} emAberto={emAberto} principal />}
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

  const pdf = `/casa/vagas/${vaga.id}/pdf?v=${curriculo.versao}`;
  const anteriores = (await versoesEntregues(sessaoId, vaga.id)).filter((v) => v.versao !== curriculo.versao);

  return (
    <section className="curriculo-da-vaga" aria-labelledby="curriculo-da-vaga">
      <h2 id="curriculo-da-vaga">O currículo para esta vaga</h2>
      <div className="pdf">
        <object data={pdf} type="application/pdf" aria-label="O currículo para esta vaga, em PDF">
          <p>
            Este navegador não mostra o PDF aqui. <a href={pdf}>Abrir o PDF</a>
          </p>
        </object>
      </div>
      <div className="botoes-pdf">
        <a href={pdf} target="_blank" rel="noopener" className="botao abrir-pdf">
          Abrir o PDF
        </a>
        <a href={`${pdf}&baixar=1`} download="resume.pdf" className="botao primario">
          Baixar o PDF
        </a>
      </div>

      {restantes > 0 ? (
        <div className="gerar-de-novo">
          <form action={gerar}>
            <BotaoEnviar pendente="Começando…" className="vazado">
              Gerar de novo
            </BotaoEnviar>
          </form>
          <p className="dica">
            {restantes === 1 ? 'Dá para gerar mais uma vez para esta vaga.' : `Dá para gerar mais ${restantes} vezes para esta vaga.`}
          </p>
        </div>
      ) : (
        <div className="gerar-de-novo">
          <p>
            Você já gerou {GERACOES_POR_VAGA} currículos para esta vaga, o limite deste teste. Se precisar de outro, me
            chame no WhatsApp.
          </p>
          <a href={maisGeracoes} className="botao">
            Chamar o Daniel no WhatsApp
          </a>
        </div>
      )}

      {anteriores.length > 0 && (
        <section className="versoes" aria-labelledby="versoes-da-vaga">
          <h3 id="versoes-da-vaga">Versões anteriores</h3>
          <ul>
            {anteriores.map((v) => (
              <li key={v.versao}>
                Versão {v.versao}, de {dataCurta(v.terminadaEm)} —{' '}
                <a href={`/casa/vagas/${vaga.id}/pdf?v=${v.versao}`} target="_blank" rel="noopener">
                  Abrir o PDF
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
