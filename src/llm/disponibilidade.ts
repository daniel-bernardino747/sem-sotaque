// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Whether each way to the model can be used on this machine (step 28, M5–M6
 * and M8), checked when the configuration screen opens and again when it
 * saves:
 * - the API key: `ANTHROPIC_API_KEY` in the environment (`.env`), never shown;
 * - the Claude subscription: `claude auth status` logged in through Claude.ai
 *   (logged in with an API key, `claude -p` would bill the API);
 * - the ChatGPT subscription: `codex login status` logged in with ChatGPT, at a
 *   version not older than the one whose flags this app checked
 *   (`CODEX_CONFERIDO`), so nothing that must be off is silently on.
 * In the Docker image neither CLI exists, so both say they are not installed.
 */
import { spawn } from 'node:child_process';

import type { CaminhoModelo } from '@/db/schema';

import { ambienteDoClaude } from './assinatura';
import { ambienteDoCodex, comandoDoCodex, DESLIGAR_FEATURES, FEATURES_CONFERIDAS } from './codex';

/** Why a way cannot be used now. The screen says it, in the person's language (`_textos/configuracao.ts`). */
export type Motivo =
  | {
      codigo:
        | 'sem_chave'
        | 'claude_ausente'
        | 'claude_sem_login'
        | 'claude_por_chave'
        | 'codex_ausente'
        | 'codex_sem_login'
        | 'codex_por_chave'
        | 'codex_login_desconhecido'
        | 'codex_nao_conferido'
        | 'codex_lista_ilegivel';
    }
  /** `extra`: the version checked; or the features left on, with commas. */
  | { codigo: 'codex_antigo' | 'codex_recursos'; extra: string };

/** How an available way was found. `extra`: the Claude plan, if the CLI says it. */
export type Detalhe = { codigo: 'chave' | 'chatgpt' } | { codigo: 'claude'; extra: string | null };

export type Estado = { disponivel: true; detalhe: Detalhe } | { disponivel: false; motivo: Motivo };
export type StatusDosCaminhos = Record<CaminhoModelo, Estado>;

type Ambiente = Record<string, string | undefined>;

/** `env` is the environment the CLI runs with: the same its calls get, so the check sees what they will. */
export type RodarComando = (bin: string, args: string[], env?: Ambiente) => Promise<{ codigo: number | null; saida: string; erros: string } | 'nao_instalado'>;

/**
 * The Codex CLI version whose flags were checked against the installed CLI
 * (`./codex`). Null until that check is done: the option stays unavailable.
 */
export const CODEX_CONFERIDO: string | null = null;

/** A CLI, with a short time limit; a missing binary is "nao_instalado". */
export const rodarComando: RodarComando = (bin, args, env) =>
  new Promise((resolve) => {
    // The Codex on Windows is its npm script through node (`comandoDoCodex`).
    const { bin: real, prefixo } = bin === 'codex' ? comandoDoCodex() : { bin, prefixo: [] };
    const filho = spawn(real, [...prefixo, ...args], { env: env as NodeJS.ProcessEnv | undefined, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout: 15_000 });
    let saida = '';
    let erros = '';
    filho.stdout.setEncoding('utf8').on('data', (d: string) => (saida += d));
    filho.stderr.setEncoding('utf8').on('data', (d: string) => (erros += d));
    filho.on('error', (erro: NodeJS.ErrnoException) =>
      resolve(erro.code === 'ENOENT' ? 'nao_instalado' : { codigo: null, saida, erros: erro.message }),
    );
    filho.on('close', (codigo) => resolve({ codigo, saida, erros }));
  });

function estadoDaChave(env: Record<string, string | undefined>): Estado {
  return env.ANTHROPIC_API_KEY?.trim()
    ? { disponivel: true, detalhe: { codigo: 'chave' } }
    : { disponivel: false, motivo: { codigo: 'sem_chave' } };
}

