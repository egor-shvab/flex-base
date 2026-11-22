import { buildTextSchema, TEXT_FILTER_VALUE, textFromQuery } from '#shared/field-types/text'
import type { IFieldTypeModule } from '#shared/field-types/types'

export const PHONE_MAX_LENGTH = 32

const PHONE_MIN_DIGITS = 5

const PHONE_MAX_DIGITS = 20

const PHONE_PATTERN = /^\+?[\d\s().-]+$/

const PHONE_ERROR = 'Enter a phone number'

function countDigits(value: string): number {
  return value.replace(/\D/g, '').length
}

export const PHONE_FIELD_TYPE: IFieldTypeModule<'PHONE'> = {
  label: 'Phone',
  canBeMultiValue: false,
  canLabelRecords: true,
  reference: null,
  upload: null,
  computed: null,
  filter: TEXT_FILTER_VALUE,
  value: {
    // Kept as typed: a loose shape check, never a numbering plan
    base: () =>
      buildTextSchema(PHONE_MAX_LENGTH)
        .regex(PHONE_PATTERN, PHONE_ERROR)
        .refine((value) => {
          const digitCount = countDigits(value)
          return digitCount >= PHONE_MIN_DIGITS && digitCount <= PHONE_MAX_DIGITS
        }, PHONE_ERROR),
    listBase: null,
    blank: () => null,
    fromQuery: textFromQuery,
  },
  options: null,
}
