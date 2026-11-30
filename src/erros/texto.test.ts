// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import { ErroLlm } from '../llm/cliente';

import { textoDoErro } from './texto';

const COM_TEXTO = 'falhou em "Reduzi o fechamento da Padaria Fictícia"';

describe('textoDoErro', () => {
  it('hosted, says the class and the code of an error, never its message', () => {
    expect(textoDoErro(new TypeError(COM_TEXTO), 'hospedado')).toBe('TypeError');
    expect(textoDoErro(new ErroLlm('recusa', COM_TEXTO), 'hospedado')).toBe('ErroLlm (recusa)');
    expect(textoDoErro(COM_TEXTO, 'hospedado')).toBe('string');
  });

  it('hosted, takes the code from the cause when the error has none', () => {
    const erro = new Error(COM_TEXTO, { cause: Object.assign(new Error(COM_TEXTO), { code: '23505' }) });
    expect(textoDoErro(erro, 'hospedado')).toBe('Error (23505)');
  });

  it('in MODO=local, keeps the message: whoever runs it sees the terminal', () => {
    expect(textoDoErro(new Error('quebrou'), 'local')).toBe('quebrou');
  });
});
