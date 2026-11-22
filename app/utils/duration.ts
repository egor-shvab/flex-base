import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '#shared/field-types/duration'
import { formatNumber } from '~/utils/format'

type TDurationUnit = 'h' | 'm' | 's'

const UNIT_ORDER: TDurationUnit[] = ['h', 'm', 's']

const UNIT_SECONDS: Record<TDurationUnit, number> = {
  h: SECONDS_PER_HOUR,
  m: SECONDS_PER_MINUTE,
  s: 1,
}

const UNIT_BY_NAME: Record<string, TDurationUnit> = {
  h: 'h',
  hr: 'h',
  hrs: 'h',
  hour: 'h',
  hours: 'h',
  m: 'm',
  min: 'm',
  mins: 'm',
  minute: 'm',
  minutes: 'm',
  s: 's',
  sec: 's',
  secs: 's',
  second: 's',
  seconds: 's',
}

const CLOCK_PATTERN = /^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/

const PART_PATTERN = /^((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*([a-z]*)\s*/

/**
 * `2h 30m`, `1.5h`, `2:30`, `2:30:15`, `90m`, `45s` — and a bare number in the unit after the one
 * before it, so `90` is minutes and `2h 30` is two and a half hours. `undefined` for anything else.
 */
export function parseDuration(text: string): number | undefined {
  const input = text.trim().toLowerCase()
  if (input === '') return undefined

  const clock = CLOCK_PATTERN.exec(input)
  if (clock) {
    const [, hours, minutes, seconds = '0'] = clock
    return Number(hours) * SECONDS_PER_HOUR + Number(minutes) * SECONDS_PER_MINUTE + Number(seconds)
  }

  let rest = input
  let total = 0
  let previousRank = -1

  while (rest !== '') {
    const part = PART_PATTERN.exec(rest)
    if (!part) return undefined

    const [matched, amount = '', name = ''] = part
    rest = rest.slice(matched.length)

    // A bare number is the next unit down, and only the last part may leave its unit out
    const unit =
      name === '' ? UNIT_ORDER[previousRank === -1 ? 1 : previousRank + 1] : UNIT_BY_NAME[name]
    if (unit === undefined || (name === '' && rest !== '')) return undefined

    const rank = UNIT_ORDER.indexOf(unit)
    if (rank <= previousRank) return undefined

    previousRank = rank
    total += Number(amount.replaceAll(',', '')) * UNIT_SECONDS[unit]
  }

  return Math.round(total)
}

/** `2h 30m`: hours and minutes, seconds only where there are some, `0m` for nothing. */
export function formatDuration(seconds: number): string {
  const whole = Math.round(seconds)
  const hours = Math.floor(whole / SECONDS_PER_HOUR)
  const minutes = Math.floor((whole % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE)
  const rest = whole % SECONDS_PER_MINUTE

  const parts = [
    hours > 0 ? `${formatNumber(hours)}h` : '',
    minutes > 0 ? `${minutes}m` : '',
    rest > 0 ? `${rest}s` : '',
  ].filter((part) => part !== '')

  return parts.length === 0 ? '0m' : parts.join(' ')
}
