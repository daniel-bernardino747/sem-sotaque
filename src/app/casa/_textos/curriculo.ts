// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ErroDoCabecalho } from '@/geracao/cabecalho';
import type { EtapaDaGeracao } from '@/geracao/pipeline';
import type { Lingua } from '@/lingua';

interface TextosDoCurriculo {
  titulo: string;
  /** Before the interview ends (V6). */
  falta: { titulo: string; texto: string; comecar: string; continuar: string };
  /** A delivered Version whose PDF is not there. */
  semPdf: string;
  teste: string;
  /** The page came out shorter than it should. */
  curta: string;
  baixar: string;
  abrir: string;
  mudou: string;
  gerarDeNovo: string;
  /** On the button that starts a version, once pressed. */
  comecando: string;
  versoes: string;
  versao: (n: number, data: string) => string;
  primeira: string;
  /** With the PDFs that were ready before a version still being written, or one that failed. */
  prontasAntes: string;
  /** While a Version is written, a Vaga's too. */
  espera: { titulo: string; etapas: Record<EtapaDaGeracao, string>; aviso: string };
  falhou: { titulo: string; texto: string; tentar: string; recomecando: string };
  /** The header form, which a Vaga's page has too. */
  topo: {
    falta: string;
    faltaTexto: string;
    /** Once there is a version. Its button is not another "Gerar de novo". */
    mudar: string;
    salvar: string;
    nome: string;
    email: string;
    linkedin: string;
    github: string;
    local: string;
    gerar: string;
    erros: Record<ErroDoCabecalho, string>;
  };
}

