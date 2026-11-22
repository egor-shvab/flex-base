import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField } from '#shared/types/field'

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
  reference: null,
  filter: { shape: 'scalar', empty: '' },
  value: {
    base: (field) => {
      const maxLength = isMultiline(field) ? TEXT_LONG_MAX_LENGTH : TEXT_MAX_LENGTH

      return z.string().trim().max(maxLength, `Must be at most ${maxLength} characters`)
    },
    listBase: null,
    blank: () => null,
    fromQuery: (raw) => raw,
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
