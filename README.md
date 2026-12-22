# Quran Vocab (working title)

A responsive web app to learn the most frequent lemmas of the Qur'an with
flashcards and spaced repetition (FSRS).

> Status: **step 1 — data pipeline**. The app shows a debug list of the vocabulary.

## Goals

- Learn Qur'anic vocabulary in decreasing frequency order.
- Arabic → French (default) or English flashcards, no transliteration.
- Real spaced repetition with [FSRS](https://github.com/open-spaced-repetition).
- Mobile-first, minimal, focused UI.

Lexical coverage figures shown by the app are **theoretical lexical coverage**,
never a percentage of actual understanding of the Qur'an.

## Tech stack

| Concern        | Choice                     | Why                                                        |
| -------------- | -------------------------- | ---------------------------------------------------------- |
| UI             | React 19 + TypeScript      | Mature ecosystem, strong typing                            |
| Build / dev    | Vite                       | Fast dev server, outputs static files                      |
| Tests          | Vitest                     | Vite-native test runner (pytest equivalent)                |
| Lint           | oxlint                     | Shipped by the Vite template, fast, zero config            |
| SRS (planned)  | `ts-fsrs`                  | Reference FSRS implementation, maintained                  |
| Storage        | Browser `localStorage` (MVP) → Supabase (later) | No server needed for the MVP           |

The app is a **static single-page application**: `npm run build` produces plain
files (`dist/`) that any static host can serve. All logic runs in the browser.
No dedicated backend is planned for the MVP.

## Getting started

Requirements: Node.js ≥ 20 (npm ships with it).

```bash
npm install        # install dependencies (like `uv sync`)
npm run dev        # dev server on http://localhost:5173
npm test           # run tests once
npm run test:watch # run tests on file change
npm run build:vocab # regenerate src/data/vocab.json from data/raw
npm run lint       # lint
npm run build      # type-check + production build into dist/
```

To test on a phone on the same Wi-Fi: `npm run dev -- --host`, then open the
"Network" URL printed in the terminal.

## Project layout

```
data/raw/        original dataset, never modified
scripts/         data scripts (run with Node, no extra tooling)
  vocab/         raw → app vocabulary: validation + transformation (tested)
public/          static assets served as-is
src/
  data/          generated vocab.json (committed, do not edit by hand)
  domain/        pure business logic and types (SRS, queue, progress)
  App.tsx        UI entry point
```

## Dataset

`data/raw/` holds the reference dataset, **kept intact**:

| File                    | SHA-256                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| `quran_vocab_v1_1.csv`  | `0327c317ec6e2a52dfac3c57910492656246bb5c46185c1b91e0519f5be9cbb8` |
| `quran_vocab_v1_1.json` | `0c1137d90b98eb421b2e991307686c7fa83cf18160d12f62a7d8cba0e332dcc4` |

- 556 entries (version 1.1), ranked by decreasing frequency, unique `lemma_id`.
- The JSON holds the same 556 entries as the CSV (verified field by field)
  plus a `metadata` block, with numeric fields already typed.
- Theoretical lexical coverage of the full list: 85.45 %.
- Licence declared in the metadata: **GPL-3.0-or-later** (derived from the
  Quranic Arabic Corpus).
- Translations were written and reviewed with AI assistance and cross-checked
  against sources, without validation by a specialist.

### Data pipeline

`npm run build:vocab` reads `data/raw/quran_vocab_v1_1.json`, validates it and
writes `src/data/vocab.json`, the only file the app loads.

- **Validation** (fails with the full list of problems): entry count vs
  metadata, contiguous ranks, unique well-formed ids, required translations,
  Arabic letters and NFC normalisation, known categories, `verb_form` on verbs
  only, decreasing occurrences, boolean flags.
- **Transformation**: keeps only the fields the app needs, renames them in
  camelCase, turns empty strings into `null` and `yes`/`no` into booleans.
  Text values (Arabic, translations, notes) are copied verbatim.
  Provenance fields stay in `data/raw/`.
- The generated file is committed; a test fails if it is out of date.

## Technical decisions

| Date       | Decision                                                                 |
| ---------- | ------------------------------------------------------------------------ |
| 2026-12-22 | Static SPA: Vite + React + TypeScript, no backend for the MVP.           |
| 2026-12-22 | FSRS via an existing library (`ts-fsrs`), not a custom implementation.   |
| 2026-12-22 | Local persistence first; Supabase (magic link auth, sync) after the MVP. |
| 2026-12-22 | User progress keyed by `lemma_id`, stored apart from vocabulary content. |
| 2026-12-22 | Data scripts written in TypeScript (single toolchain).                   |
| 2026-12-23 | Raw JSON (not CSV) is the pipeline input: same data, typed numbers, metadata. |
| 2026-12-23 | Hand-written validation, no schema library.                             |
| 2026-12-22 | Hosting deferred; Cloudflare Pages or Vercel are the leading candidates. |
