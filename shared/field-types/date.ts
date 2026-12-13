import { MOMENT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField, TDatePrecision } from '#shared/types/field'

export const DATE_PRECISIONS = ['day', 'month', 'year'] as const

export function readDatePrecision(field: IField): TDatePrecision {
  return field.options?.datePrecision ?? 'day'
}

const dateOptionInput = { datePrecision: z.enum(DATE_PRECISIONS).default('day') }

const dateOptionStored = { datePrecision: z.enum(DATE_PRECISIONS).optional() }

export const DATE_FIELD_TYPE: IFieldTypeModule<
  'DATE',
  typeof dateOptionInput,
  typeof dateOptionStored
> = {
  label: 'Date',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: {
    canDate: (field) => readDatePrecision(field) === 'day',
    toDayRange: (day) => ({ from: day, to: day }),
  },
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: MOMENT_AGGREGATES,
  filter: { shape: 'range', empty: { from: null, to: null } },
  value: {
    // `z.iso.date()`, not a pattern: `2024-02-31` matches `\d{4}-\d{2}-\d{2}` but is no day. Any
    // day passes under any precision: a coarsened field keeps its days until each is next edited
    base: () => z.iso.date('Enter a valid date'),
    listBase: null,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: {
    input: dateOptionInput,
    stored: dateOptionStored,
    toStored: (input) =>
      input.datePrecision === 'day' ? {} : { datePrecision: input.datePrecision },
    findChangeError: () => undefined,
  },
}
