import { markRaw } from 'vue'
import BaseCheckbox from '~/components/ui/BaseCheckbox.vue'
import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import { BOOLEAN_LABELS, BOOLEAN_UNSET_LABEL, canBeUnset } from '#shared/field-types/boolean'
import type { TFilterValue } from '#shared/types/filter'
import BooleanFieldCell from '~/field-types/boolean/BooleanFieldCell.vue'
import type { IAppFieldType, TRecordFieldControl } from '~/field-types/types'

/** `''` is the segment with no answer: "All" in the filter, "Not set" in a record. */
const booleanAsSegment = {
  toControl: (value: TFilterValue) => (value === true || value === false ? String(value) : ''),
  fromControl: (model: TFilterValue) =>
    model === 'true' ? true : model === 'false' ? false : null,
}

const BOOLEAN_FILTER_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'true', label: BOOLEAN_LABELS.true },
  { value: 'false', label: BOOLEAN_LABELS.false },
]

const BOOLEAN_UNSET_OPTIONS = [
  { value: 'true', label: BOOLEAN_LABELS.true },
  { value: 'false', label: BOOLEAN_LABELS.false },
  { value: '', label: BOOLEAN_UNSET_LABEL },
]

const CHECKBOX_INPUT: TRecordFieldControl = {
  component: markRaw(BaseCheckbox),
  props: (field) => ({ label: field.name }),
  toControl: (value) => value === true,
  fromControl: (model) => model === true,
}

const UNSET_INPUT: TRecordFieldControl = {
  component: markRaw(BaseSegmented),
  props: (field) => ({ label: field.name, options: BOOLEAN_UNSET_OPTIONS }),
  ...booleanAsSegment,
}

export const BOOLEAN_APP_FIELD_TYPE: IAppFieldType<'BOOLEAN'> = {
  input: (field) => (canBeUnset(field) ? UNSET_INPUT : CHECKBOX_INPUT),
  multiInput: null,
  filter: {
    component: markRaw(BaseSegmented),
    props: (field) => ({ label: field.name, options: BOOLEAN_FILTER_OPTIONS }),
    ...booleanAsSegment,
  },
  multiFilter: null,
  cell: markRaw(BooleanFieldCell),
  summary: (value) => (value === true ? BOOLEAN_LABELS.true : BOOLEAN_LABELS.false),
  multiSummary: null,
  formatAggregate: null,
  icon: 'material-symbols:check-box-outline-rounded',
  align: 'start',
  configSummary: (field) => (canBeUnset(field) ? 'can be left unset' : ''),
  configControls: [
    {
      key: 'canBeUnset',
      component: markRaw(BaseCheckbox),
      props: () => ({
        label: `Allow “${BOOLEAN_UNSET_LABEL}”`,
        hint: `A record can leave it unanswered rather than ${BOOLEAN_LABELS.false}.`,
      }),
    },
  ],
  configEditor: null,
}
