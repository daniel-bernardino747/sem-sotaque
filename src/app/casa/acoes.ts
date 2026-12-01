// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use server';

import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';

import { LIMITE_ARQUIVO } from '@/arquivo-do-corpus';
import { COOKIE_CONTA } from '@/conta/acesso';
import { ehDaPagina } from '@/conta/pagina';
import { cancelarAntesDeApagar } from '@/assinatura/cancelar';
import { cobranca } from '@/assinatura/stripe';
import { entradaAtual, sessaoAtual, sessaoComAcesso } from '@/conta/servidor';
import {
  aceitarConsentimentoCompleto,
  apagarSessao,
  assinaturaDaConta,
  apagarVaga as esvaziarVaga,
  confirmarVaga as gravarConfirmacao,
  criarVaga,
  definirLeitura,
  ErroArquivoDoCorpus,
  ErroCorpusNaoVazio,
  ErroEstadoSessao,
  gravarCabecalho,
  gravarConfiguracao,
  gravarOpiniao,
  importarCorpusDeArquivo,
  iniciarInterrogatorio,
  reaceitarConsentimento as gravarReaceite,
  registrarAbertura,
  registrarConsentimento,
  registrarIndicacoes,
  responderConsentimentoVagas,
  sair,
  situacao,
  vagaDaSessao,
  vagasLiberadas,
  type Sessao,
} from '@/db';
import { emRetomada } from '@/avaliador';
import { CONSENTIMENTO_VERSAO, REACEITE_VERSAO } from '@/conteudo/consentimento';
import { anotarAtrito, registrarErro } from '@/erros';
import { ErroImport, importarCurriculo, type EntradaImport } from '@/import';
import { lerCabecalho, type ErroDoCabecalho } from '@/geracao/cabecalho';
import { garantirGeracao, novaGeracao } from '@/geracao/segundo-plano';
import { abrirDaVaga, reabrirConversa } from '@/interrogatorio/fim';
import { emSerie } from '@/interrogatorio/trava';
import { lerIndicacoes, lerOpiniao, type ErroDoFim, type Lido } from '@/sessao/fechamento';
import { versaoMostrada } from '@/sessao/texto-mostrado';
import { antesDaCasa } from '@/sessao/tela';
import { encerrarInterrogatorio } from '@/interrogatorio/turno';
import { garantirLeitura } from '@/vaga';
import { lerConfirmacao, lerVagaColada, type ErroDaVaga } from '@/vaga/entrada';
import { CAMINHOS_MODELO, type CaminhoModelo } from '@/db/schema';
import { escolhaPermitida, statusDosCaminhos } from '@/llm/disponibilidade';
import { modo } from '@/modo';
import type { ErroDaConfiguracao } from './_textos/configuracao';
import type { ErroDoArquivo, ErroDoEnvio } from './_textos/importar';

/**
 * The signed-in session of an action, read again on each call (an action is a
 * public endpoint; it never trusts a session id from the page). Signed out, or
 * with the data erased, goes to `/entrar`; without a subscription, to the home
 * and its paywall (step 21). Erasing the account and signing out need no
 * subscription. On its own, only for answering a consent and for erasing a
 * Vaga: the other actions use `sessaoDaAcao`.
 *
 * An action is for the session its page was made for: `daPagina`, its first
 * argument, which the server component binds. For any other session it goes to
 * the home and does nothing. The actions without it say why.
 */
async function sessaoAssinada(daPagina: string): Promise<Sessao> {
  const sessao = await sessaoComAcesso();
  if (sessao === 'sem_conta') redirect('/entrar');
  if (sessao === 'sem_acesso' || !ehDaPagina(sessao, daPagina)) redirect('/casa');
  return sessao;
}

/** The same, past the consents too: with one to answer, the home asks for it, as it does for the screens. */
async function sessaoDaAcao(daPagina: string): Promise<Sessao> {
  const sessao = await sessaoAssinada(daPagina);
  if (antesDaCasa(sessao)) redirect('/casa');
  return sessao;
}

