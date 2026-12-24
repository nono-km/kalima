# Kalima

A responsive web app to learn the most frequent lemmas of the Qur'an with
flashcards and spaced repetition (FSRS).

*Kalima* (كَلِمَة) means "word".

> Live at **https://nono-km.github.io/kalima/** (GitHub Pages, deployed on each
> push to `main`). Optional account and sync with Supabase.

## Features

- **Apprendre** — daily session: due reviews first, then new words in frequency
  order (limited per day). A new word is first *discovered* on a flashcard
  (front: Arabic + Listen; back: everything else; then *Je retiens*), then quizzed two steps later with a 4-choice question whose
  result is its first FSRS rating (right = *Correct*, wrong = *À revoir*).
  Reviews are self-rated flashcards: tap the card (or press Space) to reveal,
  rate with *À revoir / Difficile / Correct / Facile* (keys 1–4); each button
  shows when the card will come back. When the day is done: a matching game on
  today's new words, and *Apprendre 5 mots de plus* to go beyond the daily
  limit (or raise the goal once all its words are discovered).
- **S'entraîner** — free practice, as often as wanted, on a chosen set (words in
  progress, difficult, today's, all studied) with flashcards, multiple choice,
  listening or matching. **Never changes the FSRS schedule.**
- **Lexique** — all 556 words with their status; search in Arabic (vowels
  ignored, also matches the root), French/English or transliteration (accents
  ignored); a sheet per word.
- **Card** — front: vocalised lemma only (plus a category hint for homographs
  such as مَا) and a *Listen* button (available on both sides). Back: Latin
  transliteration (can be hidden), main translation, other senses, root,
  nature, frequency, optional linguistic note.
- **Progress** — acquired / learning / not started vs the goal, due today,
  theoretical lexical coverage, activity over 30 days.
- **Account (optional)** — sign in with a one-time code sent by email to sync
  progress across devices (Supabase). Without an account, everything stays in
  the browser as before.
- **Settings** — goal (100 / 250 / 500 / 556 words), new words per day,
  language (FR/EN: the whole interface and the translations), backup
  export/import, reset.
- Installable on a phone home screen (web app manifest).

## Design

Night theme inherited from the V1 (Expo) app, simplified for the web:
near-black background, warm ivory text and a single amber "light" reserved for
actions, key numbers and the current tab. The vocalised Arabic word is the
hero (Amiri Quran, very large). Buttons are *keys*: a face resting
on a darker ledge that sinks when pressed. Numbers and titles use Space
Grotesk; body text uses the system font. Sessions are full screen with a
progress bar. Tokens live at the top of `src/index.css`.

## Goals

- Learn Qur'anic vocabulary in decreasing frequency order.
- Arabic → French (default) or English flashcards, no transliteration on the front.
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
| SRS            | `ts-fsrs` (FSRS-7)         | Reference FSRS implementation, maintained                  |
| Fonts          | Amiri Quran, Space Grotesk (`@fontsource/*`) | Quranic Naskh for Arabic, display face for numbers; self-hosted |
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
  domain/        pure logic, no React, no storage — unit tested
    vocab.ts       vocabulary types
    srs.ts         wrapper around ts-fsrs (the only file importing it)
    studyDay.ts    study day boundaries (day starts at 04:00)
    queue.ts       due cards, daily new-card limit, "learn more" batches
    learnSession.ts steps of the daily session (discover → quiz → review)
    choices.ts     multiple-choice distractors and matching sets
    practice.ts    free practice word sets (no effect on FSRS)
    lexicon.ts     word status and accent-insensitive search
    progress.ts    dashboard indicators
    settings.ts    user settings and defaults
  storage/       persistence: AppData model, JSON validation, localStorage
  ui/            React screens and components
    i18n/          interface texts: fr.ts (reference) and en.ts (same type)
  App.tsx        app shell and navigation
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

### Pronunciation

- **Transliteration** (`transliteration` field) is *generated*, not taken from
  the dataset: `scripts/vocab/transliterate.ts`, a rule-based converter ported
  from the V1 project, where it matched QUL word transliterations on 99.2 % of
  words. One V2 rule was added: an unmarked initial alif before lam is read as
  the article ("alladhī"). Shown on the card back only, so the front stays a
  reading exercise; Settings → *Prononciation* hides it.
- **Audio** uses the device's speech synthesis (Web Speech API, Arabic voice,
  rate 0.8): free, offline, no dependency, but robotic and sometimes imprecise
  on one-letter particles. The *Écouter* button sits under the word on both
  sides of the card (it never reveals the answer); key `L` plays it too.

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

## How spaced repetition works here

FSRS models each card's memory with a *stability* (how many days until the
recall probability drops to 90 %) and a *difficulty*. After each answer it
updates both and schedules the next review when recall is predicted to fall
to the target retention.

| Setting            | Value                  | Where                       |
| ------------------ | ---------------------- | --------------------------- |
| Target retention   | 90 %                   | `DESIRED_RETENTION`, srs.ts |
| Model              | FSRS-7 default weights | ts-fsrs                     |
| Interval fuzz      | on                     | srs.ts                      |
| Study day starts   | 04:00 local time       | studyDay.ts                 |
| Learn-ahead        | 20 min                 | queue.ts                    |

