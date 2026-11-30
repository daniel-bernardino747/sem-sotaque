// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ErroDoCabecalho } from '@/geracao/cabecalho';
import type { Lingua } from '@/lingua';

interface TextosDoCurriculo {
  titulo: string;
  /** Before the interview ends (V6). */
  falta: { titulo: string; texto: string; comecar: string; continuar: string };
  /** The header form, which a Vaga's page has too. */
  topo: {
    nome: string;
    email: string;
    linkedin: string;
    github: string;
    local: string;
    gerar: string;
    comecando: string;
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
    topo: {
      nome: 'Seu nome, como vai no currículo',
      email: 'E-mail',
      linkedin: 'Link do seu LinkedIn',
      github: 'Link do seu GitHub (opcional)',
      local: 'Cidade e país',
      gerar: 'Gerar meu currículo',
      comecando: 'Começando…',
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
    topo: {
      nome: 'Your name, as it goes on the résumé',
      email: 'Email',
      linkedin: 'Link to your LinkedIn',
      github: 'Link to your GitHub (optional)',
      local: 'City and country',
      gerar: 'Write my résumé',
      comecando: 'Starting…',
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
