// Persisted user data: settings, FSRS card states and review history.
// Vocabulary content is NOT stored here — only lemma ids — so the dataset can be
// corrected or extended without losing progress.

import { DEFAULT_SETTINGS, type Settings } from '../domain/settings'
import { deserializeCard, REVIEW_RATINGS, serializeCard, type ReviewLogEntry, type SrsCard, type StoredCard } from '../domain/srs'

export const APP_DATA_SCHEMA_VERSION = 1

export interface AppData {
  settings: Settings
  cards: Record<string, SrsCard>
  reviewLog: ReviewLogEntry[]
  /** "Learn more" batches: extra new cards allowed per study day (YYYY-MM-DD). */
  extraNewCards: Record<string, number>
  /** When the settings were last changed (ISO), so the newest settings win when syncing devices. */
  settingsUpdatedAt: string | null
}

/** JSON shape, used for localStorage and backup files. */
export interface StoredAppData {
  schemaVersion: typeof APP_DATA_SCHEMA_VERSION
  savedAt: string
  settings: Settings
  cards: Record<string, StoredCard>
  reviewLog: ReviewLogEntry[]
  extraNewCards: Record<string, number>
  settingsUpdatedAt: string | null
}

/** Storage port: localStorage today, Supabase later, same interface. */
export interface AppDataRepository {
  load(): AppData
  save(data: AppData): void
}

export const emptyAppData = (): AppData => ({
  settings: { ...DEFAULT_SETTINGS },
  cards: {},
  reviewLog: [],
  extraNewCards: {},
  settingsUpdatedAt: null,
})

export function toStored(data: AppData, now = new Date()): StoredAppData {
  return {
    schemaVersion: APP_DATA_SCHEMA_VERSION,
    savedAt: now.toISOString(),
    settings: data.settings,
    cards: Object.fromEntries(Object.entries(data.cards).map(([id, card]) => [id, serializeCard(card)])),
    reviewLog: data.reviewLog,
    extraNewCards: data.extraNewCards,
    settingsUpdatedAt: data.settingsUpdatedAt,
  }
}

export class InvalidAppDataError extends Error {}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isValidDateString = (value: unknown): boolean =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value))

/** Parses and validates stored JSON (localStorage or an imported backup). */
export function fromStored(raw: unknown): AppData {
  if (!isRecord(raw) || raw.schemaVersion !== APP_DATA_SCHEMA_VERSION) {
    throw new InvalidAppDataError('Format de données non reconnu.')
  }
  if (!isRecord(raw.cards) || !Array.isArray(raw.reviewLog) || !isRecord(raw.settings)) {
    throw new InvalidAppDataError('Données incomplètes.')
  }

  const cards: Record<string, SrsCard> = {}
  for (const [id, stored] of Object.entries(raw.cards)) {
    if (!isRecord(stored) || !isValidDateString(stored.dueAt) || typeof stored.state !== 'number') {
      throw new InvalidAppDataError(`Carte invalide : ${id}`)
    }
    cards[id] = deserializeCard(stored as unknown as StoredCard)
  }

  for (const log of raw.reviewLog) {
    if (
      !isRecord(log) ||
      typeof log.lemmaId !== 'string' ||
      !REVIEW_RATINGS.includes(log.rating as never) ||
      !isValidDateString(log.reviewedAt)
    ) {
      throw new InvalidAppDataError('Historique de révision invalide.')
    }
  }

  return {
    // Unknown or missing settings fall back to defaults, so new settings can be added later.
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings as Partial<Settings>) },
    cards,
    reviewLog: raw.reviewLog as ReviewLogEntry[],
    // Added after the first release: absent from older data and backups.
    extraNewCards: isRecord(raw.extraNewCards) ? (raw.extraNewCards as Record<string, number>) : {},
    settingsUpdatedAt: isValidDateString(raw.settingsUpdatedAt) ? (raw.settingsUpdatedAt as string) : null,
  }
}
