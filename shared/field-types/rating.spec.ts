import { describe, expect, it } from 'vitest'
import { findOptionChangeError, toStoredFieldOptions } from '#shared/field-types/options'
import { RATING_MAX_CHANGE_ERROR } from '#shared/field-types/rating'
import { fieldInputSchema } from '#shared/validation/field'
import { buildRecordSchema } from '#shared/validation/record'
import { ratingField } from '~~/test/fixtures'

const parseScore = (score: unknown, ratingMax?: number) =>
  buildRecordSchema([
    ratingField('score', { options: ratingMax ? { ratingMax } : null }),
  ]).safeParse({ score })

describe('a RATING value', () => {
  it('is a whole score from 1 to five stars by default', () => {
    expect(parseScore(1).success).toBe(true)
    expect(parseScore(5).success).toBe(true)

    for (const score of [0, 6, 2.5, '4']) {
      expect(parseScore(score).error?.issues[0]?.message).toBe('Choose from 1 to 5')
    }
  })

  it('reaches as high as the field’s own highest score', () => {
    expect(parseScore(10, 10).success).toBe(true)
    expect(parseScore(4, 3).success).toBe(false)
  })

  it('may be left unrated', () => {
    expect(parseScore(null).success).toBe(true)
  })
})

describe('ratingMax', () => {
  const parse = (ratingMax: unknown) =>
    fieldInputSchema.safeParse({ name: 'Score', type: 'RATING', ratingMax })

  it('runs from 3 to 10 whole stars', () => {
    expect(parse(3).success).toBe(true)
    expect(parse(10).success).toBe(true)
    expect(parse(2).success).toBe(false)
    expect(parse(11).success).toBe(false)
    expect(parse(7.5).success).toBe(false)
  })

  it('is stored only where it differs from five', () => {
    expect(toStoredFieldOptions(fieldInputSchema.parse({ name: 'S', type: 'RATING' }))).toBeNull()
    expect(
      toStoredFieldOptions(fieldInputSchema.parse({ name: 'S', type: 'RATING', ratingMax: 10 })),
    ).toEqual({ ratingMax: 10 })
  })

  it('may be raised but never lowered', () => {
    expect(findOptionChangeError('RATING', null, { ratingMax: 10 })).toBeUndefined()
    expect(findOptionChangeError('RATING', { ratingMax: 7 }, { ratingMax: 7 })).toBeUndefined()
    expect(findOptionChangeError('RATING', { ratingMax: 7 }, { ratingMax: 6 })).toBe(
      RATING_MAX_CHANGE_ERROR,
    )
    expect(findOptionChangeError('RATING', { ratingMax: 7 }, null)).toBe(RATING_MAX_CHANGE_ERROR)
  })
})
