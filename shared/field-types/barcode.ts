import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import { buildTextSchema, parseTextQuery, TEXT_FILTER_VALUE } from '#shared/field-types/typed-text'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField, TBarcodeFormat } from '#shared/types/field'

export const BARCODE_FORMATS = ['qr', 'code128', 'ean13'] as const

export const BARCODE_FORMAT_LABELS: Record<TBarcodeFormat, string> = {
  qr: 'QR code',
  code128: 'Code 128',
  ean13: 'EAN-13',
}

export const QR_MAX_LENGTH = 500

export const CODE128_MAX_LENGTH = 80

export const BARCODE_FORMAT_CHANGE_ERROR =
  'A barcode can only change to a QR code, which takes any value'

export function readBarcodeFormat(field: IField): TBarcodeFormat {
  return field.options?.barcodeFormat ?? 'qr'
}

/** GS1's check digit: the first twelve weighted 1, 3, 1, 3…, the thirteenth tops the sum up to ten. */
export function hasValidEan13CheckDigit(digits: string): boolean {
  const weighted = [...digits.slice(0, 12)].reduce(
    (sum, digit, index) => sum + Number(digit) * (index % 2 === 0 ? 1 : 3),
    0,
  )

  return (10 - (weighted % 10)) % 10 === Number(digits[12])
}

const VALUE_SCHEMA_BY_FORMAT: Record<TBarcodeFormat, () => z.ZodType<string>> = {
  qr: () => buildTextSchema(QR_MAX_LENGTH),
  code128: () =>
    buildTextSchema(CODE128_MAX_LENGTH).regex(
      /^[\x20-\x7E]+$/,
      'Use letters, digits, spaces and keyboard symbols only',
    ),
  ean13: () =>
    z
      .string()
      .trim()
      .regex(/^\d{13}$/, 'Enter 13 digits')
      .refine(hasValidEan13CheckDigit, 'The last digit does not check out'),
}

const barcodeOptionInput = { barcodeFormat: z.enum(BARCODE_FORMATS).default('qr') }

const barcodeOptionStored = { barcodeFormat: z.enum(BARCODE_FORMATS).optional() }

export const BARCODE_FIELD_TYPE: IFieldTypeModule<
  'BARCODE',
  typeof barcodeOptionInput,
  typeof barcodeOptionStored
> = {
  label: 'Barcode',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: DISTINCT_AGGREGATES,
  filter: TEXT_FILTER_VALUE,
  value: {
    base: (field) => VALUE_SCHEMA_BY_FORMAT[readBarcodeFormat(field)](),
    listBase: null,
    blank: () => null,
    fromQuery: parseTextQuery,
  },
  options: {
    input: barcodeOptionInput,
    stored: barcodeOptionStored,
    toStored: (input) =>
      input.barcodeFormat === 'qr' ? {} : { barcodeFormat: input.barcodeFormat },
    // A value fitting one format can fail another's check on its next edit; a QR code takes all
    findChangeError: (stored, next) => {
      const storedFormat = stored.barcodeFormat ?? 'qr'
      const nextFormat = next.barcodeFormat ?? 'qr'

      return storedFormat !== nextFormat && nextFormat !== 'qr'
        ? BARCODE_FORMAT_CHANGE_ERROR
        : undefined
    },
  },
}
