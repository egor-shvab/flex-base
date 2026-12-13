import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import { BADGE_COLORS, DEFAULT_BADGE_COLOR } from '#shared/constants/color'
import { FIELD_CHOICE_MAX_LENGTH, FIELD_CHOICES_MAX } from '#shared/constants/field'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { TBadgeColor } from '#shared/types/color'
import type { IField } from '#shared/types/field'

export function choiceValues(field: IField): string[] {
  return (field.options?.choices ?? []).map((choice) => choice.value)
}

export function choiceOptions(
  field: IField,
): { value: string; label: string; color: TBadgeColor }[] {
  return (field.options?.choices ?? []).map((choice) => ({
    value: choice.value,
    label: choice.value,
    color: choice.color,
  }))
}

export function badgeColorFor(field: IField, value: string): TBadgeColor {
  return (
    field.options?.choices?.find((choice) => choice.value === value)?.color ?? DEFAULT_BADGE_COLOR
  )
}

function choiceEnum(field: IField): z.ZodType<string> {
  return z.enum(choiceValues(field) as [string, ...string[]], 'Choose a value')
}

const selectOptionInput = {
  choices: z
    .array(
      z.object({
        value: z
          .string()
          .trim()
          .min(1, 'Choice cannot be empty')
          .max(
            FIELD_CHOICE_MAX_LENGTH,
            `A choice can be at most ${FIELD_CHOICE_MAX_LENGTH} characters`,
          ),
        color: z.enum(BADGE_COLORS).default(DEFAULT_BADGE_COLOR),
      }),
    )
    .max(FIELD_CHOICES_MAX, `A field can have at most ${FIELD_CHOICES_MAX} choices`)
    .default([]),
}

const selectOptionStored = {
  choices: z.array(z.object({ value: z.string(), color: z.enum(BADGE_COLORS) })).optional(),
}

export const SELECT_FIELD_TYPE: IFieldTypeModule<
  'SELECT',
  typeof selectOptionInput,
  typeof selectOptionStored
> = {
  label: 'Select',
  canBeMultiValue: true,
  canLabelRecords: true,
  calendar: null,
  board: true,
  reference: null,
  upload: null,
  computed: null,
  aggregates: DISTINCT_AGGREGATES,
  filter: { shape: 'list', empty: [] },
  value: {
    base: choiceEnum,
    listBase: choiceEnum,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: {
    input: selectOptionInput,
    stored: selectOptionStored,
    refine(input, ctx) {
      if (input.choices.length < 1) {
        ctx.addIssue({ code: 'custom', path: ['choices'], message: 'Add at least one choice' })
      }
      const values = input.choices.map((choice) => choice.value)
      if (new Set(values).size !== values.length) {
        ctx.addIssue({ code: 'custom', path: ['choices'], message: 'Choices must be unique' })
      }
    },
    toStored: (input) => ({ choices: input.choices }),
    findChangeError: () => undefined,
  },
}
