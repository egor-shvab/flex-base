import { z } from 'zod'
import type { IFieldTypeModule } from '#shared/field-types/types'

function memberReference(): z.ZodType<string> {
  return z.string().min(1, 'Choose a member')
}

/** A workspace member's user id; whether it names a member is the server's to check. */
export const MEMBER_FIELD_TYPE: IFieldTypeModule<'MEMBER'> = {
  label: 'Member',
  canBeMultiValue: true,
  // Its value is a user id
  canLabelRecords: false,
  reference: 'user',
  upload: null,
  computed: null,
  filter: { shape: 'scalar', empty: '' },
  value: {
    base: memberReference,
    listBase: memberReference,
    blank: () => null,
    fromQuery: (raw) => raw,
  },
  options: null,
}
