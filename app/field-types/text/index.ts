import { markRaw } from 'vue'
import BaseCheckbox from '~/components/ui/BaseCheckbox.vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseTextarea from '~/components/ui/BaseTextarea.vue'
import { isMultiline, MULTILINE_CHANGE_ERROR, TEXT_LONG_MAX_LENGTH } from '#shared/field-types/text'
import type { IField } from '#shared/types/field'
import { blankIsNull } from '~/field-types/adapters'
import TextFieldCell from '~/field-types/text/TextFieldCell.vue'
import type {
  IAppFieldType,
  IFieldControl,
  TFilterSummary,
  TRecordFieldControl,
} from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'
import { formatNumber } from '~/utils/format'

const textInputProps = (field: IField) => ({ label: field.name, trim: true })

const SINGLE_LINE_INPUT: TRecordFieldControl = {
  component: markRaw(BaseInput),
  props: textInputProps,
  ...blankIsNull,
}

const MULTILINE_INPUT: TRecordFieldControl = {
  component: markRaw(BaseTextarea),
  props: textInputProps,
  ...blankIsNull,
}

/** Every type stored as typed text filters by what its value contains. */
export const TEXT_FILTER: IFieldControl<string> = {
  component: markRaw(BaseInput),
  props: (field) => ({
    label: field.name,
    placeholder: 'Contains…',
    debounce: QUERY_DEBOUNCE_MS,
    trim: true,
  }),
}

export const summariseContains: TFilterSummary = (value) => `contains ${String(value)}`

export const TEXT_APP_FIELD_TYPE: IAppFieldType<'TEXT'> = {
  input: (field) => (isMultiline(field) ? MULTILINE_INPUT : SINGLE_LINE_INPUT),
  multiInput: null,
  filter: TEXT_FILTER,
  multiFilter: null,
  cell: markRaw(TextFieldCell),
  summary: summariseContains,
  multiSummary: null,
  icon: 'material-symbols:text-fields-rounded',
  align: 'start',
  configSummary: (field) => (isMultiline(field) ? 'multiple lines' : ''),
  configControls: [
    {
      key: 'multiline',
      component: markRaw(BaseCheckbox),
      props: ({ field }) => {
        const isLocked = field !== undefined && isMultiline(field)

        return {
          label: 'Multiple lines',
          hint: isLocked
            ? `${MULTILINE_CHANGE_ERROR}.`
            : `Line breaks, up to ${formatNumber(TEXT_LONG_MAX_LENGTH)} characters.`,
          disabled: isLocked,
        }
      },
    },
  ],
  configEditor: null,
}