/**
 * The person has the page open in a browser. Called from the page after it
 * loads, not while rendering it, so a link preview (WhatsApp fetches the link
 * to draw one) does not count as the person opening it.
 */
export async function abriuOLink(daPagina: string): Promise<void> {
  // Called from an effect: signed out, or for another session, it records nothing and sends nowhere.
  const sessao = await sessaoAtual();
  if (sessao && ehDaPagina(sessao, daPagina)) await registrarAbertura(sessao.id);
}

/** "Sair": this browser's sign-in ends, on the server too. Always allowed, from any page: no `daPagina`. */
export async function sairDaConta(): Promise<void> {
  const jar = await cookies();
  const acesso = jar.get(COOKIE_CONTA)?.value;
  if (acesso) await sair(acesso);
  jar.delete({ name: COOKIE_CONTA, path: '/' });
  redirect('/entrar');
}

// ---- a assinatura (passo 21) --------------------------------------------------

export interface EstadoAssinar {
  erro: boolean;
}

/**
 * "Assinar": a Checkout Session for the account, and off to Stripe. An
 * account with a live subscription (a failed payment too: that is fixed in
 * the portal) never gets a second one. After one ended, the same Stripe
 * customer keeps the billing history in one place.
 */
export async function assinar(daPagina: string, _anterior: EstadoAssinar, _form: FormData): Promise<EstadoAssinar> {
  const entrada = await entradaAtual();
  if (!entrada) redirect('/entrar');
  if (modo() === 'local' || !ehDaPagina(entrada.sessao, daPagina)) redirect('/casa');
  const assinatura = await assinaturaDaConta(entrada.conta.id);
  if (situacao(assinatura) !== 'sem') redirect('/casa');
  let url: string;
  try {
    url = await cobranca().checkout({
      contaId: entrada.conta.id,
      email: entrada.conta.email,
      cliente: assinatura?.stripeCustomerId ?? null,
    });
  } catch (erro) {
    await registrarErro({ origem: 'servidor', onde: 'checkout', erro, sessaoId: entrada.sessao?.id, log: 'assinar: the checkout session failed' });
    return { erro: true };
  }
  redirect(url);
}

/** "Gerenciar assinatura": the Customer Portal (card, cancel, invoices), where Stripe does it all. */
export async function gerirAssinatura(daPagina: string): Promise<void> {
  const entrada = await entradaAtual();
  if (!entrada) redirect('/entrar');
  if (modo() === 'local' || !ehDaPagina(entrada.sessao, daPagina)) redirect('/casa');
  const assinatura = await assinaturaDaConta(entrada.conta.id);
  if (!assinatura) redirect('/casa');
  redirect(await cobranca().portal(assinatura.stripeCustomerId));
}

/**
 * The version of `texto` that the form's screen showed this session. When
 * `versaoMostrada` has none, nothing is recorded: the text shows again, and
 * the page says why.
 */
function versaoDoForm(sessao: Sessao, texto: string, form: FormData): string {
  const versao = versaoMostrada(sessao.id, texto, form.get('selo'));
  if (!versao) redirect('/casa?aceite=de-novo');
  return versao;
}

/**
 * The consent form: without the box ticked nothing changes and the page shows
 * again. "Pode ler" is its own box (step 22), never required.
 */
export async function aceitarConsentimento(daPagina: string, form: FormData): Promise<void> {
  const sessao = await sessaoAssinada(daPagina);
  if (form.get('aceito') === 'sim') {
    await registrarConsentimento(sessao.id, versaoDoForm(sessao, CONSENTIMENTO_VERSAO, form), form.get('pode_ler') === 'sim');
  }
  redirect('/casa');
}

