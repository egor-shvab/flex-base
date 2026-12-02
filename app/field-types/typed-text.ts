import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import type { IFieldControl } from '~/field-types/types'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'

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
