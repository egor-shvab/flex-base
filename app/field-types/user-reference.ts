import { markRaw } from 'vue'
import type { IField } from '#shared/types/field'
import MemberFieldSelect from '~/field-types/member/MemberFieldSelect.vue'
import type { IFieldControl } from '~/field-types/types'

export function memberSelectProps(
  field: IField,
  placeholder: string,
  isMultiple = false,
): Record<string, unknown> {
  return {
    label: field.name,
    fieldId: field.id,
    placeholder,
    clearable: true,
    ...(isMultiple ? { multiple: true } : {}),
  }
}

/** One member, on a record or as a filter: the same picker, for a member and an author alike. */
export const MEMBER_FILTER: IFieldControl<string> = {
  component: markRaw(MemberFieldSelect),
  props: (field) => memberSelectProps(field, 'All'),
}