/** The whole consent, for who subscribed after the free round (step 30). Without the box ticked the page shows again. */
export async function aceitarTudo(daPagina: string, form: FormData): Promise<void> {
  const sessao = await sessaoAssinada(daPagina);
  if (form.get('aceito') === 'sim') await aceitarConsentimentoCompleto(sessao.id, versaoDoForm(sessao, CONSENTIMENTO_VERSAO, form));
  redirect('/casa');
}

/** Consent v2 shown again to a v1 session mid-interrogation: yes or no, and the chat goes on. */
export async function reaceitarConsentimento(daPagina: string, form: FormData): Promise<void> {
  const sessao = await sessaoAssinada(daPagina);
  const resposta = form.get('resposta');
  if (resposta === 'sim' || resposta === 'nao') {
    await gravarReaceite(sessao.id, versaoDoForm(sessao, REACEITE_VERSAO, form), resposta === 'sim');
  }
  redirect('/casa');
}

/**
 * "Pode ler" / "Não quero mais" at the Conta (step 22): the
 * reading opt-in on or off. The panel reads it on every request, so it takes
 * effect at once. Like erasing, it needs no subscription: a lapsed one still
 * decides who reads. With a consent to answer, it only turns off.
 */
export async function mudarLeitura(daPagina: string, form: FormData): Promise<void> {
  const sessao = (await entradaAtual())?.sessao;
  if (!sessao) redirect('/entrar');
  if (!ehDaPagina(sessao, daPagina)) redirect('/casa');
  const leitura = form.get('leitura');
  if (leitura === 'desligar' || (leitura === 'ligar' && !antesDaCasa(sessao))) {
    await definirLeitura(sessao.id, leitura === 'ligar');
  }
  redirect('/casa/conta');
}

export interface EstadoApagar {
  erro: boolean;
}

/**
 * "Apagar meus dados", after the second confirmation: the subscription is
 * canceled at Stripe (step 21), then the session, the account and every
 * sign-in of it go (step 20), and the browser shows the erased page. If
 * Stripe fails, nothing is erased and the form says so. No subscription is
 * needed to erase.
 */
export async function apagarDados(daPagina: string, _anterior: EstadoApagar, _form: FormData): Promise<EstadoApagar> {
  const entrada = await entradaAtual();
  const sessao = entrada?.sessao;
  if (!entrada || !sessao) redirect('/entrar');
  if (!ehDaPagina(sessao, daPagina)) redirect('/casa');
  try {
    await cancelarAntesDeApagar(entrada.conta.id);
  } catch (erro) {
    await registrarErro({ origem: 'servidor', onde: 'cancelar_assinatura', erro, sessaoId: sessao.id, log: 'apagar: canceling the subscription failed' });
    return { erro: true };
  }
  await apagarSessao(sessao.id);
  (await cookies()).delete({ name: COOKIE_CONTA, path: '/' });
  redirect('/apagado');
}

export interface EstadoEnvio {
  erro: ErroDoEnvio | null;
  /** What was pasted, for when the form has no JavaScript to keep it (`useEnvio`). */
  texto: string;
}

/**
 * The import form: a PDF or pasted text. A problem with what was sent comes
 * back as a code, which the form puts in words; success moves the session to `importou` and
 * the conversation shows the result.
 */
