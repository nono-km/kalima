// French labels and number formatting for the interface.

import type { LemmaCategory } from '../domain/vocab'

const CATEGORY_LABELS: Record<LemmaCategory, string> = {
  noun: 'nom',
  verb: 'verbe',
  particle: 'particule',
}

export const categoryLabel = (category: LemmaCategory): string => CATEGORY_LABELS[category]

/** "Form IV" → "forme IV" */
export const verbFormLabel = (verbForm: string): string => verbForm.replace(/^Form\b/, 'forme')

export function natureLabel(category: LemmaCategory, verbForm: string | null): string {
  return verbForm ? `${categoryLabel(category)}, ${verbFormLabel(verbForm)}` : categoryLabel(category)
}

const integerFormat = new Intl.NumberFormat('fr-FR')
export const formatInteger = (value: number): string => integerFormat.format(value)

const percentFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
export const formatPercent = (value: number): string => `${percentFormat.format(value)} %`

/** Compact delay until a due date, used on rating buttons: "1 min", "14 h", "5 j", "2 mois". */
export function formatDelay(from: Date, to: Date): string {
  const minutes = Math.max(0, (to.getTime() - from.getTime()) / 60_000)
  if (minutes < 1) return '< 1 min'
  if (minutes < 60) return `${Math.round(minutes)} min`
  const hours = minutes / 60
  if (hours < 24) return `${Math.round(hours)} h`
  const days = hours / 24
  if (days < 30) return `${Math.round(days)} j`
  if (days < 365) return `${Math.round(days / 30)} mois`
  const years = days / 365
  return `${percentFormat.format(Math.round(years * 10) / 10)} an${years >= 2 ? 's' : ''}`
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatInteger(count)} ${count > 1 ? pluralForm : singular}`
}
