import { describe, expect, it } from 'vitest'
import { isComputedField, readFieldValue } from '#shared/field-types/computed'
import { toStoredFieldOptions } from '#shared/field-types/options'
import { fieldInputSchema } from '#shared/validation/field'
import { buildRecordSchema } from '#shared/validation/record'
import { authorField, memberField, record, textField } from '~~/test/fixtures'

const written = record({
  createdById: 'usr_anna',
  updatedById: 'usr_bo',
  data: { company: 'Acme' },
})

describe('an AUTHOR field', () => {
  it('is computed, and the only computed type so far', () => {
    expect(isComputedField(authorField())).toBe(true)
    expect(isComputedField(memberField())).toBe(false)
  })

  it('shows who created the record, or who saved it last', () => {
    expect(readFieldValue(written, authorField())).toBe('usr_anna')
    expect(
      readFieldValue(written, authorField('edited_by', { options: { authorSource: 'updatedBy' } })),
    ).toBe('usr_bo')
  })

  it('is never written: the record schema drops whatever is sent for it', () => {
    const schema = buildRecordSchema([textField(), authorField()])

    expect(schema.parse({ company: 'Acme', added_by: 'usr_forged' })).toEqual({ company: 'Acme' })
  })

  it('cannot be required', () => {
    const result = fieldInputSchema.safeParse({ name: 'Added by', type: 'AUTHOR', required: true })

    expect(result.error?.issues[0]).toMatchObject({
      path: ['required'],
      message: 'This field type fills itself in',
    })
  })

  it('stores its source only where it is not the creator', () => {
    const stored = (authorSource?: string) =>
      toStoredFieldOptions(fieldInputSchema.parse({ name: 'By', type: 'AUTHOR', authorSource }))

    expect(stored()).toBeNull()
    expect(stored('updatedBy')).toEqual({ authorSource: 'updatedBy' })
  })
})

describe('readFieldValue', () => {
  it('reads a stored field from data, null where the record holds nothing', () => {
    expect(readFieldValue(written, textField())).toBe('Acme')
    expect(readFieldValue(written, memberField())).toBeNull()
  })
})
