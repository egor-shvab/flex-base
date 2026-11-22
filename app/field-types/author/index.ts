import { markRaw } from 'vue'
import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import { readAuthorSource } from '#shared/field-types/author'
import type { TAuthorSource } from '#shared/types/field'
import MemberFieldCell from '~/field-types/member/MemberFieldCell.vue'
import { MEMBER_FILTER, summariseMember } from '~/field-types/member'
import type { IAppFieldType } from '~/field-types/types'

const AUTHOR_SOURCE_OPTIONS: { value: TAuthorSource; label: string }[] = [
  { value: 'createdBy', label: 'Created by' },
  { value: 'updatedBy', label: 'Last edited by' },
]

/** Computed: the record form shows it read-only, so `input` is never mounted — the filter is. */
export const AUTHOR_APP_FIELD_TYPE: IAppFieldType<'AUTHOR'> = {
  input: { ...MEMBER_FILTER, toControl: (value) => value, fromControl: (model) => model as string },
  multiInput: null,
  filter: MEMBER_FILTER,
  multiFilter: null,
  cell: markRaw(MemberFieldCell),
  summary: (value, _field, ctx) => `is ${summariseMember(ctx, String(value))}`,
  multiSummary: null,
  icon: 'material-symbols:badge-outline-rounded',
  align: 'start',
  configSummary: (field) =>
    readAuthorSource(field) === 'createdBy' ? 'created by' : 'last edited by',
  configControls: [
    {
      key: 'authorSource',
      component: markRaw(BaseSegmented),
      props: () => ({ label: 'Shows', options: AUTHOR_SOURCE_OPTIONS }),
    },
  ],
  configEditor: null,
}
