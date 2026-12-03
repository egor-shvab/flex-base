import { PRESENCE_AGGREGATES } from '#shared/constants/aggregate'
import { IMAGE_MAX_BYTES } from '#shared/constants/file'
import { buildReferenceSchema } from '#shared/field-types/reference-value'
import type { IFieldTypeModule } from '#shared/field-types/types'

const fileReference = buildReferenceSchema('Choose a file')

/** An uploaded image's id; whether it may be attached is the server's to check. */
export const IMAGE_FIELD_TYPE: IFieldTypeModule<'IMAGE'> = {
  label: 'Image',
  canBeMultiValue: true,
  // Its value is a file id
  canLabelRecords: false,
  calendar: null,
  board: false,
  reference: 'file',
  upload: { maxBytes: IMAGE_MAX_BYTES, isImageOnly: true },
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
