import { describe, expect, it } from 'vitest'
import { PRESENCE_AGGREGATES } from '#shared/constants/aggregate'
import { aggregatesFor, canAggregate } from '#shared/field-types/aggregate'
import { AGGREGATES_BY_TYPE, FIELD_TYPES, MULTI_VALUE_BY_TYPE } from '#shared/field-types/registry'
import {
  asMultiple,
  booleanField,
  dateField,
  numberField,
  ratingField,
  selectField,
  textField,
} from '~~/test/fixtures'

describe('aggregatesFor', () => {
  it('offers arithmetic only where the values add up', () => {
    expect(aggregatesFor(numberField())).toContain('SUM')
    expect(aggregatesFor(ratingField())).not.toContain('SUM')
    expect(aggregatesFor(ratingField())).toContain('AVERAGE')
    expect(aggregatesFor(dateField())).toEqual(['RANGE', 'FILLED', 'EMPTY'])
    expect(aggregatesFor(textField())).toEqual(['FILLED', 'EMPTY', 'UNIQUE'])
  })

  it('offers a checkbox nothing: its blank is a value', () => {
    expect(aggregatesFor(booleanField())).toEqual([])
  })

  it('leaves a list only whether it is there', () => {
    expect(aggregatesFor(asMultiple(selectField()))).toEqual(PRESENCE_AGGREGATES)
    expect(canAggregate(selectField(), 'UNIQUE')).toBe(true)
    expect(canAggregate(asMultiple(selectField()), 'UNIQUE')).toBe(false)
  })

  it('offers presence on every type that can be a list, so widening keeps a choice', () => {
    for (const type of FIELD_TYPES.filter((candidate) => MULTI_VALUE_BY_TYPE[candidate])) {
      expect({ type, aggregates: AGGREGATES_BY_TYPE[type] }).toEqual({
        type,
        aggregates: expect.arrayContaining([...PRESENCE_AGGREGATES]),
      })
    }
  })
})
