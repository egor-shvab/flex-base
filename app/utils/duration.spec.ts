import { describe, expect, it } from 'vitest'
import { formatDuration, parseDuration } from '~/utils/duration'

describe('parseDuration', () => {
  it.each([
    ['2h 30m', 9000],
    ['2h30m', 9000],
    ['1.5h', 5400],
    ['90m', 5400],
    ['45s', 45],
    ['1h 2m 3s', 3723],
    ['2 hours 5 mins', 7500],
    ['2H 30M', 9000],
    ['2:30', 9000],
    ['2:3', 7380],
    ['0:00:45', 45],
    ['90', 5400],
    ['2h 30', 9000],
    ['1m 30', 90],
    ['0', 0],
  ])('reads %s as %i seconds', (text, seconds) => {
    expect(parseDuration(text)).toBe(seconds)
  })

  it.each(['', '   ', 'soon', '2x', '30m 2h', '2h 2h', '1s 5', '2:60', '2:30:', '30 2h', '-1h'])(
    'reads %j as nothing',
    (text) => {
      expect(parseDuration(text)).toBeUndefined()
    },
  )

  it('rounds to a whole second', () => {
    expect(parseDuration('0.01m')).toBe(1)
  })
})

describe('formatDuration', () => {
  it.each([
    [9000, '2h 30m'],
    [3600, '1h'],
    [45, '45s'],
    [3723, '1h 2m 3s'],
    [3605, '1h 5s'],
    [0, '0m'],
    [36_000_000, '10,000h'],
  ])('writes %i seconds as %s', (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text)
  })

  it('round-trips through parseDuration', () => {
    for (const seconds of [0, 45, 5400, 3723, 36_000_000]) {
      expect(parseDuration(formatDuration(seconds))).toBe(seconds)
    }
  })
})
