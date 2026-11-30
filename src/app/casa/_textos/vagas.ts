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
      uma_linha: 'A empresa e o cargo cabem em uma linha.',
      link: 'O link tem que começar com http:// ou https://, ou fique em branco.',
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
      uma_linha: 'The company and the role have to fit on one line.',
      link: 'The link has to start with http:// or https://, or be left blank.',
    },
  },
};
