import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import { buildReferenceSchema } from '#shared/field-types/reference-value'
import type { IFieldTypeModule } from '#shared/field-types/types'

const relationReference = buildReferenceSchema('Choose a record')

const relationOptionInput = {
  targetTableId: z.string().trim().default(''),
  labelFieldKey: z.string().trim().default(''),
}

const relationOptionStored = {
  targetTableId: z.string().optional(),
  labelFieldKey: z.string().optional(),
}

export const RELATION_FIELD_TYPE: IFieldTypeModule<
  'RELATION',
  typeof relationOptionInput,
  typeof relationOptionStored
> = {
  label: 'Link to table',
  canBeMultiValue: true,
  // Its value is a cuid
  canLabelRecords: false,
  calendar: null,
  board: false,
  reference: 'record',
  upload: null,
  computed: null,
  aggregates: DISTINCT_AGGREGATES,
  filter: { shape: 'scalar', empty: '' },
  value: {
    base: relationReference,
    listBase: relationReference,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: {
    input: relationOptionInput,
    stored: relationOptionStored,
    refine(input, ctx) {
      if (input.targetTableId === '') {
        ctx.addIssue({
          code: 'custom',
          path: ['targetTableId'],
          message: 'Choose a table to link to',
        })
      }
      if (input.labelFieldKey === '') {
        ctx.addIssue({ code: 'custom', path: ['labelFieldKey'], message: 'Choose a field to show' })
      }
    },
    toStored: (input) => ({
      targetTableId: input.targetTableId,
      labelFieldKey: input.labelFieldKey,
    }),
    findChangeError(stored, next) {
      return stored.targetTableId !== undefined && stored.targetTableId !== next.targetTableId
        ? 'Relation target cannot be changed'
        : undefined
    },
  },
}
