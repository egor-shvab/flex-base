import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseRange from '~/components/ui/BaseRange.vue'
import type { TFilterValue } from '#shared/types/filter'
import type { IDateRange, INumberRange } from '#shared/types/range'
import { isRangeFilterValue } from '#shared/utils/filter'
import DurationFieldCell from '~/field-types/duration/DurationFieldCell.vue'
import { summariseAmountRange } from '~/field-types/prose'
import type { IAppFieldType } from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'
import { formatDuration, parseDuration } from '~/utils/duration'

function toDurationText(value: TFilterValue): string | null {
  return typeof value === 'number' ? formatDuration(value) : null
}

function readDurationBound(model: TFilterValue): number | null {
  return typeof model === 'string' ? (parseDuration(model) ?? null) : null
}

export const DURATION_APP_FIELD_TYPE: IAppFieldType<'DURATION'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({
      label: field.name,
      placeholder: '2h 30m',
      hint: 'Such as 2h 30m, 1:45, or 90 for minutes.',
      trim: true,
    }),
    toControl: (value) => (typeof value === 'string' ? value : (toDurationText(value) ?? '')),
    fromControl: (model) => {
      if (typeof model !== 'string' || model.trim() === '') return null

      // Kept as-is when unparseable, so the schema reports "Enter a duration"
      return parseDuration(model) ?? model
    },
  },
  multiInput: null,
  filter: {
    component: markRaw(BaseRange),
    props: (field) => ({ label: field.name, type: 'text', debounce: QUERY_DEBOUNCE_MS }),
    toControl: (value) =>
      isRangeFilterValue(value)
        ? ({ from: toDurationText(value.from), to: toDurationText(value.to) } as
            INumberRange | IDateRange)
        : value,
    fromControl: (model) =>
      isRangeFilterValue(model)
        ? { from: readDurationBound(model.from), to: readDurationBound(model.to) }
        : { from: null, to: null },
  },
  multiFilter: null,
  cell: markRaw(DurationFieldCell),
  summary: (value) => summariseAmountRange(value, (bound) => formatDuration(Number(bound))),
  multiSummary: null,
  icon: 'material-symbols:timer-outline-rounded',
  align: 'end',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
