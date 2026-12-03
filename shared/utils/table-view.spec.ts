import { describe, expect, it } from 'vitest'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import { toCalendarColumns } from '#shared/utils/table-view'
import { asMultiple, dateField, dateTimeField, selectField, textField } from '~~/test/fixtures'

describe('toCalendarColumns', () => {
  it('offers Created and Updated even without a date field', () => {
    expect(toCalendarColumns([textField()]).map((column) => column.key)).toEqual([
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
  })

  it('puts the fields that date a record first, in their order', () => {
    const columns = toCalendarColumns([
      dateTimeField('meeting_at'),
      selectField(),
      dateField('signed_on'),
      dateField('renewal_month', { options: { datePrecision: 'month' } }),
      asMultiple(selectField(['A'], { key: 'tags' })),
    ])

    expect(columns.map((column) => column.key)).toEqual([
      'meeting_at',
      'signed_on',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
  })
})
