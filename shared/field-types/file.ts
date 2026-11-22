import { z } from 'zod'
import { FILE_MAX_BYTES } from '#shared/constants/file'
import type { IFieldTypeModule } from '#shared/field-types/types'

function fileReference(): z.ZodType<string> {
  return z.string().min(1, 'Choose a file')
}

/** An uploaded file's id; whether it may be attached is the server's to check. */
export const FILE_FIELD_TYPE: IFieldTypeModule<'FILE'> = {
  label: 'File',
  canBeMultiValue: true,
  // Its value is a file id
  canLabelRecords: false,
  reference: 'file',
  upload: { maxBytes: FILE_MAX_BYTES, isImageOnly: false },
  computed: null,
  filter: null,
  value: {
    base: fileReference,
    listBase: fileReference,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: null,
}
