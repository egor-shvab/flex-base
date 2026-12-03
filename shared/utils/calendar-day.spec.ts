import { describe, expect, it } from 'vitest'
import {
  toDaySpan,
  toMonthWindow,
  toOffsetDay,
  toRangeIntersection,
  toWindowMonth,
} from '#shared/utils/calendar-day'

describe('toOffsetDay', () => {
  it('crosses months and years either way', () => {
    expect(toOffsetDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(toOffsetDay('2026-03-01', -1)).toBe('2026-02-28')
    expect(toOffsetDay('2028-02-28', 1)).toBe('2028-02-29')
  })
})

describe('toDaySpan', () => {
  it('counts both ends', () => {
    expect(toDaySpan({ from: '2026-09-01', to: '2026-09-01' })).toBe(1)
    expect(toDaySpan({ from: '2026-08-31', to: '2026-10-11' })).toBe(42)
  })
})

describe('toMonthWindow', () => {
  it('runs from the first to the last day, a leap February included', () => {
    expect(toMonthWindow('2026-09-17')).toEqual({ from: '2026-09-01', to: '2026-09-30' })
    expect(toMonthWindow('2028-02-03')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
    expect(toMonthWindow('2026-12-31')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
  })
})

describe('toWindowMonth', () => {
  it('is the month of a grid that reaches into both neighbours', () => {
    expect(toWindowMonth({ from: '2026-08-31', to: '2026-10-11' })).toEqual({
      from: '2026-09-01',
      to: '2026-09-30',
    })
  })

  it('is a February that fills four weeks exactly', () => {
    expect(toWindowMonth({ from: '2027-02-01', to: '2027-02-28' })).toEqual({
      from: '2027-02-01',
      to: '2027-02-28',
    })
  })

  it('reaches only as far as a window that stops inside its month', () => {
    expect(toWindowMonth({ from: '2026-09-10', to: '2026-09-20' })).toEqual({
      from: '2026-09-10',
      to: '2026-09-20',
    })
  })
})

describe('toRangeIntersection', () => {
  const day = { from: '2026-09-06', to: '2026-09-06' }

  it('keeps the day inside a wider range or an open one', () => {
    expect(toRangeIntersection(day, { from: '2026-09-01', to: null })).toEqual(day)
    expect(toRangeIntersection({ from: null, to: null }, day)).toEqual(day)
  })

  it('narrows to the part both allow', () => {
    expect(
      toRangeIntersection(
        { from: '2026-09-06T00:00', to: '2026-09-06T23:59' },
        { from: '2026-09-06T09:30', to: null },
      ),
    ).toEqual({ from: '2026-09-06T09:30', to: '2026-09-06T23:59' })
  })

  it('is null where the two do not meet', () => {
    expect(toRangeIntersection(day, { from: '2026-09-07', to: null })).toBeNull()
    expect(toRangeIntersection(day, { from: null, to: '2026-09-05' })).toBeNull()
  })
})
