import { MOMENT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'

export const TIME_FIELD_TYPE: IFieldTypeModule<'TIME'> = {
  label: 'Time',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: MOMENT_AGGREGATES,
  filter: { shape: 'range', empty: { from: null, to: null } },
  value: {
    base: () => z.iso.time({ precision: -1, error: 'Enter a time' }),
    listBase: null,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: null,
}
