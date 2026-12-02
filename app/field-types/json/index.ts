import { markRaw } from 'vue'
import BaseTextarea from '~/components/ui/BaseTextarea.vue'
import { blankIsNull } from '~/field-types/adapters'
import JsonFieldCell from '~/field-types/json/JsonFieldCell.vue'
import { summariseContains } from '~/field-types/prose'
import { TEXT_FILTER } from '~/field-types/typed-text'
import type { IAppFieldType } from '~/field-types/types'

/** Indented two spaces once it parses; kept as typed while it does not, for the schema to report. */
function toFormattedJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

export const JSON_APP_FIELD_TYPE: IAppFieldType<'JSON'> = {
  input: {
    component: markRaw(BaseTextarea),
    props: (field) => ({ label: field.name, trim: true, mono: true, rows: 6 }),
    toControl: blankIsNull.toControl,
    fromControl: (model) =>
      typeof model === 'string' && model.trim() !== '' ? toFormattedJson(model.trim()) : null,
  },
  multiInput: null,
  filter: TEXT_FILTER,
  multiFilter: null,
  cell: markRaw(JsonFieldCell),
  summary: summariseContains,
  multiSummary: null,
  formatAggregate: null,
  icon: 'material-symbols:data-object-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