async function estadoDoClaude(rodar: RodarComando, env: Ambiente): Promise<Estado> {
  // Without the API key, as `claude -p` runs: with it, the CLI reports the key, not the login.
  const r = await rodar('claude', ['auth', 'status', '--json'], ambienteDoClaude(env));
  if (r === 'nao_instalado') return { disponivel: false, motivo: { codigo: 'claude_ausente' } };
  let status: { loggedIn?: boolean; authMethod?: string; subscriptionType?: string } = {};
  try {
    status = JSON.parse(r.saida);
  } catch {
    // Not JSON: an old CLI, or an error. Read as not logged in.
  }
  if (!status.loggedIn) return { disponivel: false, motivo: { codigo: 'claude_sem_login' } };
  if (status.authMethod !== 'claude.ai') {
    return { disponivel: false, motivo: { codigo: 'claude_por_chave' } };
  }
  return { disponivel: true, detalhe: { codigo: 'claude', extra: status.subscriptionType ?? null } };
}

/** `0.167.0` → [0, 167, 0]; anything else → null. */
const versaoDe = (texto: string) => texto.match(/(\d+)\.(\d+)\.(\d+)/)?.slice(1).map(Number) ?? null;
const naoMenor = (a: number[], b: number[]) => {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
};

async function estadoDoCodex(rodar: RodarComando, env: Ambiente, conferido: string | null): Promise<Estado> {
  const semChave = ambienteDoCodex(env);
  const versao = await rodar('codex', ['--version'], semChave);
  if (versao === 'nao_instalado') return { disponivel: false, motivo: { codigo: 'codex_ausente' } };
  const r = await rodar('codex', ['login', 'status'], semChave);
  if (r === 'nao_instalado') return { disponivel: false, motivo: { codigo: 'codex_ausente' } };
  const texto = `${r.saida}\n${r.erros}`;
  if (r.codigo !== 0 || /not logged in/i.test(texto)) return { disponivel: false, motivo: { codigo: 'codex_sem_login' } };
  if (/api key/i.test(texto)) {
    return { disponivel: false, motivo: { codigo: 'codex_por_chave' } };
  }
  if (!/chatgpt/i.test(texto)) return { disponivel: false, motivo: { codigo: 'codex_login_desconhecido' } };
  if (!conferido) {
    return { disponivel: false, motivo: { codigo: 'codex_nao_conferido' } };
  }
  const instalada = versaoDe(versao.saida);
  if (!instalada || !naoMenor(instalada, versaoDe(conferido)!)) {
    return { disponivel: false, motivo: { codigo: 'codex_antigo', extra: conferido } };
  }
  // M8: what stays on with the calls' own --disable flags must all be plumbing this app checked.
  const features = await rodar('codex', [...DESLIGAR_FEATURES, 'features', 'list'], semChave);
  if (features === 'nao_instalado' || features.codigo !== 0) {
    return { disponivel: false, motivo: { codigo: 'codex_lista_ilegivel' } };
  }
  const ligadas = features.saida
    .split('\n')
    .map((linha) => linha.trim().split(/\s+/))
    .filter((partes) => partes.length >= 3 && partes.at(-1) === 'true')
    .map((partes) => partes[0]);
  const naoConferidas = ligadas.filter((f) => !FEATURES_CONFERIDAS.has(f));
  if (naoConferidas.length) {
    return {
      disponivel: false,
      motivo: { codigo: 'codex_recursos', extra: naoConferidas.join(', ') },
    };
  }
  return { disponivel: true, detalhe: { codigo: 'chatgpt' } };
}

export async function statusDosCaminhos(
  deps: { env?: Record<string, string | undefined>; rodar?: RodarComando; codexConferido?: string | null } = {},
): Promise<StatusDosCaminhos> {
  const env = deps.env ?? process.env;
  const rodar = deps.rodar ?? rodarComando;
  const conferido = deps.codexConferido === undefined ? CODEX_CONFERIDO : deps.codexConferido;
  const [claude, codex] = await Promise.all([estadoDoClaude(rodar, env), estadoDoCodex(rodar, env, conferido)]);
  return { api: estadoDaChave(env), assinatura_claude: claude, assinatura_chatgpt: codex };
}

/** Saving refuses a way that is not available now, with its reason. */
export function escolhaPermitida(caminho: CaminhoModelo, status: StatusDosCaminhos): { ok: true } | { ok: false; motivo: Motivo } {
  const estado = status[caminho];
  return estado.disponivel ? { ok: true } : { ok: false, motivo: estado.motivo };
}
