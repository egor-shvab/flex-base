import { describe, expect, it } from 'vitest'
import { JSON_MAX_LENGTH } from '#shared/field-types/json'
import { buildRecordSchema } from '#shared/validation/record'
import { jsonField } from '~~/test/fixtures'

const schema = buildRecordSchema([jsonField()])

const parse = (payload: unknown) => schema.safeParse({ payload })

describe('a JSON value', () => {
  it('is any JSON document, kept as its text', () => {
    for (const payload of ['{"seats": 12}', '[1, 2]', '"text"', '42', 'null', 'true']) {
      expect(parse(payload).data).toEqual({ payload })
    }
  })

  it('must parse', () => {
    for (const payload of ['{seats: 12}', "{'a': 1}", '[1, 2', 'undefined']) {
      expect(parse(payload).error?.issues[0]?.message).toBe('Enter valid JSON')
    }
  })

  it('is held to its length', () => {
    expect(parse(`"${'a'.repeat(JSON_MAX_LENGTH)}"`).success).toBe(false)
  })

  it('refuses a parsed object: the value is the text', () => {
    expect(parse({ seats: 12 }).success).toBe(false)
  })
})
