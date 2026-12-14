// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The Skills catalogue (step 42, decision S1): the practices and concepts a
 * résumé's Skills section may name. Never a tool (a technology goes to the
 * stack line of the job that used it), never a soft skill, never a language.
 *
 * A Skills item is one of these, cited by its id, with the Accomplishments
 * that prove it (`sources`, the audit trail, never printed). The model picks
 * the ones the records prove and may word them in the job posting's own
 * words; it never adds one that is not here. `geral` entries fill the general
 * résumé; the others enter only when a job posting asks for them.
 */
export interface Skill {
  id: string;
  /** How the page says it when the posting has no words of its own for it. */
  en: string;
  /** Fills the general résumé, in this order; `false` only when a posting asks for it. */
  geral: boolean;
}

export const SKILLS: readonly Skill[] = [
  { id: 'automated-testing', en: 'Automated testing', geral: true },
  { id: 'code-review', en: 'Code review', geral: true },
  { id: 'debugging', en: 'Debugging and bug fixing', geral: true },
  { id: 'ai-assisted-development', en: 'AI-assisted development', geral: true },
  { id: 'llm-output-validation', en: 'LLM output validation', geral: true },
  { id: 'performance-optimisation', en: 'Performance optimisation', geral: true },
  { id: 'legacy-migration', en: 'Legacy system migration', geral: true },
  { id: 'ci-coverage-gate', en: 'CI with a coverage gate', geral: true },
  { id: 'rest-apis', en: 'REST APIs', geral: true },
  { id: 'message-queues', en: 'Message queues', geral: true },
  { id: 'database-indexing', en: 'Database indexing', geral: true },
  { id: 'containerisation', en: 'Containerisation', geral: true },
  { id: 'ssr', en: 'SSR (server-side rendering)', geral: true },
  { id: 'user-stories', en: 'User stories with acceptance criteria', geral: false },
  { id: 'scrum-kanban', en: 'Scrum and Kanban', geral: false },
  { id: 'lgpd', en: "LGPD (Brazil's data-protection law)", geral: false },
  { id: 'row-level-security', en: 'Row-level security', geral: false },
  { id: 'rag', en: 'RAG (retrieval-augmented generation)', geral: false },
  { id: 'event-driven-architecture', en: 'Event-driven architecture', geral: false },
  { id: 'payment-integration', en: 'Payment integration', geral: false },
  { id: 'cloud-failover', en: 'Cloud failover', geral: false },
  { id: 'responsive-design', en: 'Responsive design', geral: false },
  { id: 'adrs', en: 'Architecture decision records (ADRs)', geral: false },
  { id: 'error-monitoring', en: 'Production error monitoring', geral: false },
  { id: 'bug-triage', en: 'Bug triage and reproduction', geral: false },
  { id: 'api-testing', en: 'API testing', geral: false },
  { id: 'monorepos', en: 'Monorepos', geral: false },
  { id: 'mcp-servers', en: 'MCP servers', geral: false },
  { id: 'design-system', en: 'Design system', geral: false },
  { id: 'real-time', en: 'Real-time features', geral: false },
  { id: 'ddd', en: 'DDD (Domain-Driven Design)', geral: false },
  { id: 'clean-architecture', en: 'Clean Architecture', geral: false },
  { id: 'cqrs', en: 'CQRS', geral: false },
  { id: 'microservices', en: 'Microservices', geral: false },
];

export const SKILL_IDS = new Set(SKILLS.map((s) => s.id));

/** The title of the Skills section on the page. */
export const SKILLS_TITLE = 'Skills';

/** The catalogue as the selection and the rewrite read it: one line per entry. */
export function catalogoComoTexto(): string {
  return SKILLS.map((s) => `- ${s.id}: ${s.en}${s.geral ? '' : ' (only when the job posting asks for it)'}`).join('\n');
}
