// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, describe, expect, it, vi } from 'vitest';

import { correioDaResend } from './correio';

const mensagem = { para: 'rodrigo@exemplo.dev', assunto: 'Assunto', texto: 'Texto' };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function resendResponde(status: number, corpo: unknown) {
  const pedir = vi.fn(async (_url: string, _opcoes: RequestInit) => new Response(JSON.stringify(corpo), { status }));
  vi.stubGlobal('fetch', pedir);
  return pedir;
}

describe('correioDaResend', () => {
  it('sends plain text from the app address, with the replies going to Daniel', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_teste');
    const pedir = resendResponde(200, { id: 'x' });

    await correioDaResend()(mensagem);

    const [url, { method, headers, body }] = pedir.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(method).toBe('POST');
    // Resend refuses a request without a User-Agent.
    expect(headers).toMatchObject({ Authorization: 'Bearer re_teste', 'User-Agent': 'sem-sotaque' });
    expect(JSON.parse(String(body))).toEqual({
      from: 'sem-sotaque <avisos@semsotaque.teamdbsolutions.com>',
      to: ['rodrigo@exemplo.dev'],
      reply_to: 'hello@teamdbsolutions.com',
      subject: 'Assunto',
      text: 'Texto',
    });
  });

  it('throws on a refusal with the status and nothing Resend wrote, which can carry the address', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_teste');
    resendResponde(403, { message: 'cannot send to rodrigo@exemplo.dev' });

    const erro = await correioDaResend()(mensagem).catch((e: unknown) => e);
    expect(erro).toMatchObject({ status: 403 });
    expect(String(erro)).not.toContain('rodrigo');
  });

  it('needs the key before anything is sent', () => {
    vi.stubEnv('RESEND_API_KEY', ' ');
    expect(() => correioDaResend()).toThrow('RESEND_API_KEY is not set');
  });
});
