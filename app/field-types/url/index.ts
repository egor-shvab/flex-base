import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import { blankIsNull } from '~/field-types/adapters'
import UrlFieldCell from '~/field-types/url/UrlFieldCell.vue'
import { summariseContains } from '~/field-types/prose'
import { TEXT_FILTER } from '~/field-types/typed-text'
import type { IAppFieldType } from '~/field-types/types'

export const URL_APP_FIELD_TYPE: IAppFieldType<'URL'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, type: 'url', trim: true, placeholder: 'https://' }),
    ...blankIsNull,
  },
  multiInput: null,
  filter: TEXT_FILTER,
  multiFilter: null,
  cell: markRaw(UrlFieldCell),
  summary: summariseContains,
  multiSummary: null,
  formatAggregate: null,
  icon: 'material-symbols:link-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
