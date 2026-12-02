import { describe, expect, it } from 'vitest'
import { SEARCH_MIN_LENGTH } from '#shared/constants/filter'
import { optionSearchQuerySchema } from '#shared/validation/option-search'

describe('optionSearchQuerySchema', () => {
  it('defaults an absent term to the empty one, meaning "the default list"', () => {
    expect(optionSearchQuerySchema.parse({})).toEqual({ q: '' })
  })

  it('trims the term', () => {
    expect(optionSearchQuerySchema.parse({ q: '  ada  ' })).toEqual({ q: 'ada' })
  })

  it('deliberately applies no minimum length', () => {
    expect(SEARCH_MIN_LENGTH).toBeGreaterThan(1)
    expect(optionSearchQuerySchema.safeParse({ q: 'a' }).success).toBe(true)
    expect(optionSearchQuerySchema.safeParse({ q: '' }).success).toBe(true)
  })

  it('bounds the pattern a caller can push into an ILIKE', () => {
    expect(optionSearchQuerySchema.safeParse({ q: 'x'.repeat(100) }).success).toBe(true)
    expect(optionSearchQuerySchema.safeParse({ q: 'x'.repeat(101) }).success).toBe(false)
  })

  it('rejects a repeated param, which arrives as an array', () => {
    expect(optionSearchQuerySchema.safeParse({ q: ['ada', 'grace'] }).success).toBe(false)
  })
})
