// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The sign-in cookie (step 20). It holds a random value; the database keeps
 * only its SHA-256 (`acessos`), so "Sair" and erasing the account end it on
 * the server, not just in the browser.
 */
import { opcoesDoCookie } from '@/cookie';
import { VALIDADE_ACESSO_S } from '@/db/contas';

export const COOKIE_CONTA = 'sem_sotaque_conta';

export const OPCOES_COOKIE_CONTA = opcoesDoCookie(VALIDADE_ACESSO_S);
