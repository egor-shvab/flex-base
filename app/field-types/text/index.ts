import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import { blankIsNull } from '~/field-types/adapters'
import TextFieldCell from '~/field-types/text/TextFieldCell.vue'
import type { IAppFieldType } from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'

export const TEXT_APP_FIELD_TYPE: IAppFieldType<'TEXT'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, trim: true }),
    ...blankIsNull,
  },
  multiInput: null,
  filter: {
    component: markRaw(BaseInput),
    props: (field) => ({
      label: field.name,
      placeholder: 'Contains…',
      debounce: QUERY_DEBOUNCE_MS,
      trim: true,
    }),
  },
  multiFilter: null,
  cell: markRaw(TextFieldCell),
  summary: (value) => `contains ${String(value)}`,
  multiSummary: null,
  icon: 'material-symbols:text-fields-rounded',
  align: 'start',
  configSummary: null,
  configEditor: null,
}
