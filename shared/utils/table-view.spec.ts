import { describe, expect, it } from 'vitest'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import { buildCalendarDayFilters, toCalendarColumns } from '#shared/utils/table-view'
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

describe('buildCalendarDayFilters', () => {
  const signedOn = dateField('signed_on')
  const meetingAt = dateTimeField('meeting_at')

  it('adds the day as a range on the date field, beside the other filters', () => {
    expect(buildCalendarDayFilters({ company: 'acme' }, signedOn, '2026-09-06')).toEqual({
      company: 'acme',
      signed_on: { from: '2026-09-06', to: '2026-09-06' },
    })
  })

  it('takes a date and time’s day from midnight to its last minute', () => {
    expect(buildCalendarDayFilters({}, meetingAt, '2026-09-06')).toEqual({
      meeting_at: { from: '2026-09-06T00:00', to: '2026-09-06T23:59' },
    })
  })

  it('keeps only the part of the day a filter on the same field allows', () => {
    const filters = { meeting_at: { from: '2026-09-06T12:00', to: null } }

    expect(buildCalendarDayFilters(filters, meetingAt, '2026-09-06')).toEqual({
      meeting_at: { from: '2026-09-06T12:00', to: '2026-09-06T23:59' },
    })
  })

  it('is null for a day the filter on the field leaves out', () => {
    const filters = { signed_on: { from: '2026-10-01', to: null } }

    expect(buildCalendarDayFilters(filters, signedOn, '2026-09-06')).toBeNull()
  })
})
