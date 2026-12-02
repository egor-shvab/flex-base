import { describe, expect, it } from 'vitest'
import { AGGREGATES_BY_TYPE, FIELD_TYPES } from '#shared/field-types/registry'
import { summariseAggregate } from '~/field-types/aggregates'
import { AGGREGATE_FORMATS } from '~/field-types/registry'
import {
  dateField,
  dateTimeField,
  durationField,
  numberField,
  ratingField,
  textField,
  timeField,
} from '~~/test/fixtures'

describe('the app field-type registry', () => {
  it('formats an amount for exactly the types offered a sum, an average or a range', () => {
    for (const type of FIELD_TYPES) {
      const isAmountOffered = AGGREGATES_BY_TYPE[type].some((aggregate) =>
        ['SUM', 'AVERAGE', 'RANGE'].includes(aggregate),
      )
      expect({ type, hasFormat: AGGREGATE_FORMATS[type] !== null }).toEqual({
        type,
        hasFormat: isAmountOffered,
      })
    }
  })
})

describe('summariseAggregate', () => {
  const euros = numberField('budget', { options: { numberFormat: 'currency', currency: 'EUR' } })

  it('writes a sum as the field writes a value', () => {
    expect(summariseAggregate({ aggregate: 'SUM', value: 2204000 }, euros)).toBe('€2,204,000.00')
    expect(summariseAggregate({ aggregate: 'SUM', value: 5400 }, durationField())).toBe('1h 30m')
  })

  it('writes no values to add up as a dash, never a zero', () => {
    expect(summariseAggregate({ aggregate: 'SUM', value: null }, euros)).toBe('—')
    expect(summariseAggregate({ aggregate: 'AVERAGE', value: null, count: 0 }, euros)).toBe('—')
  })

  it('says how many values an average read, since blanks are left out', () => {
    expect(
      summariseAggregate({ aggregate: 'AVERAGE', value: 3.6666667, count: 186 }, ratingField()),
    ).toBe('3.667 of 186')
  })

  it('writes a range as both ends, or one where they meet', () => {
    expect(
      summariseAggregate({ aggregate: 'RANGE', min: '2024-01-02', max: '2025-03-04' }, dateField()),
    ).toBe('02 Jan 2024 – 04 Mar 2025')
    expect(
      summariseAggregate({ aggregate: 'RANGE', min: '09:30', max: '09:30' }, timeField()),
    ).toBe('09:30')
    expect(
      summariseAggregate(
        { aggregate: 'RANGE', min: '2026-01-05T09:14', max: '2026-02-11T16:30' },
        dateTimeField(),
      ),
    ).toBe('05 Jan 2026, 09:14 – 11 Feb 2026, 16:30')
  })

  it('writes a count as a number', () => {
    expect(summariseAggregate({ aggregate: 'UNIQUE', count: 1234 }, textField())).toBe('1,234')
  })
})
