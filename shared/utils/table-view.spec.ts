import { describe, expect, it } from 'vitest'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import {
  buildCalendarDayFilters,
  findCalendarColumn,
  findColourField,
  findGroupField,
  findLabelField,
  toCalendarColumns,
  toCardColumns,
} from '#shared/utils/table-view'
import { asMultiple, dateField, dateTimeField, selectField, textField } from '~~/test/fixtures'

describe('findGroupField and findColourField', () => {
  const stage = selectField()
  const tags = asMultiple(selectField(['A'], { key: 'tags' }))
  const fields = [textField(), stage, tags]

  it.each([findGroupField, findColourField])('finds a single select by its key', (find) => {
    expect(find(fields, 'stage')).toBe(stage)
  })

  it.each([
    ['a field of another type', 'company'],
    ['a multi-value select', 'tags'],
    ['a key no field holds', 'gone'],
    ['no key', null],
  ])('misses %s', (_, key) => {
    expect(findGroupField(fields, key)).toBeUndefined()
    expect(findColourField(fields, key)).toBeUndefined()
  })
})

describe('findLabelField', () => {
  const company = textField()
  const tags = asMultiple(selectField(['A'], { key: 'tags' }))
  const fields = [company, tags]

  it('finds a field that can name records', () => {
    expect(findLabelField(fields, 'company')).toBe(company)
  })

  it('is none for a multi-value field, a missing key and no key', () => {
    expect(findLabelField(fields, 'tags')).toBeUndefined()
    expect(findLabelField(fields, 'gone')).toBeUndefined()
    expect(findLabelField(fields, null)).toBeUndefined()
  })
})

describe('findCalendarColumn', () => {
  const signedOn = dateField('signed_on')
  const fields = [
    textField(),
    signedOn,
    dateField('renewal_month', { options: { datePrecision: 'month' } }),
  ]

  it('finds a day-precision date and the record columns', () => {
    expect(findCalendarColumn(fields, 'signed_on')).toBe(signedOn)
    expect(findCalendarColumn(fields, CREATED_AT_KEY)?.key).toBe(CREATED_AT_KEY)
  })

  it.each([
    ['a field of another type', 'company'],
    ['a coarser date', 'renewal_month'],
    ['a key no field holds', 'gone'],
    ['no key', null],
  ])('misses %s', (_, key) => {
    expect(findCalendarColumn(fields, key)).toBeUndefined()
  })
})

describe('toCardColumns', () => {
  it('offers every field, then Created and Updated, never the record number', () => {
    const tags = asMultiple(selectField(['A'], { key: 'tags' }))

    expect(toCardColumns([textField(), tags]).map((column) => column.key)).toEqual([
      'company',
      'tags',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
  })
})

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
