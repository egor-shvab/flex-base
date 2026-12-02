import { markRaw } from 'vue'
import { blankIsNull, listValue } from '~/field-types/adapters'
import MemberFieldCell from '~/field-types/member/MemberFieldCell.vue'
import MemberFieldSelect from '~/field-types/member/MemberFieldSelect.vue'
import { summariseList, summariseMember } from '~/field-types/prose'
import { MEMBER_FILTER, memberSelectProps } from '~/field-types/user-reference'
import type { IAppFieldType, IFieldControl } from '~/field-types/types'
import type { TFilterValue } from '#shared/types/filter'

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
  formatAggregate: null,
  icon: 'material-symbols:person-outline-rounded',
  align: 'start',
  configSummary: () => '',
  configControls: [],
  configEditor: null,
}
