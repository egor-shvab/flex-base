import { describe, expect, it } from 'vitest'
import { FIELD_TYPES, VALUE_SCHEMA_BY_TYPE } from '#shared/field-types/registry'
import {
  canColourRecords,
  canDateRecords,
  canGroupRecords,
  toBoardColumnValues,
  toCalendarDayRange,
  toCalendarDayValue,
} from '#shared/field-types/table-view'
import {
  ALL_TYPE_FIELDS,
  asMultiple,
  authorField,
  createdAtColumn,
  dateField,
  dateTimeField,
  selectField,
  timeField,
  updatedAtColumn,
} from '~~/test/fixtures'

describe('canDateRecords', () => {
  it('takes a date of day precision, the default', () => {
    expect(canDateRecords(dateField())).toBe(true)
    expect(canDateRecords(dateField('signed_on', { options: { datePrecision: 'day' } }))).toBe(true)
  })

  it('refuses a date that names a month or a year, not a day', () => {
    expect(canDateRecords(dateField('signed_on', { options: { datePrecision: 'month' } }))).toBe(
      false,
    )
    expect(canDateRecords(dateField('signed_on', { options: { datePrecision: 'year' } }))).toBe(
      false,
    )
  })

  it('takes a date and time, and the timestamps of the record', () => {
    expect(canDateRecords(dateTimeField())).toBe(true)
    expect(canDateRecords(createdAtColumn)).toBe(true)
    expect(canDateRecords(updatedAtColumn)).toBe(true)
  })

  it('refuses a time of day, a computed author and a select', () => {
    expect(canDateRecords(timeField())).toBe(false)
    expect(canDateRecords(authorField())).toBe(false)
    expect(canDateRecords(selectField())).toBe(false)
  })

  it('takes exactly a date or a date and time among all types', () => {
    const dated = FIELD_TYPES.filter((type) => canDateRecords(ALL_TYPE_FIELDS[type]))
    expect(dated).toEqual(['DATE', 'DATETIME'])
  })
})

describe('canGroupRecords', () => {
  it('takes a single-value select only', () => {
    const grouped = FIELD_TYPES.filter((type) => canGroupRecords(ALL_TYPE_FIELDS[type]))
    expect(grouped).toEqual(['SELECT'])
  })

  it('refuses a multi-value select, which would put a record in several columns', () => {
    expect(canGroupRecords(asMultiple(selectField()))).toBe(false)
  })

  it('refuses an author', () => {
    expect(canGroupRecords(authorField())).toBe(false)
  })
})

describe('canColourRecords', () => {
  it('takes the fields a board groups by, and nothing else', () => {
    for (const type of FIELD_TYPES) {
      for (const field of [ALL_TYPE_FIELDS[type], asMultiple(ALL_TYPE_FIELDS[type])]) {
        expect({ type, canColour: canColourRecords(field) }).toEqual({
          type,
          canColour: canGroupRecords(field),
        })
      }
    }
  })

  it('refuses a multi-value select', () => {
    expect(canColourRecords(asMultiple(selectField()))).toBe(false)
  })
})

describe('toBoardColumnValues', () => {
  it('puts «No {field}» first, then the choices in their order', () => {
    expect(toBoardColumnValues(selectField(['Lead', 'Won', 'Lost']))).toEqual([
      null,
      'Lead',
      'Won',
      'Lost',
    ])
  })
})

describe('toCalendarDayRange', () => {
  it('is the day itself for a date, and midnight to its last minute for a date and time', () => {
    expect(toCalendarDayRange(dateField(), '2026-09-06')).toEqual({
      from: '2026-09-06',
      to: '2026-09-06',
    })
    expect(toCalendarDayRange(dateTimeField(), '2026-09-06')).toEqual({
      from: '2026-09-06T00:00',
      to: '2026-09-06T23:59',
    })
    expect(toCalendarDayRange(createdAtColumn, '2026-09-06')).toEqual({
      from: '2026-09-06',
      to: '2026-09-06',
    })
  })

  it('refuses a type that names no day', () => {
    expect(() => toCalendarDayRange(selectField(), '2026-09-06')).toThrow()
  })
})

describe('toCalendarDayValue', () => {
  it('is a value of the field that falls on the day', () => {
    for (const field of [dateField(), dateTimeField()]) {
      const value = toCalendarDayValue(field, '2026-09-06')
      expect(value.startsWith('2026-09-06')).toBe(true)
      expect(VALUE_SCHEMA_BY_TYPE[field.type].base(field).safeParse(value).success).toBe(true)
    }
  })
})
