// Number and delay formatting for the interface language.

import type { TranslationLanguage } from '../domain/vocab'

export interface Formatters {
  integer: (value: number) => string
  percent: (value: number) => string
  /** Weekday and date, capitalised for a heading: "Jeudi 24 décembre". */
  day: (date: Date) => string
  /** Compact delay until a due date, used on rating buttons: "1 min", "14 h", "5 d"… */
  delay: (from: Date, to: Date) => string
}

const DELAY_UNITS: Record<TranslationLanguage, { day: string; month: string; year: (n: number) => string }> = {
  fr: { day: 'j', month: 'mois', year: (n) => (n >= 2 ? 'ans' : 'an') },
  en: { day: 'd', month: 'mo', year: () => 'y' },
}

export function formatters(language: TranslationLanguage): Formatters {
  const locale = language === 'fr' ? 'fr-FR' : 'en-GB'
  const integerFormat = new Intl.NumberFormat(locale)
  const decimalFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
  const units = DELAY_UNITS[language]
  const dayFormat = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' })

  return {
    integer: (value) => integerFormat.format(value),
    // "jeudi 24 décembre" → "Jeudi 24 décembre": it is shown as a heading.
    day: (date) => dayFormat.format(date).replace(/^./, (first) => first.toUpperCase()),
    // French puts a space before "%", English does not.
    percent: (value) => `${decimalFormat.format(value)}${language === 'fr' ? ' %' : '%'}`,
    delay(from, to) {
      const minutes = Math.max(0, (to.getTime() - from.getTime()) / 60_000)
      if (minutes < 1) return '< 1 min'
      if (minutes < 60) return `${Math.round(minutes)} min`
      const hours = minutes / 60
      if (hours < 24) return `${Math.round(hours)} h`
      const days = hours / 24
      if (days < 30) return `${Math.round(days)} ${units.day}`
      if (days < 365) return `${Math.round(days / 30)} ${units.month}`
      const years = Math.round((days / 365) * 10) / 10
      return `${decimalFormat.format(years)} ${units.year(years)}`
    },
  }
}