/** The words around the general résumé, from the approved prototype where it has them. */
export const TEXTOS_DO_CURRICULO: Record<Lingua, TextosDoCurriculo> = {
  pt: {
    titulo: 'Seu currículo em inglês',
    falta: {
      titulo: 'Seu currículo ainda não saiu',
      texto: 'O seu currículo sai quando a conversa terminar.',
      comecar: 'Começar pela sua carreira',
      continuar: 'Continuar a conversa',
    },
    semPdf: 'Não encontrei o PDF desta sessão. Chame o Daniel no WhatsApp que ele resolve.',
    teste: 'Versão de teste: se algo estiver errado, conte para o Daniel.',
    curta:
      'A página ficou mais curta que o ideal. Preferi deixar assim a inventar: tudo o que está nela veio do que você me contou.',
    baixar: 'Baixar o PDF',
    abrir: 'Abrir o PDF',
    mudou: 'Você me contou coisas novas depois deste currículo.',
    gerarDeNovo: 'Gerar de novo',
    comecando: 'Começando…',
    versoes: 'Versões anteriores',
    versao: (n, data) => `Versão ${n}, de ${data} (PDF)`,
    primeira: 'Esta é a primeira versão.',
    prontasAntes: 'O que está aqui ficou pronto antes e não inclui a versão nova.',
    espera: {
      titulo: 'Escrevendo seu currículo',
      etapas: {
        selecao: 'Escolhendo o que entra na página e escrevendo em inglês…',
        conferindo: 'Conferindo cada número com o que você me contou…',
        render: 'Montando o PDF…',
        critico: 'Relendo como um recrutador de fora, que não conhece nada da sua história…',
        reescrita: 'Reescrevendo as linhas que não passaram…',
        mapa: 'Ligando cada pedido da vaga à linha do currículo que responde a ele…',
      },
      aviso: 'Leva um ou dois minutos. Pode deixar esta página aberta; se fechar, ele continua, e você volta aqui depois.',
    },
    falhou: {
      titulo: 'Não consegui terminar seu currículo',
      texto: 'Algo deu errado do meu lado, não do seu. Tudo o que você me contou está guardado.',
      tentar: 'Tentar de novo',
      recomecando: 'Recomeçando…',
    },
    topo: {
      falta: 'Falta só o topo do currículo',
      faltaTexto:
        'O que vai no cabeçalho: seu nome e como falar com você. Não pergunto se você quer trabalho remoto ou como PJ: isso se negocia na entrevista, não no currículo.',
      mudar: 'Mudar o topo do currículo (nome, contato, cidade)',
      salvar: 'Salvar e gerar outra versão',
      nome: 'Seu nome, como vai no currículo',
      email: 'E-mail',
      linkedin: 'Link do seu LinkedIn',
      github: 'Link do seu GitHub (opcional)',
      local: 'Cidade e país',
      gerar: 'Gerar meu currículo',
      erros: {
        nome: 'Escreva seu nome como quer que apareça no currículo.',
        email: 'Esse e-mail não parece certo.',
        linkedin: 'Cole o link do seu perfil do LinkedIn (linkedin.com/in/…).',
        github: 'Cole o link do seu GitHub (github.com/…), ou deixe em branco.',
        local: 'Escreva a cidade e o país, separados por vírgula (ex.: Recife, Brazil).',
        disponibilidade: 'Só a cidade e o país: se você quer trabalho remoto ou como PJ, isso se combina na entrevista.',
      },
    },
  },
  en: {
    titulo: 'Your résumé in English',
    falta: {
      titulo: 'Your résumé isn’t ready yet',
      texto: 'Your résumé comes out when the interview ends.',
      comecar: 'Start with your career',
      continuar: 'Continue the interview',
    },
    semPdf: 'I couldn’t find this session’s PDF. Message Daniel on WhatsApp and he’ll fix it.',
    teste: 'Test version: if anything is wrong, tell Daniel.',
    curta:
      'The page came out shorter than ideal. I’d rather leave it that way than make things up: everything on it came from what you told me.',
    baixar: 'Download the PDF',
    abrir: 'Open the PDF',
    mudou: 'You’ve told me new things since this résumé.',
    gerarDeNovo: 'Generate again',
    comecando: 'Starting…',
    versoes: 'Previous versions',
    versao: (n, data) => `Version ${n}, from ${data} (PDF)`,
    primeira: 'This is the first version.',
    prontasAntes: 'What’s here was ready before and doesn’t include the new version.',
    espera: {
      titulo: 'Writing your résumé',
      etapas: {
        selecao: 'Choosing what goes on the page and writing it in English…',
        conferindo: 'Checking every number against what you told me…',
        render: 'Putting the PDF together…',
        critico: 'Rereading it like an outside recruiter who knows nothing about your story…',
        reescrita: 'Rewriting the lines that didn’t pass…',
        mapa: 'Matching each thing the job asks for to the résumé line that answers it…',
      },
      aviso: 'It takes a minute or two. You can leave this page open; if you close it, the writing goes on, and you can come back later.',
    },
    falhou: {
      titulo: 'I couldn’t finish your résumé',
      texto: 'Something went wrong on my side, not yours. Everything you told me is saved.',
      tentar: 'Try again',
      recomecando: 'Starting again…',
    },
    topo: {
      falta: 'Only the top of the résumé is missing',
      faltaTexto:
        'What goes in the header: your name and how to reach you. I don’t ask whether you want to work remotely or as a contractor: you negotiate that in the job interview, not on the résumé.',
      mudar: 'Change the top of the résumé (name, contact, city)',
      salvar: 'Save and generate another version',
      nome: 'Your name, as it goes on the résumé',
      email: 'Email',
      linkedin: 'Link to your LinkedIn',
      github: 'Link to your GitHub (optional)',
      local: 'City and country',
      gerar: 'Write my résumé',
      erros: {
        nome: 'Write your name the way you want it on the résumé.',
        email: 'That email doesn’t look right.',
        linkedin: 'Paste the link to your LinkedIn profile (linkedin.com/in/…).',
        github: 'Paste the link to your GitHub (github.com/…), or leave it blank.',
        local: 'Write the city and the country, separated by a comma (for example: Recife, Brazil).',
        disponibilidade: 'Only the city and the country: if you want to work remotely or as a contractor, you discuss that in the job interview.',
      },
    },
  },
};

/** The sentence of a stage: before the first one, and for one with none, the first. */
export function faseDaEtapa({ etapas }: TextosDoCurriculo['espera'], etapa: string | null): string {
  return etapas[(etapa ?? 'selecao') as EtapaDaGeracao] ?? etapas.selecao;
}
