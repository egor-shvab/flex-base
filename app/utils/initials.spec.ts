import { describe, expect, it } from 'vitest'
import { toInitials, toMonogram } from '~/utils/initials'

describe('toInitials', () => {
  it('takes one letter from a single-word name', () => {
    expect(toInitials('test')).toBe('T')
  })

  it('takes the first letter of each of two words', () => {
    expect(toInitials('Ada Lovelace')).toBe('AL')
  })

  it('reads a name backfilled from an email local part the same way', () => {
    expect(toInitials('ada.lovelace')).toBe('AL')
  })

  it('splits on whitespace, dots, underscores and hyphens, and stops at two', () => {
    expect(toInitials('a_b-c d')).toBe('AB')
  })

  it('keeps non-Latin letters', () => {
    expect(toInitials('Ирина Петрова')).toBe('ИП')
  })

  it('falls back to a question mark when there is nothing to read', () => {
    expect(toInitials('')).toBe('?')
    expect(toInitials('  ')).toBe('?')
  })
})

describe('toMonogram', () => {
  it('takes the first two letters of a single-word name', () => {
    expect(toMonogram('People')).toBe('PE')
    expect(toMonogram('Projects')).toBe('PR')
  })

  it('reads a name of several words as its initials', () => {
    expect(toMonogram('Reading list')).toBe('RL')
  })

  it('keeps a one-letter name as it is, and the fallback for none', () => {
    expect(toMonogram('x')).toBe('X')
    expect(toMonogram('')).toBe('?')
  })
})
