import { markRaw } from 'vue'
import { IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from '#shared/constants/file'
import ImageFieldCell from '~/field-types/image/ImageFieldCell.vue'
import FileFieldInput from '~/field-types/file/FileFieldInput.vue'
import { listValue } from '~/field-types/adapters'
import type { IAppFieldType, TRecordFieldControl } from '~/field-types/types'

const IMAGE_ACCEPT = IMAGE_MIME_TYPES.join(',')

function buildImageInput(isMultiple: boolean): TRecordFieldControl {
  return {
    component: markRaw(FileFieldInput),
    props: (field) => ({
      label: field.name,
      fieldId: field.id,
      maxBytes: IMAGE_MAX_BYTES,
      buttonLabel: isMultiple ? 'Add images' : 'Add image',
      accept: IMAGE_ACCEPT,
      ...(isMultiple ? { multiple: true } : {}),
    }),
    ...(isMultiple
      ? listValue
      : {
          toControl: (value) => (typeof value === 'string' ? value : ''),
          fromControl: (model) => (typeof model === 'string' && model !== '' ? model : null),
        }),
  }
}

/** Nothing filters by a file; it sorts by the (first) file's name. */
export const IMAGE_APP_FIELD_TYPE: IAppFieldType<'IMAGE'> = {
  input: buildImageInput(false),
  multiInput: buildImageInput(true),
  filter: null,
  multiFilter: null,
  cell: markRaw(ImageFieldCell),
  summary: () => '',
  multiSummary: null,
  formatAggregate: null,
  icon: 'material-symbols:image-outline-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
