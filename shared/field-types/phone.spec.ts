import { describe, expect, it } from 'vitest'
import { buildRecordSchema } from '#shared/validation/record'
import { phoneField } from '~~/test/fixtures'

const schema = buildRecordSchema([phoneField()])

const parse = (phone: unknown) => schema.safeParse({ phone })

describe('a PHONE value', () => {
  it('is stored as typed, only trimmed', () => {
    expect(parse(' +44 (20) 7946-0018 ').data).toEqual({ phone: '+44 (20) 7946-0018' })
    expect(parse('020.7946.0018').success).toBe(true)
  })

  it('refuses letters and a plus anywhere but the front', () => {
    for (const phone of ['call me', '+44 20 ext 5', '44+20 7946 0018']) {
      expect(parse(phone).error?.issues[0]?.message).toBe('Enter a phone number')
    }
  })

  it('takes 5 to 20 digits, whatever surrounds them', () => {
    expect(parse('1234').success).toBe(false)
    expect(parse('(1) 2-3-4-5').success).toBe(true)
    expect(parse('1'.repeat(20)).success).toBe(true)
    expect(parse('1'.repeat(21)).success).toBe(false)
  })
})
