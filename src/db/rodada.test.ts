// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { randomUUID } from 'node:crypto';

import { afterAll, describe, expect, inject, it } from 'vitest';

import { fecharDb } from './client';
import {
  aceitarConsentimentoCompleto,
  apagarSessao,
  contaLocal,
  entrar,
  gravarAssinatura,
  podeFazerRodada,
  registrarConsentimento,
  sessaoDaConta,
  usarRodada,
  type Perfil,
} from './index';

const semBanco = !inject('bancoDisponivel');

afterAll(fecharDb);

const emailNovo = () => `${randomUUID()}@exemplo.dev`;

/** An invented person signed in with GitHub or Google; the account's id. */
async function conta(email: string | null, provedor: Perfil['provedor'] = 'github'): Promise<string> {
  const r = await entrar({ provedor, idNoProvedor: randomUUID(), email, nome: 'Rodrigo' });
  if (r.tipo !== 'entrou') throw new Error(`expected to sign in, got ${r.tipo}`);
  return r.conta.id;
}

describe.skipIf(semBanco)('the free round', () => {
  it('is once per account', async () => {
    const id = await conta(emailNovo());
    expect(await podeFazerRodada(id)).toBe(true);

    expect(await usarRodada(id)).toBe(true);
    expect(await podeFazerRodada(id)).toBe(false);
    expect(await usarRodada(id)).toBe(false);
  });

  it('is once per e-mail, whatever the provider or the case', async () => {
    const email = emailNovo();
    const github = await conta(email, 'github');
    const google = await conta(email.toUpperCase(), 'google');

    expect(await usarRodada(github)).toBe(true);
    expect(await podeFazerRodada(google)).toBe(false);
    expect(await usarRodada(google)).toBe(false);
  });

  it('needs an e-mail, for the warning before the cleanup', async () => {
    for (const email of [null, ' ']) {
      const id = await conta(email);
      expect(await podeFazerRodada(id)).toBe(false);
      expect(await usarRodada(id)).toBe(false);
    }
  });

  it('is not for the account of MODO=local', async () => {
    const { id } = await contaLocal();
    expect(await podeFazerRodada(id)).toBe(false);
    expect(await usarRodada(id)).toBe(false);
  });

  it('is not for an account that is gone', async () => {
    expect(await podeFazerRodada(randomUUID())).toBe(false);
    expect(await usarRodada(randomUUID())).toBe(false);
  });

  it('lets one request through when several come at once', async () => {
    const email = emailNovo();
    const github = await conta(email, 'github');
    const google = await conta(email, 'google');

    const pedidos = await Promise.all([github, google, github, google].map(usarRodada));
    expect(pedidos.filter(Boolean)).toHaveLength(1);
  });

  it('is erased with the account, which frees the e-mail', async () => {
    const email = emailNovo();
    const primeira = await conta(email);
    await usarRodada(primeira);

    const sessao = await sessaoDaConta(primeira);
    await apagarSessao(sessao!.id);

    expect(await podeFazerRodada(await conta(email))).toBe(true);
  });

  // The cleanup erases the whole account: whoever already uses the app would lose the career they told (R2, R11).
  it('is not for who already accepted another consent', async () => {
    for (const versao of ['v1', 'v4', 'v1-en', 'v4-en', 'local']) {
      const id = await conta(emailNovo());
      await registrarConsentimento((await sessaoDaConta(id))!.id, versao);
      expect(await podeFazerRodada(id)).toBe(false);
      expect(await usarRodada(id)).toBe(false);
    }
  });

  it('is for who accepted only its own consent, in either language', async () => {
    for (const versao of ['rodada-v1', 'rodada-v1-en']) {
      const id = await conta(emailNovo());
      await registrarConsentimento((await sessaoDaConta(id))!.id, versao);
      expect(await podeFazerRodada(id)).toBe(true);
      expect(await usarRodada(id)).toBe(true);
    }
  });

  it('is not for who has ever subscribed, even after it ended', async () => {
    for (const status of ['active', 'canceled']) {
      const id = await conta(emailNovo());
      await gravarAssinatura(
        { id: `evt_${randomUUID()}`, tipo: 'customer.subscription.updated' },
        {
          id: `sub_${randomUUID()}`,
          cliente: `cus_${randomUUID()}`,
          status,
          inicio: new Date('2026-01-01T00:00:00Z'),
          fim: new Date('2026-04-01T00:00:00Z'),
          contaId: id,
        },
      );
      expect(await podeFazerRodada(id)).toBe(false);
      expect(await usarRodada(id)).toBe(false);
    }
  });
});

describe.skipIf(semBanco)('the whole consent after the free round', () => {
  it('replaces the text, keeping where the person was and the reading choice', async () => {
    const id = await conta(emailNovo());
    const sessaoId = (await sessaoDaConta(id))!.id;
    const rodada = await registrarConsentimento(sessaoId, 'rodada-v1', true);

    await aceitarConsentimentoCompleto(sessaoId, 'v4');
    expect(await sessaoDaConta(id)).toMatchObject({
      estado: 'consentiu',
      textoConsentimentoVersao: 'v4',
      podeLerEm: rodada.podeLerEm,
    });
  });

  it('replaces the text of the round read in English, with the language of the new one', async () => {
    const id = await conta(emailNovo());
    const sessaoId = (await sessaoDaConta(id))!.id;
    await registrarConsentimento(sessaoId, 'rodada-v1-en');

    await aceitarConsentimentoCompleto(sessaoId, 'v4-en');
    expect(await sessaoDaConta(id)).toMatchObject({ textoConsentimentoVersao: 'v4-en', podeLerEm: null });
  });

  it('changes nothing for who has not accepted the text of the round', async () => {
    const novo = await conta(emailNovo());
    await aceitarConsentimentoCompleto((await sessaoDaConta(novo))!.id, 'v4');
    expect(await sessaoDaConta(novo)).toMatchObject({ estado: 'novo', textoConsentimentoVersao: null });

    const antigo = await conta(emailNovo());
    const { id } = (await sessaoDaConta(antigo))!;
    await registrarConsentimento(id, 'v3');
    await aceitarConsentimentoCompleto(id, 'v4');
    expect(await sessaoDaConta(antigo)).toMatchObject({ textoConsentimentoVersao: 'v3' });
  });
});
