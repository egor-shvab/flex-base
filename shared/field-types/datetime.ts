import { MOMENT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'

const DATETIME_ERROR = 'Enter a date and time'

/** Wall-clock minutes with no zone: `z.iso.datetime({ local: true })` alone also takes a `Z`. */
const WALL_CLOCK_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/

export const DATETIME_FIELD_TYPE: IFieldTypeModule<'DATETIME'> = {
  label: 'Date & time',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: () => true,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: MOMENT_AGGREGATES,
  filter: { shape: 'range', empty: { from: null, to: null } },
  value: {
    base: () =>
      z.iso
        .datetime({ local: true, precision: -1, error: DATETIME_ERROR })
        .regex(WALL_CLOCK_PATTERN, DATETIME_ERROR),
    listBase: null,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: null,
}
