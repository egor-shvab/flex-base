import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseRange from '~/components/ui/BaseRange.vue'
import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import BaseSelect from '~/components/ui/BaseSelect/BaseSelect.vue'
import { CURRENCY_CODES } from '#shared/constants/field'
import { findCurrency, readNumberFormat } from '#shared/field-types/number'
import type { IField, TNumberFormat } from '#shared/types/field'
import NumberFieldCell from '~/field-types/number/NumberFieldCell.vue'
import { summariseRange } from '~/field-types/prose'
import type { IAppFieldType } from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'
import { formatCurrencyName, formatNumberValue } from '~/utils/format'

const NUMBER_FORMAT_OPTIONS: { value: TNumberFormat; label: string }[] = [
  { value: 'plain', label: 'Number' },
  { value: 'currency', label: 'Currency' },
  { value: 'percent', label: 'Percent' },
]

const CURRENCY_OPTIONS = CURRENCY_CODES.map((code) => ({
  value: code,
  label: `${code} · ${formatCurrencyName(code)}`,
}))

function findNumberHint(field: IField): string | undefined {
  const currency = findCurrency(field)
  if (currency !== undefined) return `In ${currency}`

  return readNumberFormat(field) === 'percent' ? 'In percent: 15 means 15%' : undefined
}

export const NUMBER_APP_FIELD_TYPE: IAppFieldType<'NUMBER'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({ label: field.name, type: 'number', hint: findNumberHint(field) }),
    toControl: (value) => (value === null || typeof value === 'object' ? '' : String(value)),
    fromControl: (model) => {
      if (typeof model !== 'string') return null

      const trimmed = model.trim()
      if (trimmed === '') return null

      // Kept as-is when unparseable, so the schema reports "Enter a number"
      const parsed = Number(trimmed)
      return Number.isNaN(parsed) ? trimmed : parsed
    },
  },
  multiInput: null,
  filter: {
    component: markRaw(BaseRange),
    props: (field) => ({ label: field.name, type: 'number', debounce: QUERY_DEBOUNCE_MS }),
  },
  multiFilter: null,
  cell: markRaw(NumberFieldCell),
  summary: (value, field) =>
    summariseRange(
      value,
      (bound) => formatNumberValue(Number(bound), field),
      (from, to) => `between ${from} and ${to}`,
      (from) => `${from} or more`,
      (to) => `${to} or less`,
    ),
  multiSummary: null,
  icon: 'material-symbols:numbers-rounded',
  align: 'end',
  configSummary: (field) => {
    const currency = findCurrency(field)
    if (currency !== undefined) return `in ${currency}`

    return readNumberFormat(field) === 'percent' ? 'percent' : ''
  },
  configControls: [
    {
      key: 'numberFormat',
      component: markRaw(BaseSegmented),
      props: () => ({ label: 'Show as', options: NUMBER_FORMAT_OPTIONS }),
    },
    {
      key: 'currency',
      component: markRaw(BaseSelect),
      props: () => ({ label: 'Currency', options: CURRENCY_OPTIONS, searchable: true }),
      isVisible: (form) => form.numberFormat === 'currency',
    },
  ],
  configEditor: null,
}
