// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/*
 * PROTÓTIPO — jogar fora. O mapa de uma experiência com dados inventados, sem
 * login, para ver as variantes da linha (`?variante=hoje|a|b|c|d`). Só fora
 * de produção.
 */

import { notFound } from 'next/navigation';

import { FONTES } from '@/app/_visual/fontes';
import { rotuloDoPonto, type Experiencia, type Historia, type Ponto } from '@/curriculo/zoom';

import { varianteDe } from '../casa/_telas/prototipo-linha';
import { MapaDaExperiencia } from '../casa/_telas/zoom';

import '@/app/_visual/tokens.css';
import '@/app/_visual/componentes.css';
import '@/app/_visual/moldura.css';

export const metadata = { robots: { index: false, follow: false } };

let id = 0;
const ponto = (texto: string, origem: Ponto['origem']): Ponto => ({ id: `p${++id}`, texto, rotulo: rotuloDoPonto(texto), origem });

const historia = (numero: number, nome: string, bullets: string[], pontos: Ponto[]): Historia => ({
  id: `h${numero}`,
  nome,
  enunciado: '',
  originais: [],
  numero,
  cor: numero,
  bullets,
  pontos,
});

const EXPERIENCIA: Experiencia = {
  id: 'exemplo',
  nome: 'Fintech Exemplo',
  cargo: 'Mid-Level Fullstack Developer (Remote)',
  periodo: { de: '2025', ate: '2026' },
  conclusao: null,
  pulada: false,
  bullets: 4,
  historias: [
    historia(
      1,
      'Cut the weekly invoice reconciliation for a logistics client…',
      [
        'Cut the weekly invoice reconciliation from ~3 h by hand to 10 min with a script that matches carrier invoices to orders and flags 6 kinds of mismatch for review.',
      ],
      [ponto('Reconciliation automated end to end', 'qualitativo')],
    ),
    historia(
      2,
      'Cut a nightly email send to 20,000 customers from ~40 to 8–10 min…',
      ['Cut a nightly email send to 20,000 customers from ~40 to 8–10 min with a queue and retries, replacing a paid tool.'],
      [ponto('40 → 8–10 min for 20,000 customers', 'afirmado'), ponto('Paid tool replaced', 'qualitativo')],
    ),
    historia(
      3,
      'Built the internal dashboard the sales team uses every day',
      ['Built the internal dashboard the sales team checks every morning, with 12 reports that used to be exported by hand each week.'],
      [
        ponto('12 reports', 'afirmado'),
        ponto('~4 h a week saved', 'estimado'),
        ponto('Daily use by sales', 'qualitativo'),
        ponto('30 users', 'afirmado'),
        ponto('Zero exports by hand', 'qualitativo'),
        ponto('~R$ 3 mil/mês', 'estimado'),
        ponto('2 weeks to ship', 'afirmado'),
        ponto('99.9% uptime', 'afirmado'),
        ponto('Adopted by finance too', 'qualitativo'),
        ponto('5 teams', 'afirmado'),
      ],
    ),
    historia(4, 'Migrou o monólito de propostas para filas', [], [ponto('Menos travamentos no fim do mês', 'qualitativo')]),
    historia(5, 'Mentoria dos estagiários', [], []),
  ],
};

export default async function PrototipoDaLinha({ searchParams }: { searchParams: Promise<{ variante?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <div className={`clio-base clio-app ${FONTES}`}>
      <div className="clio-corpo">
        <main className="clio-tela">
          <MapaDaExperiencia experiencia={EXPERIENCIA} variante={varianteDe((await searchParams).variante)} />
        </main>
      </div>
    </div>
  );
}
