import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import { blankIsNull } from '~/field-types/adapters'
import EmailFieldCell from '~/field-types/email/EmailFieldCell.vue'
import { summariseContains } from '~/field-types/prose'
import { TEXT_FILTER } from '~/field-types/typed-text'
import type { IAppFieldType } from '~/field-types/types'

export const EMAIL_APP_FIELD_TYPE: IAppFieldType<'EMAIL'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, type: 'email', trim: true }),
    ...blankIsNull,
  },
  multiInput: null,
  filter: TEXT_FILTER,
  multiFilter: null,
  cell: markRaw(EmailFieldCell),
  summary: summariseContains,
  multiSummary: null,
  formatAggregate: null,
  icon: 'material-symbols:mail-outline-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
