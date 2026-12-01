// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { EstagioVaga } from '@/db/schema';
import type { Lingua } from '@/lingua';
import type { ErroDaVaga } from '@/vaga/entrada';

interface TextosDasVagas {
  titulo: string;
  achei: string;
  /** The way back to the list. */
  todas: string;
  semCargo: string;
  /** Where a Vaga is: the stages the database has, and no other. */
  situacao: Record<EstagioVaga, string>;
  vazia: { titulo: string; texto: string };
  /** Before they open (P5). */
  falta: { titulo: string; cobertura: string; texto: string; comecar: string; continuar: string; verCurriculo: string };
  /** "Achei uma vaga": what it says around the form, and the quota (step 21). */
  nova: {
    texto: string;
    restam: (n: number) => string;
    zera: (data: string) => string;
    limite: (n: number) => string;
    zeraNaRenovacao: (data: string) => string;
    apagarNaoDevolve: string;
  };
  colar: { texto: string; empresa: string; cargo: string; link: string; linkDica: string; ler: string; guardando: string };
  erros: Record<ErroDaVaga, string>;
  lendo: { texto: string; aviso: string };
  falhou: { titulo: string; texto: string; tentar: string; comecando: string };
  lida: {
    semCargo: string;
    /** The posting is in Portuguese; the résumé is always in English. */
    emPortugues: string;
    resumo: (total: number, cobertos: number) => string;
    cobertos: string;
  };
  confirmar: {
    titulo: string;
    empresa: string;
    cargo: string;
    cargoDica: string;
    lacunas: string;
    lacunasDica: string;
    obrigatorio: string;
    desejavel: string;
    jaUsei: string;
    naoUsei: string;
    salvar: string;
    salvando: string;
  };
  /** The confirmed Vaga, around its tabs and in them. */
  conferida: {
    abas: string;
    curriculo: string;
    pede: string;
    salvo: string;
    conversar: string;
    abrindo: string;
    emAberto: (n: number) => string;
    conversarDica: string;
    naoCoberto: string;
    naoCobertoDica: string;
    /** What to do about it: while its conversation has a question, and once it has none. */
    conteNaVaga: string;
    conteEGere: string;
  };
  /** Its résumé. What it shares with the general one is in `curriculo.ts`. */
  curriculo: {
    titulo: string;
    faltaTopo: string;
    gerar: string;
    gerarDica: string;
    falhou: string;
    versaoDe: (n: number, total: number) => string;
    /** The PDF on the page, and what is there when the browser does not show one. */
    pdf: string;
    semVisor: string;
    restam: (n: number) => string;
    limite: (n: number) => string;
    chamar: string;
  };
  apagar: { abrir: string; titulo: string; texto: string; confirmar: string; apagando: string; cancelar: string };
}

/**
 * The words of the Vagas, from the approved prototype where it has them. The
 * situations and the résumé button are the app's, and their English is still
 * to be approved. The Vagas consent is not here: it stays in Portuguese (#35).
 */