export async function enviarCurriculo(
  daPagina: string,
  _anterior: EstadoEnvio,
  form: FormData,
): Promise<EstadoEnvio> {
  const sessao = await sessaoDaAcao(daPagina);
  if (sessao.estado !== 'consentiu') redirect('/casa/conversa');

  const texto = form.get('texto');
  const colado = typeof texto === 'string' ? texto : '';
  const falhou = (erro: ErroDoEnvio): EstadoEnvio => ({ erro, texto: colado });

  const arquivo = form.get('pdf');
  let entrada: EntradaImport;
  if (arquivo instanceof File && arquivo.size > 0) {
    entrada = { formato: 'pdf', pdf: Buffer.from(await arquivo.arrayBuffer()) };
  } else if (colado.trim()) {
    entrada = { formato: 'texto', texto: colado };
  } else {
    return falhou('vazio');
  }

  try {
    await importarCurriculo(sessao.id, entrada);
  } catch (erro) {
    if (!(erro instanceof ErroEstadoSessao)) {
      // A file it cannot read is recorded too: it is where people get stuck (step 26).
      await registrarErro({ origem: 'servidor', onde: 'import', erro, sessaoId: sessao.id, log: `import failed for session ${sessao.id}:` });
      if (!(erro instanceof ErroImport)) return falhou('leitura');
      return falhou(erro.codigo === 'longo' && entrada.formato === 'pdf' ? 'pdf_longo' : erro.codigo);
    }
  }
  redirect('/casa/conversa');
}

export interface EstadoArquivo {
  erro: ErroDoArquivo | null;
  /** Why a `recusado` file did not pass the check, in Portuguese. */
  razao: string | null;
}

/**
 * "Tenho um arquivo da Clio" (step 27): a Corpus file into the empty
 * Corpus, behind the subscription like the PDF. A file that does not pass the
 * check comes back with the reason; nothing is written. A session that already
 * has a Corpus never sees the form: a stale tab goes to the conversation.
 */
export async function enviarArquivoDoCorpus(daPagina: string, _anterior: EstadoArquivo, form: FormData): Promise<EstadoArquivo> {
  const sessao = await sessaoDaAcao(daPagina);
  if (sessao.estado !== 'consentiu') redirect('/casa/conversa');

  const arquivo = form.get('corpus');
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: 'vazio', razao: null };
  if (arquivo.size > LIMITE_ARQUIVO) return { erro: 'grande_demais', razao: null };

  try {
    await importarCorpusDeArquivo(sessao.id, await arquivo.text());
  } catch (erro) {
    if (!(erro instanceof ErroEstadoSessao || erro instanceof ErroCorpusNaoVazio)) {
      // A refused file is recorded too, by its class only: it is where people get stuck (step 26).
      await registrarErro({ origem: 'servidor', onde: 'import', erro, sessaoId: sessao.id, log: `corpus file import failed for session ${sessao.id}:` });
      return erro instanceof ErroArquivoDoCorpus ? { erro: 'recusado', razao: erro.message } : { erro: 'importacao', razao: null };
    }
  }
  redirect('/casa/conversa');
}

/** "Começar as perguntas" on the import result. */
export async function comecarPerguntas(daPagina: string): Promise<void> {
  const sessao = await sessaoDaAcao(daPagina);
  await iniciarInterrogatorio(sessao.id);
  redirect('/casa/conversa');
}

/**
 * "Terminei" on the chat, after the page has said how many things are still
 * open: the interrogation ends as it is and the page moves on to the résumé.
 * In a retomada nothing ends: the person goes back home.
 */
export async function terminar(daPagina: string): Promise<void> {
  const sessao = await sessaoDaAcao(daPagina);
  if (sessao.estado === 'interrogando') {
    // After a turn in flight, so nothing writes to the Corpus once it has ended.
    const { id } = sessao;
    await emSerie(id, () => encerrarInterrogatorio(id, 'pessoa'));
    redirect('/casa/curriculo');
  }
  redirect('/casa');
}

/** How far the conversation was on the screen that says it ended (`ConversaParada`). Início does not send it. */
function vistaDo(form: FormData): number | null {
  const vista = form.get('vista');
  return vista === null ? null : Number(vista);
}

/**
 * "Continuar a conversa" once it ended: a retomada (the open queue, the offer
 * to stop allowed again). An open conversation just goes on.
 */
export async function continuarConversa(daPagina: string, form: FormData): Promise<void> {
  const { id } = await sessaoDaAcao(daPagina);
  await reabrirConversa(id, 'continuar', vistaDo(form));
  redirect('/casa/conversa');
}

