// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

export type Linha = { av: string; cor: string; de: string; assunto: string; previa: ReactNode };

/** The rejections, from invented companies, top (newest) to bottom. `null` is the application nobody answered. */
export const LINHAS: (Linha | null)[] = [
  {
    av: 'M',
    cor: '#e6e1f3',
    de: 'Marlow Health · Talent',
    assunto: 'Your candidacy for Software Engineer II',
    previa: (
      <>
        Hi, unfortunately we&apos;ve decided to <mark>move forward with other candidates</mark> whose experience more closely
        aligns with the role.
      </>
    ),
  },
  {
    av: 'K',
    cor: '#dfeaf0',
    de: 'Kestrel Labs',
    assunto: 'Re: Full Stack Developer (Remote, LATAM)',
    previa: (
      <>
        After careful consideration, we will be moving forward with <mark>other candidates</mark> at this time. We wish you the
        best.
      </>
    ),
  },
  null,
  {
    av: 'O',
    cor: '#efe6dc',
    de: 'Oakfield Data',
    assunto: 'Thanks for applying',
    previa: (
      <>
        We received a large number of applications and have decided to proceed with <mark>other candidates</mark> for this
        position.
      </>
    ),
  },
  {
    av: 'B',
    cor: '#e2ece3',
    de: 'Brightloop Recruiting',
    assunto: 'Update on your application',
    previa: (
      <>
        Thank you for your time. While your background is impressive, we&apos;ve chosen to pursue <mark>other candidates</mark>.
      </>
    ),
  },
  {
    av: 'T',
    cor: '#f0e2e4',
    de: 'Tessellate',
    assunto: 'Your application: Platform Engineer',
    previa: (
      <>
        We appreciate your interest. The team has decided to move ahead with <mark>other candidates</mark> who better match our
        needs.
      </>
    ),
  },
  {
    av: 'H',
    cor: '#e4e7ee',
    de: 'Halvor Pay · no-reply',
    assunto: 'Senior Backend Engineer',
    previa: (
      <>
        Thank you for applying. We&apos;ve decided to <mark>move forward with other candidates</mark>. This mailbox is not
        monitored.
      </>
    ),
  },
];

/** The unread ones: every row but the unanswered application. Apart from the client component, so the server shell can read the number. */
export const NAO_LIDAS = LINHAS.filter(Boolean).length;
