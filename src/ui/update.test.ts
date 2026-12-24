import { describe, expect, it } from 'vitest'
import { entryScript } from './update'

describe('entryScript', () => {
  it('reads the hashed entry script of a built page', () => {
    const html = '<head><script type="module" crossorigin src="./assets/index-AbC12_3.js"></script></head>'
    expect(entryScript(html)).toBe('./assets/index-AbC12_3.js')
  })

  it('returns null for a dev page', () => {
    expect(entryScript('<script type="module" src="/src/main.tsx"></script>')).toBeNull()
  })
})
