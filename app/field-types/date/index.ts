import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseRange from '~/components/ui/BaseRange.vue'
import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import { readDatePrecision } from '#shared/field-types/date'
import type { IField, TDatePrecision } from '#shared/types/field'
import type { TFilterValue } from '#shared/types/filter'
import type { IDateRange, INumberRange } from '#shared/types/range'
import { isRangeFilterValue } from '#shared/utils/filter'
import { blankIsNull } from '~/field-types/adapters'
import DateFieldCell from '~/field-types/date/DateFieldCell.vue'
import { summariseRange } from '~/field-types/prose'
import type { IAppFieldType, IFieldControl, TRecordFieldControl } from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'
import { formatDateProse } from '~/utils/format'

type TPeriodPrecision = Exclude<TDatePrecision, 'day'>

/** How a month or year control spells its period, and how much of a stored day that keeps. */
const PERIOD_CONTROLS: Record<
  TPeriodPrecision,
  { type: 'month' | 'number'; placeholder: string; pattern: RegExp; length: number }
> = {
  month: { type: 'month', placeholder: 'YYYY-MM', pattern: /^\d{4}-(0[1-9]|1[0-2])$/, length: 7 },
  year: { type: 'number', placeholder: 'YYYY', pattern: /^\d{4}$/, length: 4 },
}

function toPeriodStart(period: string, precision: TPeriodPrecision): string {
  return precision === 'month' ? `${period}-01` : `${period}-01-01`
}

function toPeriodEnd(period: string, precision: TPeriodPrecision): string {
  if (precision === 'year') return `${period}-12-31`

  const [year, month] = period.split('-').map(Number) as [number, number]
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()

  return `${period}-${String(lastDay)}`
}

/** What a period control holds, as the day its period starts or ends; `null` for anything else. */
function readPeriod(
  model: TFilterValue,
  precision: TPeriodPrecision,
  toDay: (period: string, precision: TPeriodPrecision) => string,
): string | null {
  const period = typeof model === 'number' ? String(model) : model
  if (typeof period !== 'string') return null

  const trimmed = period.trim()
  return PERIOD_CONTROLS[precision].pattern.test(trimmed) ? toDay(trimmed, precision) : null
}

function buildPeriodInput(precision: TPeriodPrecision): TRecordFieldControl {
  const { type, placeholder, length } = PERIOD_CONTROLS[precision]

  return {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, type, placeholder }),
    toControl: (value) => (typeof value === 'string' ? value.slice(0, length) : ''),
    fromControl: (model) => {
      if (typeof model !== 'string' || model.trim() === '') return null

      // Kept as-is when it names no period, so the schema reports "Enter a valid date"
      return readPeriod(model, precision, toPeriodStart) ?? model
    },
  }
}

function buildDayRangeProps(field: IField) {
  return { label: field.name, type: 'date', debounce: QUERY_DEBOUNCE_MS }
}

/** A period's range runs to the end of its last period: a coarsened field still holds any day. */
function buildPeriodFilter(precision: TPeriodPrecision): IFieldControl<IDateRange> {
  const { type, length } = PERIOD_CONTROLS[precision]
  const toBound = (value: string | number | null) => {
    if (value === null) return null

    const period = String(value).slice(0, length)
    return type === 'number' ? Number(period) : period
  }

  return {
    component: markRaw(BaseRange),
    props: (field) => ({ ...buildDayRangeProps(field), type }),
    toControl: (value) =>
      isRangeFilterValue(value)
        ? ({ from: toBound(value.from), to: toBound(value.to) } as INumberRange | IDateRange)
        : value,
    fromControl: (model) =>
      isRangeFilterValue(model)
        ? {
            from: readPeriod(model.from, precision, toPeriodStart),
            to: readPeriod(model.to, precision, toPeriodEnd),
          }
        : { from: null, to: null },
  }
}

const DATE_INPUTS: Record<TDatePrecision, TRecordFieldControl> = {
  day: {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, type: 'date' }),
    ...blankIsNull,
  },
  month: buildPeriodInput('month'),
  year: buildPeriodInput('year'),
}

const DATE_FILTERS: Record<TDatePrecision, IFieldControl<IDateRange>> = {
  day: { component: markRaw(BaseRange), props: buildDayRangeProps },
  month: buildPeriodFilter('month'),
  year: buildPeriodFilter('year'),
}

const DATE_PRECISION_OPTIONS: { value: TDatePrecision; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
]

export const DATE_APP_FIELD_TYPE: IAppFieldType<'DATE'> = {
  input: (field) => DATE_INPUTS[readDatePrecision(field)],
  multiInput: null,
  filter: (field) => DATE_FILTERS[readDatePrecision(field)],
  multiFilter: null,
  cell: markRaw(DateFieldCell),
  summary: (value, field) =>
    summariseRange(
      value,
      (bound) => formatDateProse(String(bound), readDatePrecision(field)),
      (from, to) => {
        if (from !== to) return `between ${from} and ${to}`

        return `${readDatePrecision(field) === 'day' ? 'on' : 'in'} ${from}`
      },
      (from) => `from ${from}`,
      (to) => `until ${to}`,
    ),
  multiSummary: null,
  icon: 'material-symbols:calendar-today-outline-rounded',
  align: 'start',
  configSummary: (field) => {
    const precision = readDatePrecision(field)

    return precision === 'day' ? '' : `${precision} only`
  },
  configControls: [
    {
      key: 'datePrecision',
      component: markRaw(BaseSegmented),
      props: () => ({ label: 'Precision', options: DATE_PRECISION_OPTIONS }),
    },
  ],
  configEditor: null,
}
