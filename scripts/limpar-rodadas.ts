// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The free round's cleanup (step 30), once a day:
 *
 *     npm run limpar-rodadas -- [--simular]
 *
 * `--simular` only counts who would be warned and erased. Without it, the
 * warnings go out and the overdue accounts are ERASED for good. Exits 1 when
 * some account failed (the next run tries it again).
 */
import { parseArgs } from 'node:util';

import { cobranca } from '../src/assinatura/stripe.ts';
import { fecharDb } from '../src/db/client.ts';
import { correioDaResend } from '../src/rodada/correio.ts';
import { limparRodadas } from '../src/rodada/limpeza.ts';

const { values } = parseArgs({ options: { simular: { type: 'boolean', default: false } } });

try {
  const { avisadas, apagadas, falhas } = await limparRodadas({
    simular: values.simular,
    enviar: values.simular ? async () => {} : correioDaResend(),
    // Read only when there is an account to erase: simulating needs no Stripe.
    cobranca: { fecharCheckouts: (contaId) => cobranca().fecharCheckouts(contaId) },
  });
  console.log(`${values.simular ? 'simulação: ' : ''}${avisadas} avisadas, ${apagadas} apagadas, ${falhas} falhas`);
  if (falhas > 0) process.exitCode = 1;
} finally {
  await fecharDb();
}
