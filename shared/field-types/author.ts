import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import { buildReferenceSchema } from '#shared/field-types/reference-value'
import type { IFieldTypeModule } from '#shared/field-types/types'
import type { IField, TAuthorSource } from '#shared/types/field'

export const AUTHOR_SOURCES = ['createdBy', 'updatedBy'] as const

export function readAuthorSource(field: IField): TAuthorSource {
  return field.options?.authorSource ?? 'createdBy'
}

const authorOptionInput = { authorSource: z.enum(AUTHOR_SOURCES).default('createdBy') }

const authorOptionStored = { authorSource: z.enum(AUTHOR_SOURCES).optional() }

/** Who created the record, or saved it last: read from the record, so never written or required. */
export const AUTHOR_FIELD_TYPE: IFieldTypeModule<
  'AUTHOR',
  typeof authorOptionInput,
  typeof authorOptionStored
> = {
  label: 'Author',
  canBeMultiValue: false,
  canLabelRecords: false,
  calendar: null,
  board: false,
  reference: 'user',
  upload: null,
  computed: (record, field) =>
    readAuthorSource(field) === 'createdBy' ? record.createdById : record.updatedById,
  aggregates: DISTINCT_AGGREGATES,
  filter: { shape: 'scalar', empty: '' },
  value: {
    // A filter's value: the record schema leaves a computed field out
    base: buildReferenceSchema('Choose a member'),
    listBase: null,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: {
    input: authorOptionInput,
    stored: authorOptionStored,
    toStored: (input) =>
      input.authorSource === 'createdBy' ? {} : { authorSource: input.authorSource },
    findChangeError: () => undefined,
  },
}
