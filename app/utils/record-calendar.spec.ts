import { describe, expect, it } from 'vitest'
import type { TCalendarCounts } from '~/stores/record-calendar'
import {
  formatCappedNumber,
  summariseCalendarMonth,
  summariseOutsideMonth,
  toRecordColor,
} from '~/utils/record-calendar'
import { record, selectField } from '~~/test/fixtures'

const COUNTS: TCalendarCounts = {
  monthCount: 25,
  outsideCount: 171,
  outsideCapped: false,
  undatedCount: 11,
  undatedCapped: false,
}

describe('toRecordColor', () => {
  const stage = selectField([{ value: 'Won', color: 'green' }])

  it('is the hue of the record’s choice', () => {
    expect(toRecordColor(record({ data: { stage: 'Won' } }), stage)).toBe('green')
  })

  it('is null — the neutral chip — without a field or a choice', () => {
    expect(toRecordColor(record({ data: { stage: 'Won' } }), undefined)).toBeNull()
    expect(toRecordColor(record({ data: { stage: '' } }), stage)).toBeNull()
    expect(toRecordColor(record(), stage)).toBeNull()
  })
})

describe('summariseCalendarMonth', () => {
  it('counts the month among every record the view matches', () => {
    expect(summariseCalendarMonth(COUNTS)).toBe('25 of 207 records dated here')
  })

  it('says a total is a floor once either count stopped at its cap', () => {
    expect(summariseCalendarMonth({ ...COUNTS, outsideCount: 1001, outsideCapped: true })).toBe(
      '25 of 1,037+ records dated here',
    )
  })
})

describe('summariseOutsideMonth', () => {
  it('names the records dated outside the month, capped or not', () => {
    expect(summariseOutsideMonth({ ...COUNTS, outsideCount: 1 })).toBe('1 record')
    expect(summariseOutsideMonth({ ...COUNTS, outsideCount: 1001, outsideCapped: true })).toBe(
      '1,001+ records',
    )
  })
})

describe('formatCappedNumber', () => {
  it('marks a capped count with a plus', () => {
    expect(formatCappedNumber(12, false)).toBe('12')
    expect(formatCappedNumber(1001, true)).toBe('1,001+')
  })
})
