import { AMOUNT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import { CURRENCY_CODES } from '#shared/constants/field'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField, TCurrencyCode, TNumberFormat } from '#shared/types/field'

export const NUMBER_FORMATS = ['plain', 'currency', 'percent'] as const

export function readNumberFormat(field: IField): TNumberFormat {
  return field.options?.numberFormat ?? 'plain'
}

/** The currency a `currency` field shows; `undefined` for any other format. */
export function findCurrency(field: IField): TCurrencyCode | undefined {
  return readNumberFormat(field) === 'currency' ? field.options?.currency : undefined
}

const numberOptionInput = {
  numberFormat: z.enum(NUMBER_FORMATS).default('plain'),
  currency: z.enum(CURRENCY_CODES, 'Choose a currency').default(CURRENCY_CODES[0]),
}

const numberOptionStored = {
  numberFormat: z.enum(NUMBER_FORMATS).optional(),
  currency: z.enum(CURRENCY_CODES).optional(),
}

export const NUMBER_FIELD_TYPE: IFieldTypeModule<
  'NUMBER',
  typeof numberOptionInput,
  typeof numberOptionStored
> = {
  label: 'Number',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: AMOUNT_AGGREGATES,
  filter: { shape: 'range', empty: { from: null, to: null } },
  value: {
    base: () => z.number('Enter a number').finite('Enter a number'),
    listBase: null,
    blank: () => null,
    fromQuery: (raw) => Number(raw),
  },
  options: {
    input: numberOptionInput,
    stored: numberOptionStored,
    toStored: (input) => {
      if (input.numberFormat === 'currency') {
        return { numberFormat: 'currency', currency: input.currency }
      }
      return input.numberFormat === 'plain' ? {} : { numberFormat: input.numberFormat }
    },
    findChangeError: () => undefined,
  },
}
