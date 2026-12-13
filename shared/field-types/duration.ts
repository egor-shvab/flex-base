import { AMOUNT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'

export const SECONDS_PER_MINUTE = 60

export const SECONDS_PER_HOUR = 3600

export const DURATION_MAX_HOURS = 10_000

const DURATION_ERROR = 'Enter a duration, such as 2h 30m'

export const DURATION_FIELD_TYPE: IFieldTypeModule<'DURATION'> = {
  label: 'Duration',
  canBeMultiValue: false,
  // A label would show the stored seconds
  canLabelRecords: false,
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: AMOUNT_AGGREGATES,
  filter: { shape: 'range', empty: { from: null, to: null } },
  value: {
    base: () =>
      z
        .number(DURATION_ERROR)
        .int(DURATION_ERROR)
        .min(0, DURATION_ERROR)
        .max(
          DURATION_MAX_HOURS * SECONDS_PER_HOUR,
          `Must be at most ${DURATION_MAX_HOURS.toLocaleString('en-GB')} hours`,
        ),
    listBase: null,
    blank: () => null,
    fromQuery: (raw) => Number(raw),
  },
  options: null,
}
