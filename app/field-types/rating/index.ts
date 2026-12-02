import { markRaw } from 'vue'
import BaseRange from '~/components/ui/BaseRange.vue'
import BaseRating from '~/components/ui/BaseRating.vue'
import BaseSelect from '~/components/ui/BaseSelect/BaseSelect.vue'
import { RATING_MAX_HIGHEST, RATING_MAX_LOWEST, readRatingMax } from '#shared/field-types/rating'
import type { IField } from '#shared/types/field'
import { summariseAmountRange } from '~/field-types/prose'
import RatingFieldCell from '~/field-types/rating/RatingFieldCell.vue'
import { formatNumber } from '~/utils/format'
import type { IAppFieldType } from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'

/** From the stored highest up: a lower one would orphan the scores above it. */
function buildRatingMaxOptions(field: IField | undefined) {
  const lowest = field === undefined ? RATING_MAX_LOWEST : readRatingMax(field)

  return Array.from({ length: RATING_MAX_HIGHEST - lowest + 1 }, (_, index) => {
    const max = String(lowest + index)
    return { value: max, label: `${max} stars` }
  })
}

export const RATING_APP_FIELD_TYPE: IAppFieldType<'RATING'> = {
  input: {
    component: markRaw(BaseRating),
    props: (field) => ({ label: field.name, max: readRatingMax(field) }),
    toControl: (value) => (typeof value === 'number' ? value : null),
    fromControl: (model) => (typeof model === 'number' ? model : null),
  },
  multiInput: null,
  filter: {
    component: markRaw(BaseRange),
    props: (field) => ({ label: field.name, type: 'number', debounce: QUERY_DEBOUNCE_MS }),
  },
  multiFilter: null,
  cell: markRaw(RatingFieldCell),
  summary: (value) => summariseAmountRange(value, String),
  multiSummary: null,
  formatAggregate: (value) => formatNumber(Number(value)),
  icon: 'material-symbols:star-outline-rounded',
  align: 'start',
  configSummary: (field) => `out of ${readRatingMax(field)}`,
  configControls: [
    {
      key: 'ratingMax',
      component: markRaw(BaseSelect),
      props: ({ field }) => ({
        label: 'Highest score',
        options: buildRatingMaxOptions(field),
      }),
      toControl: (value) => String(value),
      fromControl: (model) => Number(model),
    },
  ],
  configEditor: null,
}
