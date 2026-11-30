// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Lingua } from '@/app/_landing/lingua';

interface TextosDaConta {
  titulo: string;
  corpus: { titulo: string; texto: string; baixar: string };
  leitura: { titulo: string; desligada: string; ligada: string; ligar: string; desligar: string; guardando: string };
  assinatura: { titulo: string; gerir: string; abrindo: string };
  configuracao: { titulo: string; texto: string; abrir: string };
  termos: string;
  privacidade: string;
  codigo: string;
}

/**
 * The Conta's words, from the approved prototype. Not in it, and still to be
 * approved: the reading turned on, the Configuração, the source code and what
 * a button says while it works. Only `pt` shows until #21.
 */
export const TEXTOS_DA_CONTA: Record<Lingua, TextosDaConta> = {
  pt: {
    titulo: 'Conta',
    corpus: {
      titulo: 'Seu Corpus',
      texto: 'Tudo o que você me contou da sua carreira, num arquivo seu.',
      baixar: 'Baixar meu Corpus',
    },
    leitura: {
      titulo: 'Para melhorar o produto',
      desligada:
        'Ninguém lê o que você conta aqui. Se quiser ajudar, o Daniel lê a conversa, os currículos e as vagas para achar onde a ferramenta erra.',
      ligada: 'O Daniel pode ler a sua conversa, os seus currículos e as suas vagas, para achar onde a ferramenta erra.',
      ligar: 'Pode ler',
      desligar: 'Não quero mais',
      guardando: 'Guardando…',
    },
    assinatura: { titulo: 'Assinatura', gerir: 'Gerenciar assinatura', abrindo: 'Abrindo…' },
    configuracao: {
      titulo: 'Configuração',
      texto: 'Escolha por onde a Clio fala com o modelo.',
      abrir: 'Abrir a configuração',
    },
    termos: 'Termos de uso',
    privacidade: 'Privacidade',
    codigo: 'Código-fonte',
  },
  en: {
    titulo: 'Account',
    corpus: {
      titulo: 'Your Corpus',
      texto: 'Everything you told me about your career, in a file that’s yours.',
      baixar: 'Download my Corpus',
    },
    leitura: {
      titulo: 'To improve the product',
      desligada:
        'Nobody reads what you tell me here. If you want to help, Daniel reads the interview, the résumés and the jobs to find where the tool goes wrong.',
      ligada: 'Daniel can read your interview, your résumés and your jobs, to find where the tool goes wrong.',
      ligar: 'Allow reading',
      desligar: 'Stop allowing it',
      guardando: 'Saving…',
    },
    assinatura: { titulo: 'Subscription', gerir: 'Manage subscription', abrindo: 'Opening…' },
    configuracao: {
      titulo: 'Settings',
      texto: 'Choose how Clio reaches the model.',
      abrir: 'Open settings',
    },
    termos: 'Terms of use',
    privacidade: 'Privacy',
    codigo: 'Source code',
  },
};
