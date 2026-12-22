import { describe, expect, it } from 'vitest'
import { transliterate } from './transliterate.ts'

describe('transliterate', () => {
  it.each([
    ['قَالَ', 'qāla'], // long ā after fatha
    ['عَلَى', 'ʿalā'], // alif maqsura
    ['رَحْمَٰن', 'raḥmān'], // dagger alif
    ['كُلّ', 'kull'], // shadda
    ['آيَة', 'āyah'], // alif madda, ta marbuta
    ['اِسْتَوَى', 'istawā'],
    ['فِي', 'fī'], // long ī
    ['إِيَّاكَ', 'iyyāka'],
  ])('%s → %s', (arabic, latin) => {
    expect(transliterate(arabic)).toBe(latin)
  })

  it('reads an unmarked initial alif before lam as the article', () => {
    expect(transliterate('الَّذِي')).toBe('alladhī')
    expect(transliterate('الـ')).toBe('al')
    expect(transliterate('اللَّه')).toBe('allah')
  })
})
