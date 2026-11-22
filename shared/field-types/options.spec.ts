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
  it('keeps nothing for a type left at its defaults', () => {
    expect(toStoredFieldOptions(parse({ type: 'TEXT', choices: [{ value: 'stray' }] }))).toBeNull()

    for (const type of ['NUMBER', 'DATE', 'BOOLEAN'] as const) {
      expect(toStoredFieldOptions(parse({ type }))).toBeNull()
    }
  })

  it('keeps a display option only where it differs from the default', () => {
    expect(toStoredFieldOptions(parse({ type: 'TEXT', multiline: true }))).toEqual({
      multiline: true,
    })
    expect(toStoredFieldOptions(parse({ type: 'DATE', datePrecision: 'month' }))).toEqual({
      datePrecision: 'month',
    })
    expect(toStoredFieldOptions(parse({ type: 'BOOLEAN', canBeUnset: true }))).toEqual({
      canBeUnset: true,
    })
  })

  it('keeps a currency only for the currency format', () => {
    expect(
      toStoredFieldOptions(parse({ type: 'NUMBER', numberFormat: 'currency', currency: 'EUR' })),
    ).toEqual({ numberFormat: 'currency', currency: 'EUR' })
    expect(
      toStoredFieldOptions(parse({ type: 'NUMBER', numberFormat: 'percent', currency: 'EUR' })),
    ).toEqual({ numberFormat: 'percent' })
  })

  it('refuses a currency outside the list', () => {
    expect(
      fieldInputSchema.safeParse({
        name: 'Price',
        type: 'NUMBER',
        numberFormat: 'currency',
        currency: 'XXX',
      }).success,
    ).toBe(false)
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

  it('lets a text become multi-line but not go back', () => {
    expect(findOptionChangeError('TEXT', null, { multiline: true })).toBeUndefined()
    expect(findOptionChangeError('TEXT', { multiline: true }, null)).toBe(
      'A multi-line text field cannot be changed back to a single line',
    )
  })

  it('lets display options change freely', () => {
    expect(
      findOptionChangeError('NUMBER', { numberFormat: 'currency', currency: 'EUR' }, null),
    ).toBeUndefined()
    expect(findOptionChangeError('DATE', { datePrecision: 'year' }, null)).toBeUndefined()
    expect(findOptionChangeError('BOOLEAN', { canBeUnset: true }, null)).toBeUndefined()
  })

  it('reads options that failed to load as none', () => {
    expect(findOptionChangeError('RELATION', null, { targetTableId: 'tbl_deals' })).toBeUndefined()
  })
})

describe('toFieldOptionsInput', () => {
  it('defaults every key a field does not store', () => {
    expect(toFieldOptionsInput(null)).toEqual({
      multiline: false,
      numberFormat: 'plain',
      currency: 'USD',
      canBeUnset: false,
      ratingMax: 5,
      barcodeFormat: 'qr',
      authorSource: 'createdBy',
      datePrecision: 'day',
      choices: [],
      targetTableId: '',
      labelFieldKey: '',
    })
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