/** "Contar algo novo", there and on Início: a subject for a record that is not there yet, in front of the queue. */
export async function contarAlgo(daPagina: string, form: FormData): Promise<void> {
  const { id } = await sessaoDaAcao(daPagina);
  await reabrirConversa(id, 'novo', vistaDo(form));
  redirect('/casa/conversa');
}

export interface EstadoCabecalho {
  erro: ErroDoCabecalho | null;
  /** What was typed, so an error does not cost the person the form. */
  valores: Record<string, string>;
}

/**
 * The header form on the résumé page, before the first generation and to
 * change it after that: saved, then a new Version starts in the background
 * and the page shows the waiting screen. Only once the interrogation has ended.
 */
export async function enviarCabecalho(daPagina: string, _anterior: EstadoCabecalho, form: FormData): Promise<EstadoCabecalho> {
  const sessao = await sessaoDaAcao(daPagina);
  if (!emRetomada(sessao.estado)) redirect('/casa');
  const lido = lerCabecalho(form);
  if (!lido.ok) {
    const valores = Object.fromEntries(['nome', 'email', 'linkedin', 'github', 'local'].map((k) => [k, String(form.get(k) ?? '')]));
    return { erro: lido.erro, valores };
  }
  if (await gravarCabecalho(sessao.id, lido.cabecalho)) {
    // A second send while the first run goes on starts nothing new.
    if (!(await novaGeracao(sessao.id))) await garantirGeracao(sessao.id);
  }
  redirect('/casa/curriculo');
}

/** "Gerar de novo", on the résumé page: a new Version with the header already given. */
export async function gerarDeNovo(daPagina: string): Promise<void> {
  const sessao = await sessaoDaAcao(daPagina);
  if (emRetomada(sessao.estado)) await novaGeracao(sessao.id);
  redirect('/casa/curriculo');
}

/** "Tentar de novo" after a generation failed: the same Version runs again. */
export async function tentarDeNovo(daPagina: string): Promise<void> {
  const sessao = await sessaoDaAcao(daPagina);
  await anotarAtrito(sessao.id, 'tentou_de_novo', { onde: 'resultado' });
  await garantirGeracao(sessao.id, { deNovo: true });
  redirect('/casa/curriculo');
}

// ---- o fim da sessão (passo 07) ----------------------------------------------

export interface EstadoFim {
  erro: ErroDoFim | null;
  /** How many times this form went through on this page (the screen thanks from the first). */
  enviados: number;
  /** What was typed, so an error does not cost the person the form (React resets it). */
  valores: Record<string, string[]>;
}

const valoresDo = (form: FormData): EstadoFim['valores'] => {
  const valores: EstadoFim['valores'] = {};
  for (const k of new Set(form.keys())) {
    if (!k.startsWith('$')) valores[k] = form.getAll(k).map(String); // `$…` are React's own fields
  }
  return valores;
};

/**
 * One form at the end: read it, write it, and stay on the page (no redirect,
 * so a long screen does not jump back to the top). Only once the résumé was
 * delivered; the first one sent closes the session (`encerrado`).
 */
async function enviarFim<T>(
  daPagina: string,
  anterior: EstadoFim,
  form: FormData,
  ler: (form: FormData) => Lido<T, ErroDoFim>,
  gravar: (sessaoId: string, dados: T) => Promise<boolean>,
): Promise<EstadoFim> {
  const sessao = await sessaoDaAcao(daPagina);
  const lido = ler(form);
  if (!lido.ok) return { ...anterior, erro: lido.erro, valores: valoresDo(form) };
  if (!(await gravar(sessao.id, lido.dados))) redirect('/casa/curriculo');
  return { erro: null, enviados: anterior.enviados + 1, valores: {} };
}

/** "Conhece outro dev…": names and contacts. Daniel makes their tokens with `--indicado-por`. */
export async function enviarIndicacoes(daPagina: string, anterior: EstadoFim, form: FormData): Promise<EstadoFim> {
  return enviarFim(daPagina, anterior, form, lerIndicacoes, registrarIndicacoes);
}

