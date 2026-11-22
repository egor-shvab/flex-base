import { markRaw } from 'vue'
import { FILE_MAX_BYTES } from '#shared/constants/file'
import FileFieldCell from '~/field-types/file/FileFieldCell.vue'
import FileFieldInput from '~/field-types/file/FileFieldInput.vue'
import { listValue } from '~/field-types/adapters'
import type { IAppFieldType, TRecordFieldControl } from '~/field-types/types'

function buildFileInput(isMultiple: boolean): TRecordFieldControl {
  return {
    component: markRaw(FileFieldInput),
    props: (field) => ({
      label: field.name,
      fieldId: field.id,
      maxBytes: FILE_MAX_BYTES,
      buttonLabel: isMultiple ? 'Add files' : 'Add file',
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
export const FILE_APP_FIELD_TYPE: IAppFieldType<'FILE'> = {
  input: buildFileInput(false),
  multiInput: buildFileInput(true),
  filter: null,
  multiFilter: null,
  cell: markRaw(FileFieldCell),
  summary: () => '',
  multiSummary: null,
  icon: 'material-symbols:attach-file-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
