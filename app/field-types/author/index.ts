import { markRaw } from 'vue'
import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import { readAuthorSource } from '#shared/field-types/author'
import type { TAuthorSource } from '#shared/types/field'
import MemberFieldCell from '~/field-types/member/MemberFieldCell.vue'
import { summariseMember } from '~/field-types/prose'
import { MEMBER_FILTER } from '~/field-types/user-reference'
import type { IAppFieldType } from '~/field-types/types'

const AUTHOR_SOURCE_OPTIONS: { value: TAuthorSource; label: string }[] = [
  { value: 'createdBy', label: 'Created by' },
  { value: 'updatedBy', label: 'Last edited by' },
]

/** Computed: no form edits it, so it has no input — only the member filter and cell. */
export const AUTHOR_APP_FIELD_TYPE: IAppFieldType<'AUTHOR'> = {
  input: null,
  multiInput: null,
  filter: MEMBER_FILTER,
  multiFilter: null,
  cell: markRaw(MemberFieldCell),
  summary: (value, _field, ctx) => `is ${summariseMember(ctx, String(value))}`,
  multiSummary: null,
  formatAggregate: null,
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
