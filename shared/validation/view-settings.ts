import { z } from 'zod'
import {
  FIELD_CHOICE_MAX_LENGTH,
  FIELD_CHOICES_MAX,
  FIELD_KEY_PATTERN,
} from '#shared/constants/field'
import {
  BOARD_CARD_FIELDS_MAX,
  VIEW_RECORD_COLUMN_KEYS,
  TABLE_VIEW_KINDS,
} from '#shared/constants/table-view'

const VIEW_RECORD_COLUMNS: readonly string[] = VIEW_RECORD_COLUMN_KEYS

const fieldKeySchema = z.string().regex(FIELD_KEY_PATTERN, 'Not a field key')

export const viewColumnKeySchema = z
  .string()
  .refine(
    (key) => FIELD_KEY_PATTERN.test(key) || VIEW_RECORD_COLUMNS.includes(key),
    'Not a field key or a date column',
  )

/** The no-value column counts as one more beside every choice. */
const hiddenColumnsSchema = z
  .array(z.string().max(FIELD_CHOICE_MAX_LENGTH).nullable())
  .max(FIELD_CHOICES_MAX + 1)
  .refine((columns) => new Set(columns).size === columns.length, 'A column is hidden twice')

/** Defaulted, so a row stored before the choice existed reads as automatic. */
const titleFieldKeySchema = fieldKeySchema.nullable().default(null)

const cardFieldKeysSchema = z
  .array(viewColumnKeySchema)
  .max(BOARD_CARD_FIELDS_MAX)
  .refine((keys) => new Set(keys).size === keys.length, 'A field is chosen twice')
  .nullable()
  .default(null)

/** What `TableViewSettings.config` holds: everything but the mode, which is its own column. */
export const viewConfigSchema = z.object({
  calendar: z.object({
    fieldKey: viewColumnKeySchema.nullable(),
    colourFieldKey: fieldKeySchema.nullable(),
    titleFieldKey: titleFieldKeySchema,
  }),
  board: z.object({
    fieldKey: fieldKeySchema.nullable(),
    hiddenColumns: hiddenColumnsSchema,
    titleFieldKey: titleFieldKeySchema,
    cardFieldKeys: cardFieldKeysSchema,
  }),
})

export const viewSettingsInputSchema = viewConfigSchema.extend({
  view: z.enum(TABLE_VIEW_KINDS),
})

export type TViewSettingsInput = z.infer<typeof viewSettingsInputSchema>
