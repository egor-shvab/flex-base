import { z } from 'zod'
import { FIELD_AGGREGATES } from '#shared/constants/aggregate'
import { isComputedField } from '#shared/field-types/computed'
import { refineFieldOptions } from '#shared/field-types/options'
import {
  FIELD_OPTION_INPUT_SHAPE,
  FIELD_OPTION_STORED_SHAPE,
  FIELD_TYPES,
  MULTI_VALUE_BY_TYPE,
} from '#shared/field-types/registry'
import { nameSchema } from '#shared/validation/name'

export const fieldInputSchema = z
  .object({
    name: nameSchema,
    type: z.enum(FIELD_TYPES),
    required: z.boolean().default(false),
    ...FIELD_OPTION_INPUT_SHAPE,
    multiple: z.boolean().default(false),
    indexed: z.boolean().default(false),
  })
  .superRefine((value, ctx) => {
    if (value.multiple && !MULTI_VALUE_BY_TYPE[value.type]) {
      ctx.addIssue({
        code: 'custom',
        path: ['multiple'],
        message: 'This field type holds a single value',
      })
    }

    if (value.required && isComputedField(value)) {
      ctx.addIssue({
        code: 'custom',
        path: ['required'],
        message: 'This field type fills itself in',
      })
    }

    refineFieldOptions(value, ctx)
  })

export type TFieldInput = z.infer<typeof fieldInputSchema>

/**
 * `Field.options` as stored, checked on the way out of the database: JSON is not typed there, and a
 * malformed shape would otherwise surface far from where it was read. Unknown keys are stripped.
 */
export const storedFieldOptionsSchema = z.object({
  ...FIELD_OPTION_STORED_SHAPE,
  multiple: z.boolean().optional(),
})

/** A field's footer calculation, set apart from the edit form: `null` clears it. */
export const fieldAggregateInputSchema = z.object({
  aggregate: z.enum(FIELD_AGGREGATES).nullable(),
})

export type TFieldAggregateInput = z.infer<typeof fieldAggregateInputSchema>