export const TEXTOS_DAS_VAGAS: Record<Lingua, TextosDasVagas> = {
  pt: {
    titulo: 'Vagas',
    achei: 'Achei uma vaga',
    todas: 'Todas as vagas',
    semCargo: 'Vaga sem cargo',
    situacao: {
      lendo: 'Lendo a vaga',
      leitura_falhou: 'Não consegui ler',
      lida: 'Falta conferir',
      confirmada: 'Conferida',
    },
    vazia: { titulo: 'Nenhuma vaga ainda', texto: 'Quando você colar uma vaga, ela aparece aqui.' },
    falta: {
      titulo: 'As vagas ainda não liberaram',
      cobertura: 'Currículo coberto',
      texto:
        'Libera quando o seu currículo passar de 70% coberto ou o currículo geral ficar pronto: o currículo da vaga escolhe do que você já me contou.',
      comecar: 'Começar pela sua carreira',
      continuar: 'Continuar a conversa',
      verCurriculo: 'Ver o currículo',
    },
    nova: {
      texto:
        'Cole o texto da vaga como está no anúncio, com os requisitos. Eu separo o que ela pede e vejo o que você já me contou que cobre cada coisa.',
      restam: (n) => (n === 1 ? 'Esta é a sua última vaga neste trimestre.' : `Você ainda pode colar ${n} vagas neste trimestre.`),
      zera: (data) => `A contagem volta a zero em ${data}.`,
      limite: (n) => `Você usou as ${n} vagas deste trimestre`,
      zeraNaRenovacao: (data) => `A contagem volta a zero em ${data}, na renovação.`,
      apagarNaoDevolve: 'Apagar uma vaga não devolve o lugar dela.',
    },
    colar: {
      texto: 'O texto da vaga',
      empresa: 'Empresa (opcional)',
      cargo: 'Cargo (opcional)',
      link: 'Link da vaga (opcional)',
      linkDica: 'Fica guardado para você achar a vaga depois. Eu não abro o link.',
      ler: 'Ler a vaga',
      guardando: 'Guardando a vaga…',
    },
    erros: {
      texto_curto: 'Cole o texto inteiro da vaga, com os requisitos. Só o título não dá para ler.',
      texto_longo: 'Esse texto é longo demais para uma vaga. Cole só a descrição da vaga.',
      empresa_longa: 'A empresa e o cargo cabem em uma linha.',
      cargo_longo: 'A empresa e o cargo cabem em uma linha.',
      link: 'O link tem que começar com http:// ou https://, ou fique em branco.',
    },
    lendo: {
      texto: 'Separando o que a vaga pede e o que você já me contou que cobre cada coisa…',
      aviso: 'Leva menos de um minuto. Pode deixar esta página aberta; se fechar, a vaga fica em Vagas.',
    },
    falhou: {
      titulo: 'Não consegui ler a vaga',
      texto: 'Deu um erro do meu lado, não no que você colou.',
      tentar: 'Tentar de novo',
      comecando: 'Começando…',
    },
    lida: {
      semCargo: 'A vaga',
      emPortugues:
        'Esta vaga é em português, mas o currículo que eu faço é sempre em inglês. Se a empresa pedir currículo em português, este não serve para ela.',
      resumo: (total, cobertos) => {
        if (total === 0) return 'Não achei requisitos no texto da vaga.';
        const pede = `A vaga pede ${total} ${total === 1 ? 'coisa' : 'coisas'}`;
        if (cobertos === total) return `${pede}, e tudo já está no que você me contou.`;
        return `${pede}. ${cobertos} já ${cobertos === 1 ? 'está' : 'estão'} no que você me contou.`;
      },
      cobertos: 'O que já está coberto',
    },
    confirmar: {
      titulo: 'Confira a empresa e o cargo',
      empresa: 'Empresa',
      cargo: 'Cargo',
      cargoDica: 'Mudar o cargo não muda os requisitos: eles vêm do texto da vaga.',
      lacunas: 'O que a vaga pede e você ainda não me contou',
      lacunasDica:
        'Marque o que você já usou, mesmo que pouco: eu pergunto sobre isso antes de fazer o currículo. O que ficar sem marcar conta como “não usei”.',
      obrigatorio: 'Obrigatório',
      desejavel: 'Desejável',
      jaUsei: 'Já usei',
      naoUsei: 'Não usei',
      salvar: 'Salvar',
      salvando: 'Salvando…',
    },
    conferida: {
      abas: 'Esta vaga',
      curriculo: 'Currículo',
      pede: 'O que a vaga pede',
      salvo: 'Salvo.',
      conversar: 'Conversar sobre esta vaga',
      abrindo: 'Abrindo…',
      emAberto: (n) =>
        n === 0 ? 'Nenhuma pergunta em aberto' : n === 1 ? '1 pergunta em aberto' : `${n} perguntas em aberto`,
      conversarDica: 'O que você me contar aqui entra no seu currículo geral e nas próximas vagas também.',
      naoCoberto: 'Não coberto',
      naoCobertoDica: 'Não coberto quer dizer que nenhuma linha deste currículo mostra isso, e eu não invento.',
      conteNaVaga: 'Se você já fez, me conte na conversa da vaga.',
      conteEGere: 'Se você já fez, me conte na conversa e gere de novo.',
    },
    curriculo: {
      titulo: 'O currículo para esta vaga',
      faltaTopo: 'Antes do primeiro currículo, falta o topo dele: seu nome e como falar com você.',
      gerar: 'Gerar agora',
      gerarDica:
        'Faço com o que você já me contou, em inglês. O que a vaga pede e você não usou fica de fora: não invento.',
      falhou: 'Não consegui terminar o currículo desta vaga',
      versaoDe: (n, total) => `Versão ${n} de ${total}`,
      pdf: 'O currículo para esta vaga, em PDF',
      semVisor: 'Este navegador não mostra o PDF aqui.',
      restam: (n) => (n === 1 ? 'Dá para gerar mais uma vez para esta vaga.' : `Dá para gerar mais ${n} vezes para esta vaga.`),
      limite: (n) =>
        `Você já gerou ${n} currículos para esta vaga, o limite deste teste. Se precisar de outro, chame o Daniel no WhatsApp.`,
      chamar: 'Chamar o Daniel no WhatsApp',
    },
    apagar: {
      abrir: 'Apagar esta vaga',
      titulo: 'Apagar esta vaga?',
      texto:
        'O texto da vaga, os requisitos e o que você marcou somem para sempre. Ela continua contando no limite de vagas.',
      confirmar: 'Sim, apagar a vaga',
      apagando: 'Apagando…',
      cancelar: 'Cancelar',
    },
  },
  en: {
    titulo: 'Jobs',
    achei: 'I found a job',
    todas: 'All jobs',
    semCargo: 'Job with no title',
    situacao: {
      lendo: 'Reading the job',
      leitura_falhou: 'Couldn’t read it',
      lida: 'Not checked yet',
      confirmada: 'Checked',
    },
    vazia: { titulo: 'No jobs yet', texto: 'When you paste a job, it shows up here.' },
    falta: {
      titulo: 'Jobs aren’t open yet',
      cobertura: 'Résumé coverage',
      texto:
        'They open when your résumé is more than 70% covered or your general résumé is ready: each job’s résumé picks from what you’ve already told me.',
      comecar: 'Start with your career',
      continuar: 'Continue the interview',
      verCurriculo: 'See the résumé',
    },
    nova: {
      texto:
        'Paste the job post as it is in the ad, with the requirements. I list what it asks for and check which of those things you’ve already told me about.',
      restam: (n) => (n === 1 ? 'This is your last job this quarter.' : `You can still paste ${n} jobs this quarter.`),
      zera: (data) => `The count goes back to zero on ${data}.`,
      limite: (n) => `You’ve used all ${n} of this quarter’s jobs`,
      zeraNaRenovacao: (data) => `The count goes back to zero on ${data}, when your subscription renews.`,
      apagarNaoDevolve: 'Deleting a job doesn’t free up its place.',
    },
    colar: {
      texto: 'The job post',
      empresa: 'Company (optional)',
      cargo: 'Role (optional)',
      link: 'Link to the job (optional)',
      linkDica: 'It’s saved so you can find the job later. I don’t open the link.',
      ler: 'Read the job',
      guardando: 'Saving the job…',
    },
    erros: {
      texto_curto: 'Paste the whole job post, with the requirements. I can’t read it from the title alone.',
      texto_longo: 'This text is too long for a job post. Paste only the job description.',
      empresa_longa: 'The company and the role have to fit on one line.',
      cargo_longo: 'The company and the role have to fit on one line.',
      link: 'The link has to start with http:// or https://, or be left blank.',
    },
    lendo: {
      texto: 'Listing what the job asks for and what you’ve already told me that covers each thing…',
      aviso: 'It takes less than a minute. You can leave this page open; if you close it, the job stays in Jobs.',
    },
    falhou: {
      titulo: 'I couldn’t read the job',
      texto: 'Something went wrong on my side, not with what you pasted.',
      tentar: 'Try again',
      comecando: 'Starting…',
    },
    lida: {
      semCargo: 'The job',
      emPortugues:
        'This job is in Portuguese, but the résumé I write is always in English. If the company wants a résumé in Portuguese, this one won’t work for it.',
      resumo: (total, cobertos) => {
        if (total === 0) return 'I found no requirements in the job post.';
        const pede = `The job asks for ${total} ${total === 1 ? 'thing' : 'things'}`;
        if (cobertos === total) return `${pede}, all in what you’ve already told me.`;
        return `${pede}. ${cobertos} ${cobertos === 1 ? 'is' : 'are'} in what you’ve already told me.`;
      },
      cobertos: 'What’s already covered',
    },
    confirmar: {
      titulo: 'Check the company and the role',
      empresa: 'Company',
      cargo: 'Role',
      cargoDica: 'Changing the role doesn’t change the requirements: they come from the job post.',
      lacunas: 'What the job asks for that you haven’t told me yet',
      lacunasDica:
        'Mark what you’ve used, even a little: I’ll ask about it before writing the résumé. Anything left unmarked counts as “I haven’t used it”.',
      obrigatorio: 'Required',
      desejavel: 'Nice to have',
      jaUsei: 'I’ve used it',
      naoUsei: 'I haven’t used it',
      salvar: 'Save',
      salvando: 'Saving…',
    },
    conferida: {
      abas: 'This job',
      curriculo: 'Résumé',
      pede: 'What the job asks for',
      salvo: 'Saved.',
      conversar: 'Talk about this job',
      abrindo: 'Opening…',
      emAberto: (n) => (n === 0 ? 'No open questions' : n === 1 ? '1 open question' : `${n} open questions`),
      conversarDica: 'What you tell me here also goes into your general résumé and your next jobs.',
      naoCoberto: 'Not covered',
      naoCobertoDica: 'Not covered means no line in this résumé shows it, and I don’t make things up.',
      conteNaVaga: 'If you’ve done it, tell me in this job’s interview.',
      conteEGere: 'If you’ve done it, tell me in the interview and generate it again.',
    },
    curriculo: {
      titulo: 'The résumé for this job',
      faltaTopo: 'Before the first résumé, only the top of it is missing: your name and how to reach you.',
      gerar: 'Generate now',
      gerarDica:
        'I use what you’ve already told me, in English. What the job asks for and you haven’t used stays out: I don’t make things up.',
      falhou: 'I couldn’t finish this job’s résumé',
      versaoDe: (n, total) => `Version ${n} of ${total}`,
      pdf: 'The résumé for this job, as a PDF',
      semVisor: 'This browser doesn’t show the PDF here.',
      restam: (n) =>
        n === 1 ? 'You can generate it one more time for this job.' : `You can generate it ${n} more times for this job.`,
      limite: (n) =>
        `You’ve already generated ${n} résumés for this job, the limit for this test. If you need another one, message Daniel on WhatsApp.`,
      chamar: 'Message Daniel on WhatsApp',
    },
    apagar: {
      abrir: 'Delete this job',
      titulo: 'Delete this job?',
      texto: 'The job post, the requirements and what you marked are gone for good. It still counts toward your job limit.',
      confirmar: 'Yes, delete the job',
      apagando: 'Deleting…',
      cancelar: 'Cancel',
    },
  },
};
