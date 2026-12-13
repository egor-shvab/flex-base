import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField } from '#shared/types/field'

export const BOOLEAN_LABELS = { true: 'Yes', false: 'No' } as const

export const BOOLEAN_UNSET_LABEL = 'Not set'

export function canBeUnset(field: IField): boolean {
  return field.options?.canBeUnset === true
}

const booleanOptionInput = { canBeUnset: z.boolean().default(false) }

const booleanOptionStored = { canBeUnset: z.boolean().optional() }

export const BOOLEAN_FIELD_TYPE: IFieldTypeModule<
  'BOOLEAN',
  typeof booleanOptionInput,
  typeof booleanOptionStored
> = {
  label: 'Checkbox',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: [],
  filter: { shape: 'scalar', empty: null },
  value: {
    base: () => z.boolean(),
    listBase: null,
    blank: (field) => (canBeUnset(field) ? null : false),
    fromQuery: (raw) => raw === 'true',
  },
  options: {
    input: booleanOptionInput,
    stored: booleanOptionStored,
    toStored: (input) => (input.canBeUnset ? { canBeUnset: true } : {}),
    findChangeError: () => undefined,
  },
}
