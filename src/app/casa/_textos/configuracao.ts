// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { CaminhoModelo } from '@/db/schema';
import type { Lingua } from '@/lingua';
import type { Detalhe, Motivo } from '@/llm/disponibilidade';

/** What the server says of a way, or of a choice that was not saved. */
type Aviso = Detalhe | ErroDaConfiguracao;

/** Why a choice was not saved: the way cannot be used, or is none of them. */
export type ErroDaConfiguracao = Motivo | { codigo: 'escolha' };

interface TextosDaConfiguracao {
  titulo: string;
  texto: string;
  caminhos: string;
  opcoes: Record<CaminhoModelo, { titulo: string; descricao: string }>;
  experimental: string;
  modelo: string;
  salvo: string;
  guardar: string;
  conferindo: string;
  /** What each code of the server says: how a way is, or why it cannot be saved. */
  avisos: Record<Aviso['codigo'], string | ((extra: string) => string)>;
}

/** The text of what the server said, with its `extra`, if it has one. */
export function textoDoAviso(t: TextosDaConfiguracao, aviso: Aviso): string {
  const texto = t.avisos[aviso.codigo];
  return typeof texto === 'string' ? texto : texto(('extra' in aviso && aviso.extra) || '');
}

/**
 * The words of the configuration of `MODO=local` (step 28). Not in the
 * prototype: the Portuguese is what the app already said, and the English
 * still waits for Daniel's approval.
 */
export const TEXTOS_DA_CONFIGURACAO: Record<Lingua, TextosDaConfiguracao> = {
  pt: {
    titulo: 'Configuração',
    texto:
      'Escolha por onde a Clio fala com o modelo. Pelas assinaturas, o uso é seu, sob os termos da Anthropic ou da OpenAI: o README explica.',
    caminhos: 'Por onde o modelo responde',
    opcoes: {
      api: {
        titulo: 'Chave da API da Anthropic',
        descricao: 'A ANTHROPIC_API_KEY do seu .env. Cada pergunta é cobrada na sua conta da API.',
      },
      assinatura_claude: {
        titulo: 'Assinatura do Claude',
        descricao: 'O claude -p logado nesta máquina. Gasta o limite do seu plano, não a API.',
      },
      assinatura_chatgpt: {
        titulo: 'Assinatura do ChatGPT',
        descricao: 'O codex exec logado nesta máquina, sem poder rodar nada. Os textos foram afinados para o Claude.',
      },
    },
    experimental: '(experimental)',
    modelo: 'Modelo do ChatGPT (deixe vazio para o padrão do seu Codex)',
    salvo: 'Guardado. Vale a partir da próxima pergunta.',
    guardar: 'Guardar',
    conferindo: 'Conferindo…',
    avisos: {
      chave: 'Chave encontrada no .env.',
      claude: (plano) => (plano ? `Logado no Claude.ai (plano ${plano}).` : 'Logado no Claude.ai.'),
      chatgpt: 'Logado com o ChatGPT.',
      escolha: 'Escolha um dos caminhos.',
      sem_chave: 'Não há ANTHROPIC_API_KEY no .env.',
      claude_ausente: 'O claude não está instalado nesta máquina. No Docker, só a chave da API.',
      claude_sem_login: 'O claude está instalado, mas sem login: rode claude auth login.',
      claude_por_chave:
        'O claude está logado por chave de API, que cobra a API: entre com a conta do Claude.ai (claude auth login).',
      codex_ausente: 'O codex não está instalado nesta máquina. No Docker, só a chave da API.',
      codex_sem_login: 'O codex está instalado, mas sem login: rode codex login.',
      codex_por_chave: 'O codex está logado por chave de API, que cobra a API: rode codex login com a conta do ChatGPT.',
      codex_login_desconhecido: 'Não consegui ver se o codex está logado com o ChatGPT (codex login status).',
      codex_nao_conferido:
        'As proteções do codex ainda não foram conferidas com o CLI instalado (passo 28): por enquanto, fica desligado.',
      codex_antigo: (conferida) => `Esta versão do codex é anterior à ${conferida}, a conferida: atualize o codex.`,
      codex_lista_ilegivel: 'Não consegui ler os recursos do codex (codex features list).',
      codex_recursos: (recursos) => `O codex deixa ligado o que eu não conferi (${recursos}): por enquanto, fica desligado.`,
    },
  },
  en: {
    titulo: 'Settings',
    texto:
      'Choose how Clio reaches the model. Through the subscriptions, the usage is yours, under Anthropic’s or OpenAI’s terms: the README explains it.',
    caminhos: 'How the model answers',
    opcoes: {
      api: {
        titulo: 'Anthropic API key',
        descricao: 'The ANTHROPIC_API_KEY in your .env. Each question is charged to your API account.',
      },
      assinatura_claude: {
        titulo: 'Claude subscription',
        descricao: 'claude -p, signed in on this machine. It uses your plan’s limit, not the API.',
      },
      assinatura_chatgpt: {
        titulo: 'ChatGPT subscription',
        descricao: 'codex exec, signed in on this machine and unable to run anything. The prompts were tuned for Claude.',
      },
    },
    experimental: '(experimental)',
    modelo: 'ChatGPT model (leave it empty for your Codex default)',
    salvo: 'Saved. It applies from the next question.',
    guardar: 'Save',
    conferindo: 'Checking…',
    avisos: {
      chave: 'Key found in .env.',
      claude: (plano) => (plano ? `Signed in to Claude.ai (${plano} plan).` : 'Signed in to Claude.ai.'),
      chatgpt: 'Signed in with ChatGPT.',
      escolha: 'Choose one of the options.',
      sem_chave: 'There is no ANTHROPIC_API_KEY in .env.',
      claude_ausente: 'claude isn’t installed on this machine. In Docker, only the API key works.',
      claude_sem_login: 'claude is installed but not signed in: run claude auth login.',
      claude_por_chave:
        'claude is signed in with an API key, which charges the API: sign in with your Claude.ai account (claude auth login).',
      codex_ausente: 'codex isn’t installed on this machine. In Docker, only the API key works.',
      codex_sem_login: 'codex is installed but not signed in: run codex login.',
      codex_por_chave: 'codex is signed in with an API key, which charges the API: run codex login with your ChatGPT account.',
      codex_login_desconhecido: 'I couldn’t tell whether codex is signed in with ChatGPT (codex login status).',
      codex_nao_conferido:
        'The codex protections haven’t been checked against the installed CLI yet (step 28): for now, it stays off.',
      codex_antigo: (conferida) => `This codex version is older than ${conferida}, the one that was checked: update codex.`,
      codex_lista_ilegivel: 'I couldn’t read the codex features (codex features list).',
      codex_recursos: (recursos) => `codex leaves on something I haven’t checked (${recursos}): for now, it stays off.`,
    },
  },
};
