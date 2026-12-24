import { describe, expect, it } from 'vitest'
import { formatters } from './format'

const from = new Date(2026, 0, 10, 9)
const after = (minutes: number) => new Date(from.getTime() + minutes * 60_000)

describe('formatters', () => {
  it('formats numbers per language', () => {
    // fr-FR groups thousands with a narrow no-break space.
    expect(formatters('fr').integer(1618)).toBe('1\u202f618')
    expect(formatters('en').integer(1618)).toBe('1,618')
    expect(formatters('fr').percent(64.94)).toBe('64,9 %')
    expect(formatters('en').percent(64.94)).toBe('64.9%')
  })

  it('formats delays with language units', () => {
    expect(formatters('fr').delay(from, after(0.5))).toBe('< 1 min')
    expect(formatters('fr').delay(from, after(5 * 24 * 60))).toBe('5 j')
    expect(formatters('en').delay(from, after(5 * 24 * 60))).toBe('5 d')
    expect(formatters('fr').delay(from, after(2 * 365 * 24 * 60))).toBe('2 ans')
    expect(formatters('en').delay(from, after(60 * 24 * 60))).toBe('2 mo')
  })

  it('formats a day as a heading', () => {
    expect(formatters('fr').day(new Date(2026, 11, 24))).toBe('Jeudi 24 décembre')
    expect(formatters('en').day(new Date(2026, 11, 24))).toBe('Thursday 24 December')
  })
})
