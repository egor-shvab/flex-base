import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseRange from '~/components/ui/BaseRange.vue'
import { blankIsNull } from '~/field-types/adapters'
import { summariseMomentRange } from '~/field-types/prose'
import TimeFieldCell from '~/field-types/time/TimeFieldCell.vue'
import type { IAppFieldType } from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'

export const TIME_APP_FIELD_TYPE: IAppFieldType<'TIME'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, type: 'time' }),
    ...blankIsNull,
  },
  multiInput: null,
  filter: {
    component: markRaw(BaseRange),
    props: (field) => ({ label: field.name, type: 'time', debounce: QUERY_DEBOUNCE_MS }),
  },
  multiFilter: null,
  cell: markRaw(TimeFieldCell),
  summary: (value) => summariseMomentRange(value, String),
  multiSummary: null,
  formatAggregate: String,
  icon: 'material-symbols:schedule-outline-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
