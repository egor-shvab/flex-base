import { describe, expect, it } from 'vitest'
import { DURATION_MAX_HOURS, SECONDS_PER_HOUR } from '#shared/field-types/duration'
import { buildRecordSchema } from '#shared/validation/record'
import { durationField } from '~~/test/fixtures'

const schema = buildRecordSchema([durationField()])

const parse = (time_spent: unknown) => schema.safeParse({ time_spent })

describe('a DURATION value', () => {
  it('is a whole number of seconds, zero included', () => {
    expect(parse(0).success).toBe(true)
    expect(parse(9000).data).toEqual({ time_spent: 9000 })
  })

  it('refuses what is not a duration — including text left unparsed by the form', () => {
    for (const value of [-1, 1.5, '2h 30m']) {
      expect(parse(value).error?.issues[0]?.message).toBe('Enter a duration, such as 2h 30m')
    }
  })

  it('stops at its highest number of hours', () => {
    expect(parse(DURATION_MAX_HOURS * SECONDS_PER_HOUR).success).toBe(true)
    expect(parse(DURATION_MAX_HOURS * SECONDS_PER_HOUR + 1).error?.issues[0]?.message).toBe(
      'Must be at most 10,000 hours',
    )
  })
})
