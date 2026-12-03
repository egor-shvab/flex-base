import { describe, expect, it } from 'vitest'
import {
  buildMonthGrid,
  formatDayTitle,
  formatMonthTitle,
  parseCalendarDate,
  toLocalDay,
  toOffsetMonth,
  toOffsetMonthDay,
} from '~/utils/calendar'

const datesOf = (grid: ReturnType<typeof buildMonthGrid>) =>
  grid.weeks.map((week) => week.map((day) => day.date))

describe('buildMonthGrid', () => {
  it('runs whole weeks from Monday, the neighbours’ days marked outside the month', () => {
    const grid = buildMonthGrid('2026-09-17')

    expect(grid.month).toEqual({ from: '2026-09-01', to: '2026-09-30' })
    expect(grid.window).toEqual({ from: '2026-08-31', to: '2026-10-04' })
    expect(grid.weeks).toHaveLength(5)
    expect(grid.weeks[0]![0]).toMatchObject({ date: '2026-08-31', isInMonth: false })
    expect(grid.weeks[0]![1]).toMatchObject({ date: '2026-09-01', dayOfMonth: 1, isInMonth: true })
    expect(grid.weeks[0]!.map((day) => day.isWeekend)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      true,
    ])
  })

  it('takes six weeks for a month that starts late in the week', () => {
    const grid = buildMonthGrid('2026-08-01')

    expect(grid.weeks).toHaveLength(6)
    expect(grid.window).toEqual({ from: '2026-07-27', to: '2026-09-06' })
  })

  it('starts on the 1st itself when the month opens on a Monday', () => {
    const grid = buildMonthGrid('2027-02-10')

    expect(datesOf(grid)[0]![0]).toBe('2027-02-01')
    expect(grid.window).toEqual({ from: '2027-02-01', to: '2027-02-28' })
    expect(grid.weeks).toHaveLength(4)
  })

  it('holds a leap February’s 29th', () => {
    const grid = buildMonthGrid('2028-02-01')

    expect(grid.month.to).toBe('2028-02-29')
    expect(datesOf(grid).flat()).toContain('2028-02-29')
  })

  it('names each day in full', () => {
    expect(buildMonthGrid('2026-09-06').weeks[0]![6]!.label).toBe('Sunday, 6 September')
  })
})

describe('toOffsetMonth', () => {
  it('lands on the first day, across a year either way', () => {
    expect(toOffsetMonth('2026-12-31', 1)).toBe('2027-01-01')
    expect(toOffsetMonth('2027-01-15', -1)).toBe('2026-12-01')
    expect(toOffsetMonth('2026-03-31', -1)).toBe('2026-02-01')
  })
})

describe('parseCalendarDate', () => {
  it('takes a real day only', () => {
    expect(parseCalendarDate('2026-09-06')).toBe('2026-09-06')
    expect(parseCalendarDate('2026-02-31')).toBeNull()
    expect(parseCalendarDate('2026-9-6')).toBeNull()
    expect(parseCalendarDate(['2026-09-06'])).toBeNull()
    expect(parseCalendarDate(undefined)).toBeNull()
  })
})

describe('the titles', () => {
  it('reads «September 2026» and «Sunday, 6 September»', () => {
    expect(formatMonthTitle('2026-09-17')).toBe('September 2026')
    expect(formatDayTitle('2026-09-06')).toBe('Sunday, 6 September')
  })
})

describe('toLocalDay', () => {
  it('takes the calendar day of the local clock', () => {
    expect(toLocalDay(new Date(2026, 8, 6, 23, 59))).toBe('2026-09-06')
    expect(toLocalDay(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01')
  })
})

describe('toOffsetMonthDay', () => {
  it('keeps the day of the month, or the month’s last where it is shorter', () => {
    expect(toOffsetMonthDay('2026-09-17', 1)).toBe('2026-10-17')
    expect(toOffsetMonthDay('2026-01-31', 1)).toBe('2026-02-28')
    expect(toOffsetMonthDay('2026-12-15', 1)).toBe('2027-01-15')
    expect(toOffsetMonthDay('2026-03-31', -1)).toBe('2026-02-28')
  })
})
