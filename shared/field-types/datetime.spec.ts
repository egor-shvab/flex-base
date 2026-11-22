import { describe, expect, it } from 'vitest'
import { buildRecordSchema } from '#shared/validation/record'
import { dateTimeField } from '~~/test/fixtures'

const schema = buildRecordSchema([dateTimeField()])

const parse = (meeting_at: unknown) => schema.safeParse({ meeting_at })

describe('a DATETIME value', () => {
  it('is a day and a minute, as a datetime-local control writes it', () => {
    expect(parse('2026-03-04T14:30').data).toEqual({ meeting_at: '2026-03-04T14:30' })
  })

  it('carries no zone and no seconds', () => {
    for (const value of ['2026-03-04T14:30Z', '2026-03-04T14:30+01:00', '2026-03-04T14:30:00']) {
      expect(parse(value).error?.issues[0]?.message).toBe('Enter a date and time')
    }
  })

  it('refuses a day or an hour that does not exist', () => {
    expect(parse('2026-02-30T10:00').success).toBe(false)
    expect(parse('2026-03-04T24:00').success).toBe(false)
    expect(parse('2026-03-04').success).toBe(false)
  })
})
