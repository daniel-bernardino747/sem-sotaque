// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// Stripe's SDK, without the network: it only keeps what the Checkout was asked for.
const criar = vi.hoisted(() => vi.fn(async (_pedido: Record<string, unknown>) => ({ url: 'https://checkout.stripe.com/c/pay/inventado' })));
vi.mock('stripe', () => ({
  default: class {
    checkout = { sessions: { create: criar } };
  },
}));

const { cobranca, usarCobranca } = await import('./stripe');

beforeEach(() => {
  usarCobranca(null);
  criar.mockClear();
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_inventado');
  vi.stubEnv('STRIPE_PRICE_ID', 'price_inventado');
  vi.stubEnv('APP_URL', 'https://clio.example.com');
});
afterEach(() => {
  usarCobranca(null);
  vi.unstubAllEnvs();
});

it('the Checkout takes a promotion code, and asks for a card only when there is something to pay', async () => {
  const url = await cobranca().checkout({ contaId: 'conta-inventada', email: null, cliente: null });

  expect(url).toBe('https://checkout.stripe.com/c/pay/inventado');
  expect(criar).toHaveBeenCalledOnce();
  expect(criar.mock.calls[0][0]).toMatchObject({
    allow_promotion_codes: true,
    payment_method_collection: 'if_required',
    // As before: the one Price, card only, and the account on the session and on the subscription.
    mode: 'subscription',
    line_items: [{ price: 'price_inventado', quantity: 1 }],
    allowed_payment_method_types: ['card'],
    client_reference_id: 'conta-inventada',
    subscription_data: { metadata: { conta_id: 'conta-inventada' } },
  });
});
