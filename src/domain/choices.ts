// Multiple-choice and matching helpers shared by the learning quiz and the practice games.

import type { TranslationLanguage, VocabEntry } from './vocab'

/** Returns a random number in [0, 1); injected so tests are deterministic. */
export type Random = () => number

export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Distractors come from lemmas close in frequency rank, so they are of similar familiarity. */
export const DISTRACTOR_RANK_WINDOW = 30

/**
 * The correct entry plus `count - 1` distractors with a different answer text and a
 * different Arabic form (the listening game shows forms, not answers), shuffled.
 * Distractors of the same category are preferred (a verb among verbs is a harder choice).
 */
export function buildChoices(
  target: VocabEntry,
  entries: VocabEntry[],
  language: TranslationLanguage,
  count = 4,
  random: Random = Math.random,
): VocabEntry[] {
  const answer = (entry: VocabEntry) => entry.translations[language].flashcard
  const seenAnswers = new Set([answer(target)])
  const seenLemmas = new Set([target.lemma]) // a homograph of the target would be a second correct answer
  const candidates = shuffle(
    entries.filter(
      (entry) =>
        entry.id !== target.id &&
        Math.abs(entry.rank - target.rank) <= DISTRACTOR_RANK_WINDOW,
    ),
    random,
  ).sort((a, b) => Number(b.category === target.category) - Number(a.category === target.category))

  const distractors: VocabEntry[] = []
  for (const candidate of candidates) {
    if (distractors.length === count - 1) break
    if (seenAnswers.has(answer(candidate)) || seenLemmas.has(candidate.lemma)) continue
    seenAnswers.add(answer(candidate))
    seenLemmas.add(candidate.lemma)
    distractors.push(candidate)
  }
  return shuffle([target, ...distractors], random)
}

/**
 * Up to `count` entries for a matching round, with distinct Arabic forms and distinct
 * answers, so every pair has exactly one possible match.
 */
export function pickMatchingSet(
  entries: VocabEntry[],
  language: TranslationLanguage,
  count: number,
  random: Random = Math.random,
): VocabEntry[] {
  const lemmas = new Set<string>()
  const answers = new Set<string>()
  const picked: VocabEntry[] = []
  for (const entry of shuffle(entries, random)) {
    if (picked.length === count) break
    const answer = entry.translations[language].flashcard
    if (lemmas.has(entry.lemma) || answers.has(answer)) continue
    lemmas.add(entry.lemma)
    answers.add(answer)
    picked.push(entry)
  }
  return picked
}
