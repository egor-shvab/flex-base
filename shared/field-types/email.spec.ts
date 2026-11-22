import { describe, expect, it } from 'vitest'
import { EMAIL_MAX_LENGTH } from '#shared/field-types/email'
import { buildRecordSchema } from '#shared/validation/record'
import { emailField } from '~~/test/fixtures'

const schema = buildRecordSchema([emailField()])

const parse = (email: unknown) => schema.safeParse({ email })

describe('an EMAIL value', () => {
  it('is stored trimmed, its case kept', () => {
    expect(parse('  Anna.Petrova@Example.com ').data).toEqual({
      email: 'Anna.Petrova@Example.com',
    })
  })

  it('must be an address', () => {
    for (const email of ['anna', 'anna@', '@example.com', 'anna example.com']) {
      expect(parse(email).error?.issues[0]?.message).toBe('Enter an email address')
    }
  })

  it('is held to the length a mail server accepts', () => {
    const local = 'a'.repeat(EMAIL_MAX_LENGTH - '@example.com'.length + 1)

    expect(parse(`${local}@example.com`).success).toBe(false)
  })

  it('may be left blank', () => {
    expect(parse(null).success).toBe(true)
  })
})
