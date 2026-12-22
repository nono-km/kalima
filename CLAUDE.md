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
- Preserve `lemma_id`, Arabic diacritics, UTF-8, metadata and provenance.
- Transformations go through `npm run build:vocab` (`scripts/vocab/transform.ts`);
  `src/data/vocab.json` is generated — never edit it by hand.
- User progress references `lemma_id` only, so the dataset can evolve.

## Architecture

- `src/domain/`: pure TypeScript logic (scheduler, queue, progress stats),
  independent from React and storage; covered by Vitest tests.
- Storage behind a small interface: localStorage now, Supabase later.
- Static SPA, no backend.

## Known dataset facts

- 556 entries; `مَا` appears twice (noun rank 12, particle rank 20) → needs a
  disambiguation hint on the card front.
- `الـ` (rank 2) has 0 % coverage share by design.
- For verbs, `part_of_speech_en` holds tense codes (`IMPF,PERF`) → mapped to
  `partOfSpeech: null`. A few non-verbs also hold raw codes (`NEG`, `FUT`, `EXL`,
  `M`, `INTG,COND`): don't display `partOfSpeech` as-is without a mapping.
- Booleans are stored as strings (`True`/`False`, `yes`/`no`).
