// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { CodigoErroImport } from '@/import/texto';
import type { Lingua } from '@/lingua';

import type { FalhaDoEnvio } from '../_telas/envio';

/** What can go wrong with the résumé. `longo` is the pasted text; `pdf_longo`, the PDF's. */
export type ErroDoEnvio = CodigoErroImport | FalhaDoEnvio | 'vazio' | 'pdf_longo' | 'leitura';

/** What can go wrong with the Corpus file. `recusado` did not pass the check, which says why. */
export type ErroDoArquivo = FalhaDoEnvio | 'vazio' | 'grande_demais' | 'recusado' | 'importacao';

interface TextosDeImportar {
  titulo: string;
  texto: string;
  ou: string;
  curriculo: {
    pdf: string;
    colar: string;
    ler: string;
    lendo: string;
    espera: string;
    erros: Record<ErroDoEnvio, string>;
  };
  arquivo: {
    titulo: string;
    texto: string;
    campo: string;
    importar: string;
    importando: string;
    /** After `recusado` comes the reason, which is only in Portuguese. */
    erros: Record<ErroDoArquivo, string>;
  };
  rascunho: {
    encontrei: (experiencias: number, coisas: number) => string;
    texto: string;
    chegou: string;
    chegouTexto: string;
    porFora: string;
    comecar: string;
    continuar: string;
    abrindo: string;
  };
}

const SEM_ENVIO: Record<Lingua, Record<FalhaDoEnvio, string>> = {
  pt: {
    sem_resposta: 'Não deu para enviar. Confira a sua internet e tente de novo: o que você preencheu continua aqui.',
    pagina_antiga: 'A Clio foi atualizada depois que você abriu esta página. Copie o que você escreveu e recarregue a página.',
  },
  en: {
    sem_resposta: 'It couldn’t be sent. Check your connection and try again: what you filled in is still here.',
    pagina_antiga: 'Clio was updated after you opened this page. Copy what you wrote and reload the page.',
  },
};

/**
 * The words of the import. The prototype has only a placeholder for it: the
 * Portuguese is what the app already said, except `recusado` and `SEM_ENVIO`.
 * Those and the English still wait for Daniel's approval.
 */
