import type { IMonthGridDay } from '~/types/month-grid'
import { toDaySpan, toMonthWindow, toOffsetDay, type IDayWindow } from '#shared/utils/calendar-day'

/**
 * A month calendar's arithmetic. Days are `YYYY-MM-DD` UTC days, as the server reads them, and
 * every format pins `en-GB` and UTC, so server and browser render alike.
 */

export interface IMonthGrid {
  /** The first and last day of the month shown. */
  month: IDayWindow
  /** Every day the grid shows, from the Monday of its first week to the Sunday of its last. */
  window: IDayWindow
  /** Monday first, four to six of them. */
  weeks: IMonthGridDay[][]
}

/** Where the calendar is opened: camelCase, so no field key (`^[a-z0-9_]+$`) can claim it. */
export const CALENDAR_DATE_PARAM = 'calendarDate'

const DAYS_PER_WEEK = 7

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const MONTH_TITLE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const DAY_TITLE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

function toUtcDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`)
}

/** 0 for Monday through 6 for Sunday. */
function toWeekdayIndex(day: string): number {
  return (toUtcDate(day).getUTCDay() + 6) % DAYS_PER_WEEK
}

/** A `calendarDate` param as a real day, or `null` for anything else — `2026-02-31` included. */
export function parseCalendarDate(raw: unknown): string | null {
  if (typeof raw !== 'string' || !DAY_PATTERN.test(raw)) return null
  return toOffsetDay(raw, 0) === raw ? raw : null
}

/** The day it is where the browser is: only the browser can know, so never asked on the server. */
export function toLocalDay(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** The first day of the month `offset` months from the one `day` falls in. */
export function toOffsetMonth(day: string, offset: number): string {
  const date = toUtcDate(day)
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1))
    .toISOString()
    .slice(0, 10)
}

/** The same day of the month `offset` months on, or that month's last day where it is shorter. */
export function toOffsetMonthDay(day: string, offset: number): string {
  const first = toOffsetMonth(day, offset)
  const dayOfMonth = Math.min(
    toUtcDate(day).getUTCDate(),
    toUtcDate(toMonthWindow(first).to).getUTCDate(),
  )
  return toOffsetDay(first, dayOfMonth - 1)
}

/** «September 2026». */
export function formatMonthTitle(day: string): string {
  return MONTH_TITLE_FORMAT.format(toUtcDate(day))
}

/** «Sunday, 6 September»: built from parts, since `en-GB` itself drops the comma. */
export function formatDayTitle(day: string): string {
  const parts = DAY_TITLE_FORMAT.formatToParts(toUtcDate(day))
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? ''
  return `${part('weekday')}, ${part('day')} ${part('month')}`
}

/** The month `day` falls in, laid out in whole weeks from Monday. */
export function buildMonthGrid(day: string): IMonthGrid {
  const month = toMonthWindow(day)
  const from = toOffsetDay(month.from, -toWeekdayIndex(month.from))
  const to = toOffsetDay(month.to, DAYS_PER_WEEK - 1 - toWeekdayIndex(month.to))
  const window = { from, to }

  const weeks: IMonthGridDay[][] = []
  for (let index = 0; index < toDaySpan(window); index += 1) {
    const date = toOffsetDay(from, index)
    if (index % DAYS_PER_WEEK === 0) weeks.push([])
    weeks.at(-1)!.push({
      date,
      dayOfMonth: toUtcDate(date).getUTCDate(),
      isInMonth: date >= month.from && date <= month.to,
      isWeekend: index % DAYS_PER_WEEK >= 5,
      label: formatDayTitle(date),
    })
  }

  return { month, window, weeks }
}
