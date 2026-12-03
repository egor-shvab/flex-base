import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { buildTextSchema, parseTextQuery, TEXT_FILTER_VALUE } from '#shared/field-types/typed-text'
import type { IFieldTypeModule } from '#shared/field-types/types'

export const PHONE_MAX_LENGTH = 32

const PHONE_MIN_DIGITS = 5

const PHONE_MAX_DIGITS = 20

const PHONE_PATTERN = /^\+?[\d\s().-]+$/

const PHONE_ERROR = 'Enter a phone number'

function toDigitCount(value: string): number {
  return value.replace(/\D/g, '').length
}

export const PHONE_FIELD_TYPE: IFieldTypeModule<'PHONE'> = {
  label: 'Phone',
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
    // Kept as typed: a loose shape check, never a numbering plan
    base: () =>
      buildTextSchema(PHONE_MAX_LENGTH)
        .regex(PHONE_PATTERN, PHONE_ERROR)
        .refine((value) => {
          const digitCount = toDigitCount(value)
          return digitCount >= PHONE_MIN_DIGITS && digitCount <= PHONE_MAX_DIGITS
        }, PHONE_ERROR),
    listBase: null,
    blank: () => null,
    fromQuery: parseTextQuery,
  },
  options: null,
}