/** The testimonial (with its own consent) and "algo deu errado?". */
export async function enviarOpiniao(daPagina: string, anterior: EstadoFim, form: FormData): Promise<EstadoFim> {
  return enviarFim(daPagina, anterior, form, lerOpiniao, gravarOpiniao);
}

// ---- as vagas (passo 15) ------------------------------------------------------

/** The Vagas consent, asked at "Achei uma vaga": yes goes on to paste the posting, no goes back to the list. */
export async function responderVagas(daPagina: string, form: FormData): Promise<void> {
  const sessao = await sessaoDaAcao(daPagina);
  const resposta = form.get('resposta');
  if (resposta === 'sim' || resposta === 'nao') {
    await responderConsentimentoVagas(sessao.id, resposta === 'sim');
    if (resposta === 'sim') redirect('/casa/vagas/nova');
  }
  redirect('/casa/vagas');
}

export interface EstadoVaga {
  erro: ErroDaVaga | null;
  /** What was typed, so an error does not cost the person their paste. */
  valores: Record<string, string>;
}

/**
 * "Ler a vaga": the Vaga is created (the limit and the consent are checked in
 * the same transaction) and its reading starts in the background; the Vaga's
 * page waits for it.
 */
export async function colarVaga(daPagina: string, _anterior: EstadoVaga, form: FormData): Promise<EstadoVaga> {
  const sessao = await sessaoDaAcao(daPagina);
  if (!(await vagasLiberadas(sessao.id))) redirect('/casa/vagas');
  const lido = lerVagaColada(form);
  if (!lido.ok) {
    const valores = Object.fromEntries(['texto', 'empresa', 'cargo', 'link'].map((k) => [k, String(form.get(k) ?? '')]));
    return { erro: lido.erro, valores };
  }
  const criacao = await criarVaga(sessao.id, lido.dados);
  // At the limit or without the consent, the page shows which.
  if (criacao.tipo !== 'criada') redirect('/casa/vagas/nova');
  await garantirLeitura(sessao.id, criacao.vaga.id);
  redirect(`/casa/vagas/${criacao.vaga.id}`);
}

/** "Tentar de novo" after the reading failed. */
export async function lerDeNovo(daPagina: string, vagaId: string): Promise<void> {
  const sessao = await sessaoDaAcao(daPagina);
  await anotarAtrito(sessao.id, 'tentou_de_novo', { onde: 'vaga' });
  await garantirLeitura(sessao.id, vagaId, { deNovo: true });
  redirect(`/casa/vagas/${vagaId}`);
}

/** Company and role confirmed, the gaps marked: saved, and the page shows them as they are now. */
export async function confirmarVaga(daPagina: string, vagaId: string, _anterior: EstadoVaga, form: FormData): Promise<EstadoVaga> {
  const sessao = await sessaoDaAcao(daPagina);
  const lido = lerConfirmacao(form);
  if (!lido.ok) {
    // The gaps too: one that came back unmarked would count as "não usei".
    const campos = [...form.keys()].filter((k) => k === 'empresa' || k === 'cargo' || k.startsWith('lacuna-'));
    return { erro: lido.erro, valores: Object.fromEntries(campos.map((k) => [k, String(form.get(k))])) };
  }
  await gravarConfirmacao(sessao.id, vagaId, lido.dados);
  redirect(`/casa/vagas/${vagaId}?salvo=1`);
}

/** "Apagar esta vaga", after the second confirmation. After a turn of its conversation in flight, so nothing of it is written after. */
export async function apagarVaga(daPagina: string, vagaId: string): Promise<void> {
  const { id } = await sessaoAssinada(daPagina);
  await emSerie(id, () => esvaziarVaga(id, vagaId));
  redirect('/casa/vagas');
}

