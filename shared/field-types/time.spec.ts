import { describe, expect, it } from 'vitest'
import { buildRecordSchema } from '#shared/validation/record'
import { timeField } from '~~/test/fixtures'

const schema = buildRecordSchema([timeField()])

const parse = (opens_at: unknown) => schema.safeParse({ opens_at })

describe('a TIME value', () => {
  it('is hours and minutes on a 24-hour clock', () => {
    expect(parse('00:00').success).toBe(true)
    expect(parse('23:59').data).toEqual({ opens_at: '23:59' })
  })

  it('refuses anything else, seconds included', () => {
    for (const value of ['24:00', '9:30', '09:30:00', '9am']) {
      expect(parse(value).error?.issues[0]?.message).toBe('Enter a time')
    }
  })
})
