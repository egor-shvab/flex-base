import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseRange from '~/components/ui/BaseRange.vue'
import { blankIsNull } from '~/field-types/adapters'
import DateTimeFieldCell from '~/field-types/datetime/DateTimeFieldCell.vue'
import { summariseMomentRange } from '~/field-types/prose'
import type { IAppFieldType } from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'
import { formatDateTime, formatDateTimeProse } from '~/utils/format'

export const DATETIME_APP_FIELD_TYPE: IAppFieldType<'DATETIME'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, type: 'datetime-local' }),
    ...blankIsNull,
  },
  multiInput: null,
  filter: {
    component: markRaw(BaseRange),
    props: (field) => ({ label: field.name, type: 'datetime-local', debounce: QUERY_DEBOUNCE_MS }),
  },
  multiFilter: null,
  cell: markRaw(DateTimeFieldCell),
  summary: (value) => summariseMomentRange(value, (bound) => formatDateTimeProse(String(bound))),
  multiSummary: null,
  formatAggregate: (value) => formatDateTime(String(value)),
  icon: 'material-symbols:event-outline-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
