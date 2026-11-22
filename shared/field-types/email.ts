import { z } from 'zod'
import { buildTextSchema, TEXT_FILTER_VALUE, textFromQuery } from '#shared/field-types/text'
import type { IFieldTypeModule } from '#shared/field-types/types'

/** RFC 5321's limit on a forward path. */
export const EMAIL_MAX_LENGTH = 254

export const EMAIL_FIELD_TYPE: IFieldTypeModule<'EMAIL'> = {
  label: 'Email',
  canBeMultiValue: false,
  canLabelRecords: true,
  reference: null,
  upload: null,
  computed: null,
  filter: TEXT_FILTER_VALUE,
  value: {
    base: () => buildTextSchema(EMAIL_MAX_LENGTH).pipe(z.email('Enter an email address')),
    listBase: null,
    blank: () => null,
    fromQuery: textFromQuery,
  },
  options: null,
}