/**
 * "Gerar agora" and "Gerar de novo" on a confirmed Vaga (step 17): a new
 * Version of its résumé in the background, while it has generations left.
 * Another account's Vaga starts nothing (`criarGeracao` checks it).
 */
export async function gerarParaAVaga(daPagina: string, vagaId: string): Promise<void> {
  const sessao = await sessaoDaAcao(daPagina);
  await novaGeracao(sessao.id, vagaId);
  redirect(`/casa/vagas/${vagaId}`);
}

/** The header form on a Vaga, for someone with no résumé yet: saved, then the Vaga's first Version starts. */
export async function enviarCabecalhoDaVaga(daPagina: string, vagaId: string, _anterior: EstadoCabecalho, form: FormData): Promise<EstadoCabecalho> {
  const sessao = await sessaoDaAcao(daPagina);
  const lido = lerCabecalho(form);
  if (!lido.ok) {
    const valores = Object.fromEntries(['nome', 'email', 'linkedin', 'github', 'local'].map((k) => [k, String(form.get(k) ?? '')]));
    return { erro: lido.erro, valores };
  }
  if (await gravarCabecalho(sessao.id, lido.cabecalho)) await novaGeracao(sessao.id, vagaId);
  redirect(`/casa/vagas/${vagaId}`);
}

/** "Tentar de novo" after a Vaga's generation failed: the same Version runs again. */
export async function tentarDeNovoNaVaga(daPagina: string, vagaId: string): Promise<void> {
  const sessao = await sessaoDaAcao(daPagina);
  await anotarAtrito(sessao.id, 'tentou_de_novo', { onde: 'curriculo_da_vaga' });
  if (await vagaDaSessao(sessao.id, vagaId)) {
    await garantirGeracao(sessao.id, { deNovo: true, vagaId });
  }
  redirect(`/casa/vagas/${vagaId}`);
}

/**
 * "Conversar sobre esta vaga" on a confirmed Vaga (step 16): its conversation
 * opens on the first of its queue. Another account's Vaga goes back home.
 */
export async function conversarSobreAVaga(daPagina: string, vagaId: string): Promise<void> {
  const { id } = await sessaoDaAcao(daPagina);
  const vaga = await vagaDaSessao(id, vagaId);
  if (!vaga) redirect('/casa');
  if (vaga.estagio !== 'confirmada') redirect(`/casa/vagas/${vagaId}`);
  await abrirDaVaga(id, vagaId);
  redirect(`/casa/vagas/${vagaId}/conversa`);
}

export interface EstadoConfiguracao {
  /** A code: the screen says it in the person's language. */
  erro: ErroDaConfiguracao | null;
  salvo: boolean;
  /** What was sent, so the form keeps it. Null before the first time. */
  valores: { caminho: CaminhoModelo | null; modeloCodex: string } | null;
}

/**
 * The configuration screen's "Guardar" (step 28): only in `MODO=local`, and
 * only a way available now, checked again here (a stale tab cannot save one
 * that fell). It applies from the next model call. No `daPagina`: that mode has
 * one account, and the configuration is the machine's.
 */
export async function salvarConfiguracao(_anterior: EstadoConfiguracao, form: FormData): Promise<EstadoConfiguracao> {
  if (modo() !== 'local') notFound();
  const caminho = CAMINHOS_MODELO.find((c) => c === form.get('caminho')) ?? null;
  const modelo = form.get('modeloCodex');
  const valores = { caminho, modeloCodex: typeof modelo === 'string' ? modelo : '' };
  if (!caminho) return { erro: { codigo: 'escolha' }, salvo: false, valores };
  const permitida = escolhaPermitida(caminho, await statusDosCaminhos());
  if (!permitida.ok) return { erro: permitida.motivo, salvo: false, valores };
  await gravarConfiguracao({ caminho, modeloCodex: valores.modeloCodex });
  return { erro: null, salvo: true, valores };
}
