import { PRESENCE_AGGREGATES } from '#shared/constants/aggregate'
import { FILE_MAX_BYTES } from '#shared/constants/file'
import { buildReferenceSchema } from '#shared/field-types/reference-value'
import type { IFieldTypeModule } from '#shared/field-types/types'

const fileReference = buildReferenceSchema('Choose a file')

/** An uploaded file's id; whether it may be attached is the server's to check. */
export const FILE_FIELD_TYPE: IFieldTypeModule<'FILE'> = {
  label: 'File',
  canBeMultiValue: true,
  // Its value is a file id
  canLabelRecords: false,
  calendar: null,
  board: false,
  reference: 'file',
  upload: { maxBytes: FILE_MAX_BYTES, isImageOnly: false },
  computed: null,
  aggregates: PRESENCE_AGGREGATES,
  filter: null,
  value: {
    base: fileReference,
    listBase: fileReference,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: null,
}
