/**
 * Display formatters. Locale and time zone are pinned, or server and browser render differently
 * and hydration mismatches.
 */

import { findCurrency, readNumberFormat } from '#shared/field-types/number'
import type { IField, TCurrencyCode, TDatePrecision } from '#shared/types/field'

const NUMBER_FORMAT = new Intl.NumberFormat('en-GB')

const CURRENCY_FORMATS = new Map<TCurrencyCode, Intl.NumberFormat>()

const CURRENCY_NAMES = new Intl.DisplayNames('en-GB', { type: 'currency' })

const MONTH_FORMAT = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' })

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const DATE_PROSE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const TIMESTAMP_DAY_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const TIMESTAMP_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'UTC',
})

export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value)
}

/** A NUMBER field's value as its format shows it: `US$1,250.50`, `15%`, `1,250.5`. */
export function formatNumberValue(value: number, field: IField): string {
  const currency = findCurrency(field)

  if (currency !== undefined) {
    let format = CURRENCY_FORMATS.get(currency)
    if (format === undefined) {
      format = new Intl.NumberFormat('en-GB', { style: 'currency', currency })
      CURRENCY_FORMATS.set(currency, format)
    }
    return format.format(value)
  }

  return readNumberFormat(field) === 'percent' ? `${formatNumber(value)}%` : formatNumber(value)
}

const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB'] as const

/** `340 KB`, `1.2 MB`: binary multiples, one decimal only below ten. */
export function formatFileSize(bytes: number): string {
  let size = bytes
  let unit = 0
  while (size >= 1024 && unit < FILE_SIZE_UNITS.length - 1) {
    size /= 1024
    unit += 1
  }

  const rounded = unit === 0 || size >= 10 ? Math.round(size) : Math.round(size * 10) / 10
  return `${formatNumber(rounded)} ${FILE_SIZE_UNITS[unit]}`
}

export function formatCurrencyName(code: TCurrencyCode): string {
  return CURRENCY_NAMES.of(code) ?? code
}

export function formatCount(count: number, noun: string): string {
  return `${formatNumber(count)} ${count === 1 ? noun : `${noun}s`}`
}

function parseDateOnly(value: string): Date | null {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

/** A day coarsened to the precision its field shows; `null` for a day shown whole. */
function formatDatePeriod(date: Date, precision: TDatePrecision): string | null {
  if (precision === 'year') return String(date.getFullYear())
  if (precision === 'month') return MONTH_FORMAT.format(date)
  return null
}

export function formatDate(value: string, precision: TDatePrecision = 'day'): string {
  const date = parseDateOnly(value)
  if (!date) return value

  return formatDatePeriod(date, precision) ?? DATE_FORMAT.format(date)
}

export function formatDateProse(value: string, precision: TDatePrecision = 'day'): string {
  const date = parseDateOnly(value)
  if (!date) return value

  return formatDatePeriod(date, precision) ?? DATE_PROSE_FORMAT.format(date)
}

const WALL_CLOCK_PATTERN = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/

/** A zone-less date and time, its day as `formatDay` writes it and its minutes as stored. */
function formatWallClock(value: string, formatDay: (day: string) => string): string {
  const parts = WALL_CLOCK_PATTERN.exec(value)
  if (!parts) return value

  const [, day = '', time = ''] = parts
  return `${formatDay(day)}, ${time}`
}

export function formatDateTime(value: string): string {
  return formatWallClock(value, (day) => formatDate(day))
}

export function formatDateTimeProse(value: string): string {
  return formatWallClock(value, (day) => formatDateProse(day))
}

export function formatTimestamp(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : TIMESTAMP_FORMAT.format(date)
}

/** The day of a moment, where the time would be noise: when someone joined, when it expires. */
export function formatTimestampDay(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : TIMESTAMP_DAY_FORMAT.format(date)
}

export function formatMatchingRecords(total: number, isCapped = false): string {
  if (isCapped) return `${total}+ matching records`

  return `${total} matching ${total === 1 ? 'record' : 'records'}`
}
