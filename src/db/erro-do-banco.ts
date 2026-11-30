// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Takes the values out of every database error, where it is made: whoever
 * logs it later (Next too, for what no code handled) has nothing to print.
 * Drizzle puts the query's values in the message and in `params`; Postgres
 * may quote a value in its message and the whole row in `detail`. What stays
 * is the SQL, with `$1` for each value, and Postgres's code and names.
 */
import { DrizzleQueryError } from 'drizzle-orm/errors';

/** The fields of a cause that say what failed, with no value in them. */
const CAMPOS = [
  'code',
  'severity',
  'schema_name',
  'table_name',
  'column_name',
  'data_type_name',
  'constraint_name',
  'routine',
] as const;

/**
 * A copy of any cause, whatever its class: the production build shortens
 * `PostgresError` to a letter, so its name says nothing. And not the cause
 * itself: postgres.js locks the query and its values into it.
 */
function semValores(causa: unknown): Error | undefined {
  if (typeof causa !== 'object' || causa === null) return undefined;
  const original = causa as Partial<Record<(typeof CAMPOS)[number], unknown>>;
  const copia = new Error(`database error ${String(original.code ?? '?')}`);
  copia.name = 'ErroDoBanco';
  for (const campo of CAMPOS) {
    if (original[campo] !== undefined) Object.assign(copia, { [campo]: original[campo] });
  }
  copia.stack = `${copia.name}: ${copia.message}`;
  return copia;
}

const causas = new WeakMap<DrizzleQueryError, Error | undefined>();

/**
 * Drizzle's constructor assigns `params` and `cause`, then captures the stack.
 * These setters catch both before that, so the stack has no values either.
 * `erro-do-banco.test.ts` fails if an update changes that.
 */
export function tirarValoresDosErros(): void {
  Object.defineProperties(DrizzleQueryError.prototype, {
    params: {
      configurable: true,
      get: () => undefined,
      set(this: DrizzleQueryError) {
        this.message = `Failed query: ${this.query}`;
      },
    },
    cause: {
      configurable: true,
      get(this: DrizzleQueryError) {
        return causas.get(this);
      },
      set(this: DrizzleQueryError, causa: unknown) {
        causas.set(this, semValores(causa));
      },
    },
  });
}
