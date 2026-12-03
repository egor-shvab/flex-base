import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { buildReferenceSchema } from '#shared/field-types/reference-value'
import type { IFieldTypeModule } from '#shared/field-types/types'

const memberReference = buildReferenceSchema('Choose a member')

/** A workspace member's user id; whether it names a member is the server's to check. */
export const MEMBER_FIELD_TYPE: IFieldTypeModule<'MEMBER'> = {
  label: 'Member',
  canBeMultiValue: true,
  // Its value is a user id
  canLabelRecords: false,
  calendar: null,
  board: false,
  reference: 'user',
  upload: null,
  computed: null,
  aggregates: DISTINCT_AGGREGATES,
  filter: { shape: 'scalar', empty: '' },
  value: {
    base: memberReference,
    listBase: memberReference,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: null,
}
