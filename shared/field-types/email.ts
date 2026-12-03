import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import { buildTextSchema, parseTextQuery, TEXT_FILTER_VALUE } from '#shared/field-types/typed-text'
import type { IFieldTypeModule } from '#shared/field-types/types'

/** RFC 5321's limit on a forward path. */
export const EMAIL_MAX_LENGTH = 254

export const EMAIL_FIELD_TYPE: IFieldTypeModule<'EMAIL'> = {
  label: 'Email',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: DISTINCT_AGGREGATES,
  filter: TEXT_FILTER_VALUE,
  value: {
    base: () => buildTextSchema(EMAIL_MAX_LENGTH).pipe(z.email('Enter an email address')),
    listBase: null,
    blank: () => null,
    fromQuery: parseTextQuery,
  },
  options: null,
}
