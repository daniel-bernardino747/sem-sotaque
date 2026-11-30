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

/** The fields of a Postgres error that say what failed, with no value in them. */
const DO_POSTGRES = [
  'code',
  'severity',
  'schema_name',
  'table_name',
  'column_name',
  'data_type_name',
  'constraint_name',
  'routine',
] as const;

/** A copy: postgres.js locks the query and its values into the error it makes. */
function semValores(causa: unknown): unknown {
  if (!(causa instanceof Error) || causa.name !== 'PostgresError') return causa;
  const original = causa as Error & Partial<Record<(typeof DO_POSTGRES)[number], string>>;
  const copia = new Error(`Postgres error ${original.code}`);
  copia.name = causa.name;
  for (const campo of DO_POSTGRES) {
    if (original[campo] !== undefined) Object.assign(copia, { [campo]: original[campo] });
  }
  copia.stack = `${copia.name}: ${copia.message}`;
  return copia;
}

const causas = new WeakMap<DrizzleQueryError, unknown>();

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
