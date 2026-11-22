import { markRaw } from 'vue'
import { UNKNOWN_USER_LABEL } from '#shared/constants/record'
import type { IField } from '#shared/types/field'
import { blankIsNull, listValue } from '~/field-types/adapters'
import MemberFieldCell from '~/field-types/member/MemberFieldCell.vue'
import MemberFieldSelect from '~/field-types/member/MemberFieldSelect.vue'
import { summariseList } from '~/field-types/prose'
import type { IAppFieldType, IFieldControl, IFilterSummaryContext } from '~/field-types/types'
import type { TFilterValue } from '#shared/types/filter'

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

export function summariseMember(ctx: IFilterSummaryContext, userId: string): string {
  return ctx.findUser(userId)?.name ?? UNKNOWN_USER_LABEL
}

/** One member, on a record or as a filter: the same picker, which the author's filter shares. */
export const MEMBER_FILTER: IFieldControl<string> = {
  component: markRaw(MemberFieldSelect),
  props: (field) => memberSelectProps(field, 'All'),
}

export const MEMBER_APP_FIELD_TYPE: IAppFieldType<'MEMBER'> = {
  input: {
    component: markRaw(MemberFieldSelect),
    props: (field) => memberSelectProps(field, '— Select —'),
    ...blankIsNull,
  },
  multiInput: {
    component: markRaw(MemberFieldSelect),
    props: (field) => memberSelectProps(field, '— Select —', true),
    ...listValue,
  },
  filter: MEMBER_FILTER,
  multiFilter: {
    component: markRaw(MemberFieldSelect),
    props: (field) => memberSelectProps(field, 'All', true),
  } satisfies IFieldControl<TFilterValue>,
  cell: markRaw(MemberFieldCell),
  summary: (value, _field, ctx) => `is ${summariseMember(ctx, String(value))}`,
  multiSummary: (value, _field, ctx) => summariseList(value, (id) => summariseMember(ctx, id)),
  icon: 'material-symbols:person-outline-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
