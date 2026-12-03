import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField } from '#shared/types/field'
import { buildTextSchema, parseTextQuery, TEXT_FILTER_VALUE } from '#shared/field-types/typed-text'

export const TEXT_MAX_LENGTH = 1000

export const TEXT_LONG_MAX_LENGTH = 10_000

export function isMultiline(field: IField): boolean {
  return field.options?.multiline === true
}

export const MULTILINE_CHANGE_ERROR =
  'A multi-line text field cannot be changed back to a single line'

const textOptionInput = { multiline: z.boolean().default(false) }

const textOptionStored = { multiline: z.boolean().optional() }

export const TEXT_FIELD_TYPE: IFieldTypeModule<
  'TEXT',
  typeof textOptionInput,
  typeof textOptionStored
> = {
  label: 'Text',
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
    base: (field) => buildTextSchema(isMultiline(field) ? TEXT_LONG_MAX_LENGTH : TEXT_MAX_LENGTH),
    listBase: null,
    blank: () => null,
    fromQuery: parseTextQuery,
  },
  options: {
    input: textOptionInput,
    stored: textOptionStored,
    toStored: (input) => (input.multiline ? { multiline: true } : {}),
    // Values past the single-line limit would stop passing the schema on their next edit
    findChangeError: (stored, next) =>
      stored.multiline === true && next.multiline !== true ? MULTILINE_CHANGE_ERROR : undefined,
  },
}
