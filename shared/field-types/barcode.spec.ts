import { describe, expect, it } from 'vitest'
import {
  BARCODE_FORMAT_CHANGE_ERROR,
  CODE128_MAX_LENGTH,
  hasValidEan13CheckDigit,
  QR_MAX_LENGTH,
} from '#shared/field-types/barcode'
import { findOptionChangeError, toStoredFieldOptions } from '#shared/field-types/options'
import type { TBarcodeFormat } from '#shared/types/field'
import { fieldInputSchema } from '#shared/validation/field'
import { buildRecordSchema } from '#shared/validation/record'
import { barcodeField } from '~~/test/fixtures'

const parse = (asset_tag: unknown, barcodeFormat?: TBarcodeFormat) =>
  buildRecordSchema([
    barcodeField('asset_tag', { options: barcodeFormat ? { barcodeFormat } : null }),
  ]).safeParse({ asset_tag })

describe('hasValidEan13CheckDigit', () => {
  it('holds for real EAN-13s and fails a single wrong digit', () => {
    expect(hasValidEan13CheckDigit('4006381333931')).toBe(true)
    expect(hasValidEan13CheckDigit('9780306406157')).toBe(true)
    expect(hasValidEan13CheckDigit('4006381333932')).toBe(false)
  })

  it('takes a check digit of 0 where the sum is already a multiple of ten', () => {
    expect(hasValidEan13CheckDigit('0000000000000')).toBe(true)
  })
})

describe('a BARCODE value', () => {
  it('is any text up to its length as a QR code, the default', () => {
    expect(parse('https://acme.example/asset/42 — Plotter').success).toBe(true)
    expect(parse('a'.repeat(QR_MAX_LENGTH + 1)).success).toBe(false)
  })

  it('is printable ASCII up to its length as Code 128', () => {
    expect(parse('FB-PLT-0042', 'code128').success).toBe(true)
    expect(parse('Café', 'code128').error?.issues[0]?.message).toBe(
      'Use letters, digits, spaces and keyboard symbols only',
    )
    expect(parse('A'.repeat(CODE128_MAX_LENGTH + 1), 'code128').success).toBe(false)
  })

  it('is thirteen digits with a valid check digit as EAN-13', () => {
    expect(parse(' 4006381333931 ', 'ean13').data).toEqual({ asset_tag: '4006381333931' })
    expect(parse('400638133393', 'ean13').error?.issues[0]?.message).toBe('Enter 13 digits')
    expect(parse('4006381333932', 'ean13').error?.issues[0]?.message).toBe(
      'The last digit does not check out',
    )
  })
})

describe('barcodeFormat', () => {
  it('is stored only where it is not a QR code', () => {
    const stored = (barcodeFormat?: TBarcodeFormat) =>
      toStoredFieldOptions(fieldInputSchema.parse({ name: 'Tag', type: 'BARCODE', barcodeFormat }))

    expect(stored()).toBeNull()
    expect(stored('ean13')).toEqual({ barcodeFormat: 'ean13' })
  })

  it('may change only to a QR code, which takes every value', () => {
    expect(findOptionChangeError('BARCODE', { barcodeFormat: 'ean13' }, null)).toBeUndefined()
    expect(findOptionChangeError('BARCODE', null, { barcodeFormat: 'code128' })).toBe(
      BARCODE_FORMAT_CHANGE_ERROR,
    )
    expect(
      findOptionChangeError('BARCODE', { barcodeFormat: 'code128' }, { barcodeFormat: 'ean13' }),
    ).toBe(BARCODE_FORMAT_CHANGE_ERROR)
    expect(
      findOptionChangeError('BARCODE', { barcodeFormat: 'ean13' }, { barcodeFormat: 'ean13' }),
    ).toBeUndefined()
  })
})
