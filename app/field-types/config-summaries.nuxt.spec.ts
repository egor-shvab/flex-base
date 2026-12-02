import { describe, expect, it } from 'vitest'
import type { IField } from '#shared/types/field'
import { FIELD_CONFIG_SUMMARIES } from '~/field-types/registry'
import type { IFieldConfigSummaryContext } from '~/field-types/types'
import {
  authorField,
  barcodeField,
  booleanField,
  dateField,
  dateTimeField,
  durationField,
  emailField,
  field,
  fileField,
  imageField,
  jsonField,
  memberField,
  numberField,
  phoneField,
  ratingField,
  relationField,
  selectField,
  textField,
  timeField,
  urlField,
} from '~~/test/fixtures'

const TABLE_NAMES: Record<string, string> = { tbl_people: 'People' }

const ctx: IFieldConfigSummaryContext = { tableName: (tableId) => TABLE_NAMES[tableId] }

const emptyCtx: IFieldConfigSummaryContext = { tableName: () => undefined }

function summarise(field: IField, context = ctx): string {
  return FIELD_CONFIG_SUMMARIES[field.type](field, context)
}

describe('SELECT', () => {
  it('counts the choices', () => {
    expect(summarise(selectField(['Won', 'Lost']))).toBe('2 choices')
  })

  it('says one choice in the singular', () => {
    expect(summarise(selectField(['Won']))).toBe('1 choice')
  })

  it('counts 0 for a field with no choices yet', () => {
    expect(summarise(selectField([]))).toBe('0 choices')
  })

  it('counts 0 rather than throwing when the options are missing entirely', () => {
    expect(summarise(field({ key: 'stage', type: 'SELECT', options: null }))).toBe('0 choices')
  })
})

describe('RELATION', () => {
  it('names the target table', () => {
    expect(summarise(relationField())).toBe('links to People')
  })

  it('falls back to a phrase when the store holds no row for the target', () => {
    expect(summarise(relationField(), emptyCtx)).toBe('links to another table')
  })

  it('falls back the same way when the field names no target at all', () => {
    expect(summarise(relationField({ targetTableId: undefined }))).toBe('links to another table')
  })
})

describe('the types whose options are all display', () => {
  it.each([
    ['TEXT', textField()],
    ['NUMBER', numberField()],
    ['BOOLEAN', booleanField()],
    ['DATE', dateField()],
  ])('%s says nothing at its defaults', (_label, field) => {
    expect(summarise(field)).toBe('')
  })

  it.each([
    ['EMAIL', emailField()],
    ['PHONE', phoneField()],
    ['URL', urlField()],
    ['DURATION', durationField()],
    ['DATETIME', dateTimeField()],
    ['TIME', timeField()],
    ['JSON', jsonField()],
    ['MEMBER', memberField()],
    ['FILE', fileField()],
    ['IMAGE', imageField()],
  ])('%s, which takes no options, says nothing', (_label, field) => {
    expect(summarise(field)).toBe('')
  })

  it('names a multi-line TEXT', () => {
    expect(summarise(textField('notes', { options: { multiline: true } }))).toBe('multiple lines')
  })

  it('names a NUMBER’s currency or percent', () => {
    const price = numberField('price', { options: { numberFormat: 'currency', currency: 'EUR' } })

    expect(summarise(price)).toBe('in EUR')
    expect(summarise(numberField('share', { options: { numberFormat: 'percent' } }))).toBe(
      'percent',
    )
  })

  it('names a coarser DATE precision', () => {
    expect(summarise(dateField('billed_in', { options: { datePrecision: 'month' } }))).toBe(
      'month only',
    )
    expect(summarise(dateField('founded', { options: { datePrecision: 'year' } }))).toBe(
      'year only',
    )
  })

  it('names a BOOLEAN that can be left unset', () => {
    expect(summarise(booleanField('signed', { options: { canBeUnset: true } }))).toBe(
      'can be left unset',
    )
  })
})

describe('RATING', () => {
  it('names its highest score, five or not', () => {
    expect(summarise(ratingField())).toBe('out of 5')
    expect(summarise(ratingField('score', { options: { ratingMax: 10 } }))).toBe('out of 10')
  })
})

describe('BARCODE', () => {
  it('names its format, a QR code included', () => {
    expect(summarise(barcodeField())).toBe('QR code')
    expect(summarise(barcodeField('tag', { options: { barcodeFormat: 'ean13' } }))).toBe('EAN-13')
  })
})

describe('AUTHOR', () => {
  it('names whose hand it shows', () => {
    expect(summarise(authorField())).toBe('created by')
    expect(summarise(authorField('by', { options: { authorSource: 'updatedBy' } }))).toBe(
      'last edited by',
    )
  })
})
