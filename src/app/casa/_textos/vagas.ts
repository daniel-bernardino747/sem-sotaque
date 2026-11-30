// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { EstagioVaga } from '@/db/schema';
import type { Lingua } from '@/lingua';
import type { ErroDaVaga } from '@/vaga/entrada';

interface TextosDasVagas {
  titulo: string;
  achei: string;
  semCargo: string;
  /** Where a Vaga is: the stages the database has, and no other. */
  situacao: Record<EstagioVaga, string>;
  vazia: { titulo: string; texto: string };
  /** Before they open (P5). */
  falta: { titulo: string; cobertura: string; texto: string; comecar: string; continuar: string; verCurriculo: string };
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
    erros: {
      texto_curto: 'Paste the whole job post, with the requirements. I can’t read it from the title alone.',
      texto_longo: 'This text is too long for a job post. Paste only the job description.',
      uma_linha: 'The company and the role have to fit on one line.',
      link: 'The link has to start with http:// or https://, or be left blank.',
    },
  },
};
