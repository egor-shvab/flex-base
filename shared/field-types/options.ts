import { z } from 'zod'
import {
  FIELD_OPTION_INPUT_SHAPE,
  FIELD_OPTION_RULES,
  MULTI_VALUE_BY_TYPE,
} from '#shared/field-types/registry'
import type { IFieldOptions, TFieldType } from '#shared/types/field'

export type TFieldOptionKey = keyof typeof FIELD_OPTION_INPUT_SHAPE

/** What `fieldInputSchema` reads, as far as options go. */
export type TFieldOptionsInput = z.output<z.ZodObject<typeof FIELD_OPTION_INPUT_SHAPE>> & {
  type: TFieldType
  multiple: boolean
}

export function refineFieldOptions(input: TFieldOptionsInput, ctx: z.RefinementCtx): void {
  FIELD_OPTION_RULES[input.type]?.refine?.(input, ctx)
}

/** `null` for a type that keeps no options, which is what `Field.options` stores for it. */
export function toStoredFieldOptions(input: TFieldOptionsInput): IFieldOptions | null {
  const options: IFieldOptions = { ...FIELD_OPTION_RULES[input.type]?.toStored(input) }
  if (MULTI_VALUE_BY_TYPE[input.type]) options.multiple = input.multiple

  return Object.keys(options).length > 0 ? options : null
}

/** Why an edit may not replace the stored options with these; `undefined` when it may. */
export function findOptionChangeError(
  type: TFieldType,
  stored: IFieldOptions | null,
  next: IFieldOptions | null,
): string | undefined {
  const moduleError = FIELD_OPTION_RULES[type]?.findChangeError(stored ?? {}, next ?? {})
  if (moduleError !== undefined) return moduleError

  if (stored?.multiple === true && next?.multiple !== true) {
    return 'A multi-value field cannot be changed back to a single value'
  }
  return undefined
}

const optionInputSchema = z.object(FIELD_OPTION_INPUT_SHAPE)

/**
 * The field form's option keys, filled from what the field stores and defaulted where it stores
 * nothing. Parsed, so the form edits copies: shared references would let it mutate the store's
 * metadata behind the modal.
 */
export function toFieldOptionsInput(options: IFieldOptions | null) {
  const parsed = optionInputSchema.safeParse(options ?? {})
  return parsed.success ? parsed.data : optionInputSchema.parse({})
}
