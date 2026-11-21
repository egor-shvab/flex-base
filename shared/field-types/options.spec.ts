import { describe, expect, it } from 'vitest'
import {
  findOptionChangeError,
  toFieldOptionsInput,
  toStoredFieldOptions,
} from '#shared/field-types/options'
import { isRecordReference } from '#shared/field-types/reference'
import { FIELD_OPTION_RULES, FIELD_TYPES } from '#shared/field-types/registry'
import { fieldInputSchema } from '#shared/validation/field'

const parse = (body: Record<string, unknown>) => fieldInputSchema.parse({ name: 'Field', ...body })

describe('option keys', () => {
  it('belong to one type each, so a flat body cannot mean two things', () => {
    const keys = FIELD_TYPES.flatMap((type) => Object.keys(FIELD_OPTION_RULES[type]?.input ?? {}))

    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('toStoredFieldOptions', () => {
  it('keeps nothing for a type without options', () => {
    expect(toStoredFieldOptions(parse({ type: 'TEXT', choices: [{ value: 'stray' }] }))).toBeNull()
  })

  it('keeps only the type’s own keys, with its cardinality', () => {
    expect(
      toStoredFieldOptions(
        parse({ type: 'SELECT', choices: [{ value: 'Won' }], targetTableId: 'tbl_stray' }),
      ),
    ).toEqual({ choices: [{ value: 'Won', color: 'gray' }], multiple: false })

    expect(
      toStoredFieldOptions(
        parse({
          type: 'RELATION',
          targetTableId: 'tbl_people',
          labelFieldKey: 'full_name',
          multiple: true,
        }),
      ),
    ).toEqual({ targetTableId: 'tbl_people', labelFieldKey: 'full_name', multiple: true })
  })
})

describe('findOptionChangeError', () => {
  it('lets an edit keep or widen what is stored', () => {
    expect(findOptionChangeError('SELECT', { multiple: false }, { multiple: true })).toBeUndefined()
    expect(findOptionChangeError('TEXT', null, null)).toBeUndefined()
  })

  it('refuses narrowing a multi-value field back to one value', () => {
    expect(findOptionChangeError('SELECT', { multiple: true }, { multiple: false })).toBe(
      'A multi-value field cannot be changed back to a single value',
    )
  })

  it('refuses moving a relation to another table, before anything else', () => {
    expect(
      findOptionChangeError(
        'RELATION',
        { targetTableId: 'tbl_people', multiple: true },
        { targetTableId: 'tbl_deals', multiple: false },
      ),
    ).toBe('Relation target cannot be changed')
  })

  it('reads options that failed to load as none', () => {
    expect(findOptionChangeError('RELATION', null, { targetTableId: 'tbl_deals' })).toBeUndefined()
  })
})

describe('toFieldOptionsInput', () => {
  it('defaults every key a field does not store', () => {
    expect(toFieldOptionsInput(null)).toEqual({ choices: [], targetTableId: '', labelFieldKey: '' })
  })

  it('copies stored values, so the form never writes through to them', () => {
    const choices = [{ value: 'Won', color: 'green' as const }]
    const input = toFieldOptionsInput({ choices, multiple: true })

    expect(input.choices).toEqual(choices)
    expect(input.choices).not.toBe(choices)
    expect(input.choices[0]).not.toBe(choices[0])
  })
})

describe('isRecordReference', () => {
  it('holds for a relation only', () => {
    expect(FIELD_TYPES.filter((type) => isRecordReference({ type }))).toEqual(['RELATION'])
  })
})
