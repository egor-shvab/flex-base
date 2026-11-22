import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField } from '#shared/types/field'
import type { IFilterValueRules } from '#shared/types/filter'

export const TEXT_MAX_LENGTH = 1000

export const TEXT_LONG_MAX_LENGTH = 10_000

export function isMultiline(field: IField): boolean {
  return field.options?.multiline === true
}

export const MULTILINE_CHANGE_ERROR =
  'A multi-line text field cannot be changed back to a single line'

/** Every type stored as typed text: trimmed, then held to its length. */
export function buildTextSchema(maxLength: number) {
  return z.string().trim().max(maxLength, `Must be at most ${maxLength} characters`)
}

export const TEXT_FILTER_VALUE: IFilterValueRules<string> = { shape: 'scalar', empty: '' }

export const textFromQuery = (raw: string): string => raw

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
  reference: null,
  upload: null,
  computed: null,
  filter: TEXT_FILTER_VALUE,
  value: {
    base: (field) => buildTextSchema(isMultiline(field) ? TEXT_LONG_MAX_LENGTH : TEXT_MAX_LENGTH),
    listBase: null,
    blank: () => null,
    fromQuery: textFromQuery,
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
