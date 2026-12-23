# CLAUDE.md

Quranic vocabulary flashcard web app (FSRS spaced repetition). See README.md
for stack, commands and decision log.

## Collaboration rules

- Build step by step. Present options + trade-offs and wait for validation
  before any structural decision or significant feature.
- Explain important concepts; the owner is a data scientist (Python, uv)
  learning web development. Discussions in French; code, comments and commit
  messages in English.
- No over-engineering, no premature abstraction, no unvalidated features.
- Never add a dependency without justifying it.
- After each step: verify (`npm test`, `npm run lint`, `npm run build`),
  summarise what was done, how to test it, remaining limitations.
- Commit after each validated step, Conventional Commits.
- Never create a remote repo, deployment pipeline or remote infrastructure
  without explicit approval. Never commit secrets (`.env*` is ignored).

## Data rules

- `data/raw/` is read-only: never modify, regenerate or "fix" translations.
- Never generate or rewrite translations with an LLM.
- Transliteration is the one generated field (rules in `scripts/vocab/transliterate.ts`);
  show it on the card back only, never on the front by default.
- Preserve `lemma_id`, Arabic diacritics, UTF-8, metadata and provenance.
- Transformations go through `npm run build:vocab` (`scripts/vocab/transform.ts`);
  `src/data/vocab.json` is generated — never edit it by hand.
- User progress references `lemma_id` only, so the dataset can evolve.

## Architecture

- `src/domain/`: pure TypeScript logic (scheduler, queue, progress stats),
  independent from React and storage; covered by Vitest tests.
  `srs.ts` is the only file allowed to import `ts-fsrs`.
- `src/storage/`: localStorage repository (source of truth on the device) and
  optional Supabase cloud copy (`cloud.ts`, one JSON row per user, RLS in
  `supabase/schema.sql`); devices are reconciled by `merge.ts` (tested).
  Schema changes go through the SQL file and the Supabase SQL editor.
  Stored JSON has `schemaVersion` — bump it and migrate if the shape changes.
- `src/ui/`: React screens; no business rules there (put them in domain + tests).
- Only the daily "Apprendre" session records FSRS answers; practice and games never do.
- Static SPA, no backend, no router.
- Visual check: Playwright screenshots (installed outside the repo, not a dependency).

## Known dataset facts

- 556 entries; `مَا` appears twice (noun rank 12, particle rank 20) → needs a
  disambiguation hint on the card front.
- `الـ` (rank 2) has 0 % coverage share by design.
- ts-fsrs v6 cards hold `Date` objects: (de)serialise via `serializeCard` / `deserializeCard`.
- For verbs, `part_of_speech_en` holds tense codes (`IMPF,PERF`) → mapped to
  `partOfSpeech: null`. A few non-verbs also hold raw codes (`NEG`, `FUT`, `EXL`,
  `M`, `INTG,COND`): don't display `partOfSpeech` as-is without a mapping.
- Booleans are stored as strings (`True`/`False`, `yes`/`no`).
