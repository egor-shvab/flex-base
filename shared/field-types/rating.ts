import { SCORE_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField } from '#shared/types/field'

export const RATING_MAX_DEFAULT = 5

export const RATING_MAX_LOWEST = 3

export const RATING_MAX_HIGHEST = 10

export const RATING_MAX_CHANGE_ERROR = 'A rating’s highest score cannot be lowered'

export function readRatingMax(field: IField): number {
  return field.options?.ratingMax ?? RATING_MAX_DEFAULT
}

const ratingMaxSchema = z
  .number()
  .int()
  .min(RATING_MAX_LOWEST, `Must be at least ${RATING_MAX_LOWEST}`)
  .max(RATING_MAX_HIGHEST, `Must be at most ${RATING_MAX_HIGHEST}`)

const ratingOptionInput = { ratingMax: ratingMaxSchema.default(RATING_MAX_DEFAULT) }

const ratingOptionStored = { ratingMax: ratingMaxSchema.optional() }

export const RATING_FIELD_TYPE: IFieldTypeModule<
  'RATING',
  typeof ratingOptionInput,
  typeof ratingOptionStored
> = {
  label: 'Rating',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: SCORE_AGGREGATES,
  filter: { shape: 'range', empty: { from: null, to: null } },
  value: {
    base: (field) => {
      const max = readRatingMax(field)
      const message = `Choose from 1 to ${max}`

      return z.number(message).int(message).min(1, message).max(max, message)
    },
    listBase: null,
    blank: () => null,
    fromQuery: (raw) => Number(raw),
  },
  options: {
    input: ratingOptionInput,
    stored: ratingOptionStored,
    toStored: (input) =>
      input.ratingMax === RATING_MAX_DEFAULT ? {} : { ratingMax: input.ratingMax },
    // A stored score above the new highest would stop passing the schema on its next edit
    findChangeError: (stored, next) =>
      (next.ratingMax ?? RATING_MAX_DEFAULT) < (stored.ratingMax ?? RATING_MAX_DEFAULT)
        ? RATING_MAX_CHANGE_ERROR
        : undefined,
  },
}
