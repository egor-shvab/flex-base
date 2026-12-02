import { describe, expect, it } from 'vitest'
import { buildAggregateQuery } from '#server/db/record-aggregates'
import {
  asMultiple,
  authorField,
  dateField,
  numberField,
  selectField,
  textField,
} from '~~/test/fixtures'

function sqlText(query: ReturnType<typeof buildAggregateQuery>): string {
  return query.select.text.replace(/\s+/g, ' ').trim()
}

describe('buildAggregateQuery', () => {
  it('counts every matching row, exactly, even with no field aggregated', () => {
    const query = buildAggregateQuery([textField()])

    expect(sqlText(query)).toBe('SELECT COUNT(*)::int AS "recordCount"')
    expect(query.read({ recordCount: 1234 })).toEqual({ recordCount: 1234, results: {} })
  })

  it('aliases by position and binds every key, so no user text reaches the SQL', () => {
    const query = buildAggregateQuery([
      numberField('amount', { aggregate: 'SUM' }),
      textField('company', { aggregate: 'UNIQUE' }),
    ])

    expect(sqlText(query)).toContain('AS "a0"')
    expect(sqlText(query)).toContain('AS "a1"')
    expect(sqlText(query)).not.toContain('amount')
    expect(query.select.values).toContain('amount')
  })

  it('reads each result back by field key', () => {
    const query = buildAggregateQuery([
      numberField('amount', { aggregate: 'AVERAGE' }),
      dateField('signed_on', { aggregate: 'RANGE' }),
      textField('company', { aggregate: 'EMPTY' }),
    ])

    expect(
      query.read({
        recordCount: 10,
        a0: 12.5,
        a0_count: 4,
        a1_min: '2024-01-02',
        a1_max: '2025-03-04',
        a2: 6,
      }),
    ).toEqual({
      recordCount: 10,
      results: {
        amount: { aggregate: 'AVERAGE', value: 12.5, count: 4 },
        signed_on: { aggregate: 'RANGE', min: '2024-01-02', max: '2025-03-04' },
        company: { aggregate: 'EMPTY', count: 6 },
      },
    })
  })

  it('reads no matching rows as no value and zero counts, never a sum of zero', () => {
    const query = buildAggregateQuery([
      numberField('amount', { aggregate: 'SUM' }),
      textField('company', { aggregate: 'FILLED' }),
    ])

    expect(query.read({ recordCount: 0, a0: null, a1: 0 })).toEqual({
      recordCount: 0,
      results: {
        amount: { aggregate: 'SUM', value: null },
        company: { aggregate: 'FILLED', count: 0 },
      },
    })
    expect(query.read(undefined).recordCount).toBe(0)
  })

  it('judges a list filled by its length, a single value by its text', () => {
    const list = sqlText(
      buildAggregateQuery([
        asMultiple(selectField(undefined, { key: 'tags', aggregate: 'FILLED' })),
      ]),
    )
    const single = sqlText(
      buildAggregateQuery([selectField(undefined, { key: 'stage', aggregate: 'FILLED' })]),
    )

    expect(list).toContain('jsonb_array_length')
    expect(single).not.toContain('jsonb_array_length')
    expect(single).toContain("<> ''")
  })

  it('reads a computed type from its record column', () => {
    const text = sqlText(buildAggregateQuery([authorField('owner', { aggregate: 'UNIQUE' })]))

    expect(text).toContain('COUNT(DISTINCT NULLIF(("createdById")::text')
  })
})
