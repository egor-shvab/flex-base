import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import { blankIsNull } from '~/field-types/adapters'
import PhoneFieldCell from '~/field-types/phone/PhoneFieldCell.vue'
import { summariseContains } from '~/field-types/prose'
import { TEXT_FILTER } from '~/field-types/typed-text'
import type { IAppFieldType } from '~/field-types/types'

export const PHONE_APP_FIELD_TYPE: IAppFieldType<'PHONE'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, type: 'tel', trim: true }),
    ...blankIsNull,
  },
  multiInput: null,
  filter: TEXT_FILTER,
  multiFilter: null,
  cell: markRaw(PhoneFieldCell),
  summary: summariseContains,
  multiSummary: null,
  formatAggregate: null,
  icon: 'material-symbols:call-outline-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