**Definitions used by the dashboard**

- *Studied*: answered at least once.
- *Acquired*: in long-term review with stability ≥ 21 days (Anki's "mature").
- *Learning*: studied but not acquired.
- *Theoretical lexical coverage*: sum of the coverage share of acquired lemmas.

**Queue rules**: a card in long-term review is due for the whole study day of
its due date; a card in learning steps is due at its exact time. Due cards
come first (most overdue first), then new cards by rank within the goal, up to
the daily limit; when nothing else is left, learning cards due within 20 minutes
are shown early. Lowering the goal never hides cards already studied.

**Only the daily session feeds FSRS.** FSRS estimates memory from answers given
at the scheduled time; extra answers out of schedule, or easier multiple-choice
answers, would bias it. So free practice and the matching games are not
recorded. The one multiple-choice question that counts is a new word's first
quiz, a few minutes after discovering it.

**Learn more**: *Apprendre 5 mots de plus* raises today's new-word limit by 5
(`extraNewCards`, stored per study day). A word discovered but not yet quizzed
is not saved: leaving the session before its quiz returns it to the unseen words.

## Accounts and sync (Supabase)

- **Sign-in**: email one-time code (`signInWithOtp` + `verifyOtp`). A code, not
  a magic link, because on iPhone a link opens Safari instead of the app
  installed on the home screen.
- **Storage**: one row per user in `user_progress` (`supabase/schema.sql`),
  holding the same JSON document as localStorage and backups. Row Level
  Security: a signed-in user can only read and write their own row; anonymous
  visitors have no access; no client can delete rows.
- **Sync**: when signing in, when the app comes back to the foreground and 3 s
  after local changes. Each sync downloads the cloud copy, merges it
  (`src/storage/merge.ts`, tested) and uploads the result: union of review
  histories, most recently reviewed state per card, most recently changed
  settings. Import and reset replace the cloud copy instead of merging.
- **Configuration**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`
  (`.env.local` locally, repository variables for the GitHub Pages build).
  Both are public by design. Without them, the account panel is hidden.
- **Dependency**: `@supabase/supabase-js`, the official client (OTP sign-in,
  session refresh, queries).

## User data

Everything is stored in the browser (`localStorage`, key `quran-vocab:data`, kept
from the app's working title so existing progress is not lost):
settings, FSRS state per `lemma_id`, and the full answer history (append-only,
kept for statistics, future sync and FSRS parameter optimisation).

- Progress only references `lemma_id`, so the dataset can be corrected without
  losing progress; ids that disappear from the dataset are simply ignored.
- Unreadable stored data is never deleted: a copy is kept under another key.
- **Backups**: Settings → *Exporter la progression* downloads a JSON file that
  *Importer une sauvegarde* restores (validated before replacing anything).
  On iPhone, Safari may evict data of sites unused for several days: add the
  app to the home screen and export regularly until sync exists.

## Known limitations

- Sync merges whole documents: fine for one person's progress, but each sync
  transfers the full review history (about 1–2 MB after years of daily use).
- Supabase's built-in email service only sends a few emails per hour: enough
  for personal use; a custom SMTP is needed for more users.
- No offline mode (no service worker yet); the page needs the network to load.
- No undo of the last answer.
- `partOfSpeech` is not displayed: some raw values are codes (`NEG`, `FUT`…).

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
| 2026-12-23 | ts-fsrs v6 with FSRS-7 defaults, retention 90 %, fuzz on.               |
| 2026-12-23 | "Acquired" = stability ≥ 21 days; study day starts at 04:00.            |
| 2026-12-23 | No review limit per day; only new cards are limited.                    |
| 2026-12-23 | Single localStorage key behind an `AppDataRepository` interface.        |
| 2026-12-23 | No router (tabs held in React state).                                   |
| 2026-12-23 | Visual identity aligned on V1: night theme, amber light, keys, Amiri Quran + Space Grotesk; dark only. |
| 2026-12-23 | Homographs get a category hint on the card front.                       |
| 2026-12-23 | Rule-based transliteration (V1 port), card back only, can be hidden.     |
| 2026-12-23 | Audio via Web Speech API, no external audio source.                     |
| 2026-12-23 | Five tabs: Apprendre, S'entraîner, Lexique, Progrès, Réglages (still no router). |
| 2026-12-23 | New word = discovery then 4-choice quiz (first FSRS rating); reviews stay self-rated flashcards. |
| 2026-12-23 | Free practice and matching never change the FSRS schedule.              |
| 2026-12-23 | "Learn more" in batches of 5 new words, for the current study day only. |
| 2026-12-23 | One language setting drives interface and translations; hand-written typed dictionaries, no i18n library. |
| 2026-12-23 | Supabase: optional account, email one-time code, one JSON row per user with RLS, merge on sync. |
| 2026-12-24 | Two selectable styles while user feedback comes in: "Moderne" (glass, default, `src/theme-modern.css` scoped to `html.modern`) and "Épuré" (first design, `index.css` alone). Keep one later. |