export const TEXTOS_DE_IMPORTAR: Record<Lingua, TextosDeImportar> = {
  pt: {
    titulo: 'Seu currículo',
    texto:
      'Comece pelo que você já tem. Eu leio, separo onde você trabalhou e o que fez, e depois faço perguntas sobre cada coisa.',
    ou: 'ou',
    curriculo: {
      pdf: 'O PDF do seu currículo',
      colar: 'Cole o texto do currículo, ou o “Sobre” e as experiências do seu LinkedIn',
      ler: 'Ler meu currículo',
      lendo: 'Lendo seu currículo…',
      espera: 'Isso leva até um minuto. Não feche a página.',
      erros: {
        vazio: 'Envie o PDF do currículo ou cole o texto.',
        grande_demais: 'O PDF passa de 5 MB. Tente exportar de novo ou cole o texto do currículo.',
        nao_e_pdf: 'Esse arquivo não é um PDF. Envie o PDF do currículo ou cole o texto.',
        sem_texto:
          'Não consegui ler texto nesse PDF: ele parece ser uma imagem escaneada. Cole o texto do currículo na caixa de texto.',
        curto: 'O texto está curto demais para ser um currículo. Cole o currículo inteiro.',
        longo: 'O texto está longo demais. Cole só o currículo, ou só o "Sobre" e as experiências do LinkedIn.',
        pdf_longo: 'O texto do PDF está longo demais. Cole só o currículo, ou só o "Sobre" e as experiências do LinkedIn.',
        leitura: 'Não consegui ler seu currículo agora. Tente de novo em alguns minutos.',
        ...SEM_ENVIO.pt,
      },
    },
    arquivo: {
      titulo: 'Tenho um arquivo da Clio',
      texto:
        'Se você já contou a sua carreira aqui ou numa instância sua, traga o arquivo de “Baixar meu Corpus”. Ela volta como estava, com os números, e a conversa continua do que ficou em aberto.',
      campo: 'O arquivo do seu Corpus (.json)',
      importar: 'Importar o arquivo',
      importando: 'Importando…',
      erros: {
        vazio: 'Escolha o arquivo .json que você baixou em “Baixar meu Corpus”.',
        grande_demais: 'Este arquivo passa de 5 MB: não é um Corpus da Clio.',
        recusado: 'Não deu para importar.',
        importacao: 'Não consegui importar o arquivo agora. Tente de novo em alguns minutos.',
        ...SEM_ENVIO.pt,
      },
    },
    rascunho: {
      encontrei(experiencias, coisas) {
        if (experiencias === 0 && coisas === 0) {
          return 'Não encontrei experiências no que você enviou. As perguntas vão começar do zero.';
        }
        const onde = `${experiencias} ${experiencias === 1 ? 'experiência' : 'experiências'}`;
        return `Encontrei ${onde} e ${coisas} ${coisas === 1 ? 'coisa' : 'coisas'} que você fez.`;
      },
      texto:
        'Ainda é um rascunho: quase nada aqui tem número. É isso que as perguntas vão buscar. Se algo estiver errado ou faltando, me diga durante as perguntas.',
      chegou: 'Seu Corpus chegou',
      chegouTexto:
        'Está como você deixou: as experiências, o que você fez e os números. A conversa continua do que ficou em aberto.',
      porFora: 'Por fora',
      comecar: 'Começar as perguntas',
      continuar: 'Continuar a conversa',
      abrindo: 'Abrindo…',
    },
  },
  en: {
    titulo: 'Your résumé',
    texto: 'Start with what you already have. I read it, sort out where you worked and what you did, and then ask about each thing.',
    ou: 'or',
    curriculo: {
      pdf: 'Your résumé as a PDF',
      colar: 'Paste the text of your résumé, or the “About” and the experience from your LinkedIn',
      ler: 'Read my résumé',
      lendo: 'Reading your résumé…',
      espera: 'This takes up to a minute. Don’t close the page.',
      erros: {
        vazio: 'Send your résumé as a PDF, or paste its text.',
        grande_demais: 'The PDF is over 5 MB. Try exporting it again, or paste the text of your résumé.',
        nao_e_pdf: 'That file isn’t a PDF. Send your résumé as a PDF, or paste its text.',
        sem_texto: 'I couldn’t read any text in that PDF: it looks like a scanned image. Paste the text of your résumé in the text box.',
        curto: 'The text is too short to be a résumé. Paste the whole résumé.',
        longo: 'The text is too long. Paste only the résumé, or only the “About” and the experience from LinkedIn.',
        pdf_longo: 'The text in the PDF is too long. Paste only the résumé, or only the “About” and the experience from LinkedIn.',
        leitura: 'I couldn’t read your résumé right now. Try again in a few minutes.',
        ...SEM_ENVIO.en,
      },
    },
    arquivo: {
      titulo: 'I have a Clio file',
      texto:
        'If you’ve already told me about your career, here or on an instance of your own, bring the file from “Download my Corpus”. It comes back as it was, with the numbers, and the interview picks up what was still open.',
      campo: 'Your Corpus file (.json)',
      importar: 'Import the file',
      importando: 'Importing…',
      erros: {
        vazio: 'Choose the .json file you downloaded with “Download my Corpus”.',
        grande_demais: 'This file is over 5 MB: it isn’t a Clio Corpus.',
        recusado: 'The file couldn’t be imported. The reason, in Portuguese:',
        importacao: 'I couldn’t import the file right now. Try again in a few minutes.',
        ...SEM_ENVIO.en,
      },
    },
    rascunho: {
      encontrei(experiencias, coisas) {
        if (experiencias === 0 && coisas === 0) {
          return 'I didn’t find any experience in what you sent. The questions will start from scratch.';
        }
        const onde = `${experiencias} ${experiencias === 1 ? 'experience' : 'experiences'}`;
        return `I found ${onde} and ${coisas} ${coisas === 1 ? 'thing' : 'things'} you did.`;
      },
      texto:
        'It’s still a draft: almost nothing here has a number. That’s what the questions are for. If something is wrong or missing, tell me during the questions.',
      chegou: 'Your Corpus is here',
      chegouTexto: 'It’s as you left it: the experience, what you did and the numbers. The interview picks up what was still open.',
      porFora: 'On the side',
      comecar: 'Got it, start the interview',
      continuar: 'Got it, continue the interview',
      abrindo: 'Opening…',
    },
  },
};

interface AvisoDaEntrevista {
  titulo: string;
  texto: string;
}

/** Only who reads the app in English needs it, so there is none in Portuguese. From the approved prototype. Its answer is the button to the first question. */
const AVISO_DA_ENTREVISTA: Record<Lingua, AvisoDaEntrevista | null> = {
  pt: null,
  en: {
    titulo: 'The interview is in Portuguese',
    texto:
      'Clio asks in Portuguese, and you answer in Portuguese: that’s where the details come out. Your résumé comes out in English.',
  },
};

/** What the person reads before the first question, when the app is not in the interview's language (V23). */
export const avisoDaEntrevista = (lingua: Lingua) => AVISO_DA_ENTREVISTA[lingua];
