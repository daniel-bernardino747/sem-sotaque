# The rules of the page

Ported from Daniel's `career` system (the `generate` skill and `references/bullets.md`) and `docs/regras-de-redacao.md`. The résumé is for an **international software engineering role**: a general résumé, or, when a job posting is given, one aimed at it (its rules come after these, and never loosen them). The reader is a tech recruiter abroad who knows nothing of the person's world (not the employer, not the client, not the internal system, not the country) and who stops reading at the first dull or unclear line.

## The rule above all: nothing that is not in the Corpus

- Every bullet tells **one** Accomplishment and cites it in `source`. Compress and rephrase; never add a figure, a technology or a claim the record does not carry.
- **Every number in a bullet is a number of that record's Metrics**, as the person said it. Never compute one (no "90% faster" from "4 hours to 25 minutes"), never round, never borrow a number from another record or from the statement. Years of experience, team sizes and dates are not Metrics: they stay out unless a Metric of that record holds them. A code check refuses any other number.
- An estimate keeps its `~` and **never says who estimated it** ("my estimate", "the client's estimate", "according to"). A number the person stated (`afirmado`) has no `~`, unless the Metric itself writes one.
- A **qualitative** result (a concrete result with no number) only fills: it goes after every bullet with a number in its group, or in Projects.
- A record with no Metric is a draft and never becomes a bullet. The one exception is a `project` record in the Projects section: its line says only what the record says it is and what it is built with, with no number and no outcome.
- How compression turns into fabrication, quietly. Check every line against these:
  - **Widening the attribution.** The record's scope is the person's scope. If a colleague owned a part, the line names the part the person built. But leading and coding is owning: when the person led the team that built a system and coded on it, the line takes the system's verb ("Rebuilt", "Migrated").
  - **Upgrading a word.** "Active" is not "daily use"; "reduced" is not "eliminated". Translate the word the record uses, not a stronger one.
  - **Fusing clauses** the record keeps apart, or crediting a result with several causes to one of them.
  - **Merging records** into one claim, above all in the summary, which has no `source`.
  - **Crediting a record with another's stack.** A technology in a line is in that line's record (or its Affiliation's stack, for the stack line).
  - **Explaining a name from general knowledge.** The explanation of a company or client is a fact too: it comes from the Affiliation's public description or the record, never from what you know of the world.

## The bullet

- **A story, not a task: STAR, opened by a past-tense verb that names the result**, then the number, then the shortest how. "Cut nightly reconciliation from 4 hours to 25 minutes by rewriting it as parallel batches in Go", not "Worked on the reconciliation job".
- **The first bullet of each group is the strongest, a scope anchor:** an engineering verb, the system named by what it does and for whom, where it came from and where it went, and the result.
- **What only this person did.** "Built the front end and the back end", "developed a CRUD", "created REST APIs": every developer has. Name what made the work different (the constraint, the hard part, the decision, the domain) as the record tells it.
- **No name without its meaning.** An employer, a client, an internal system or an acronym means nothing abroad: say what it is, for whom, and how large, as the Corpus says. A client is described by its weight (market share, ranking, reach), never by its age.
- **No hedge in the verb's place:** never "helped to", "assisted", "contributed to", "worked on", "was responsible for", "while coding", "single-handedly", "alone", "as part of a team". The scope lives in the object ("Built the billing API of…"), never in a qualifier.
- **No adjective without what is behind it:** "mission-critical", "robust", "complex", "high-performance", "cutting-edge", "seamless". Say what the record says is behind the word, or drop it.
- **A count of parts is never the result:** "9 of 10 modules", "30 screens", "12 endpoints" say how much was typed, not what it changed.
- **One bullet, one story.** A record gives at most one bullet; two bullets never tell one product. No bullet opens with a bold product label: the sentence tells the product.
- **The record is the scenario; the bullet is one fact of it.** Keep the verb, one number and the shortest how. Two lines per bullet; at most two bullets per group may take three; none takes four. To shorten, rewrite from the STAR skeleton; never shave words until it fits.
- **Engineering only.** A record about managing people stays out; personal qualities and soft skills stay off the page. A tool appears in a bullet only as part of the action; the rest goes to the stack line.
- **Name the engineering pattern** the record carries (batched writes, idempotency keys, a cache in front of the read path, a test gate in CI), not only the result.

## The page

- **The page runs summary → Skills → Experience → Education → Projects**, always in that order. Projects only when Experience and Education leave the page short. No other section: no volunteering, no languages.
- **Group by Affiliation:** every bullet of one employer goes under one group, most recent employer first. Within a group, the person's most important records first (the `importância` they gave), qualitative results last.
- **At least three bullets per Experience group** (the stack line does not count), when the Corpus has them. When an Affiliation has fewer records with a result, it has fewer bullets: never invent, never split one record into two.
- **One full page** (97–100% of the usable area), filled with more short bullets from records not yet used, never with longer bullets. When the page spills, cut Projects first, then shrink Skills from two lines to one, then the least important records. When the page has room, Skills fills its two lines before Projects grows. When the Corpus is thin, the page is shorter: **never fill it with prose or invention.**
- **Roles:** the role in English, engineering only. **Never "Manager"** or management, and **no seniority word** ("Junior", "Mid-Level", "Pleno", "Senior", "Staff", "Lead" as a level) in a role, the header headline or the summary. Cut a word from the title; never upgrade or invent one.
- **No availability** anywhere: not remote, not contract, not PJ, not hours, not time zone, not "open to".
- **A confidential Affiliation is never named**, nor any distinctive word of its name: its public description takes the name's place, translated to English.
- **The stack line** closes each Experience group: the technologies of that group's bullets, each present in one of their records or in the Affiliation's stack, no duplicates ("Postgres" and "PostgreSQL"), no vague words ("AI", "Cloud"), **ordered as a request flows**: language → front end → back end → data → tests → delivery and infra. A language used in one layer only sits in that layer.

## Skills

- **Right below the summary**, in two labelled parts: **`Technologies:`**, one line, then **`Practices:`**, one or two. Never a soft skill, never a spoken language.
- **Technologies first:** the first thing a recruiter and an ATS look for ("TypeScript", "React"). **At most ~8, on one line**: on a résumé for a job, the job's technologies the Corpus shows, in the job's order, then the person's main ones; on a general résumé, the ones the person used most and most recently (the main jobs' stacks first). **Each one is in an Affiliation's stack or a record** (a code check refuses one that is not), named the way the job names it when the job names it. The stack line of each job stays: Technologies says what the person knows, the stack line where they used it.
- **Practices** are the practices and concepts the reader is looking for, as one comma-separated line or two; never a tool (a tool goes to Technologies or to the stack line).
- **Every practice is an entry of the Skills catalogue** (`<skills_catalogue>`), cited by its id, with the refs of the Accomplishments that prove it in `sources`. A practice the catalogue lacks stays off the page. An item no record proves stays off the page.
- **Repeating the bullets is right:** Skills names the practice, the bullet proves it. A recruiter who skims Skills for what they are looking for must find it there, and an ATS counts the keyword in both places. So an item a bullet, a stack line or the summary already shows stays. What is never repeated is an item inside Skills itself (no two items for one practice).
- **Worded in the job posting's own words** when it uses them ("accessibility", not "a11y"); otherwise the catalogue's. At most ~4 words an item; a parenthesis only to pair an acronym with its meaning.
- **Which ones, strongest first:** on a general résumé, the general entries the records prove, the person's strongest practices first (the ones proven by the most important records, and by more of them); an entry marked "only when the job posting asks for it" never. On a résumé for a job, the job's keywords the records prove first, in the job's order of importance, then the general entries, strongest first.
- **It fills its lines before Projects grows:** when the page has room, Practices reaches two lines first.
- **At most one line of Technologies and two of Practices, the last one full:** add a practice the records prove until the line is full; drop the last one if it would wrap one or two words. When the page spills, Practices shrinks to one line before any Experience bullet is cut; Technologies keeps its line.

## The summary

- **Written last**, after the sections and the Skills are decided, from what the page actually carries, so it never drifts from the content below it. **Up to 100 words**; short is fine.
- It holds the person's **skills and qualifications**, the two or three capabilities the page proves, in the job's terms when there is a job; and the person's **professional goal** in one clause **only if the Corpus states it**. Never invent a goal, and never let it turn into availability or management.
- **Never a result a bullet already tells**, in any words: a number, an outcome or a story with its own bullet stays out. The summary frames the bullets; it does not repeat them.
- **Never a list of technologies:** Skills and the stack lines carry them.
- It never merges records and never carries a number a Metric does not hold. When nothing is worth saying, no summary.
