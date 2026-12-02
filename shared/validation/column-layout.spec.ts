import { describe, expect, it } from 'vitest'
import {
  COLUMN_LAYOUT_MAX_ENTRIES,
  COLUMN_WIDTH_MAX,
  COLUMN_WIDTH_MIN,
  PINNED_COLUMN_KEY,
} from '#shared/constants/column-layout'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { IColumnLayoutEntry } from '#shared/types/column-layout'
import { columnLayoutInputSchema } from '#shared/validation/column-layout'

function entry(overrides: Partial<IColumnLayoutEntry> = {}): IColumnLayoutEntry {
  return { key: 'company', hidden: false, width: null, ...overrides }
}

function isValid(columns: unknown[]): boolean {
  return columnLayoutInputSchema.safeParse({ columns }).success
}

describe('columnLayoutInputSchema', () => {
  it('accepts field keys and the two movable record columns, and drops unknown entry keys', () => {
    const parsed = columnLayoutInputSchema.parse({
      columns: [
        { ...entry({ key: 'deal_value_2', width: 240 }), order: 3 },
        entry({ key: CREATED_AT_KEY, hidden: true }),
        entry({ key: UPDATED_AT_KEY }),
      ],
    })

    expect(parsed.columns).toEqual([
      entry({ key: 'deal_value_2', width: 240 }),
      entry({ key: CREATED_AT_KEY, hidden: true }),
      entry({ key: UPDATED_AT_KEY }),
    ])
  })

  it('accepts an empty layout', () => {
    expect(isValid([])).toBe(true)
  })

  it('refuses the pinned record number, which no layout may move, hide or size', () => {
    expect(isValid([entry({ key: PINNED_COLUMN_KEY })])).toBe(false)
  })

  it('refuses a key no field could have', () => {
    expect(isValid([entry({ key: 'Company' })])).toBe(false)
    expect(isValid([entry({ key: 'data->>x' })])).toBe(false)
    expect(isValid([entry({ key: '' })])).toBe(false)
    expect(isValid([entry({ key: 'x'.repeat(129) })])).toBe(false)
  })

  it('refuses a column named twice', () => {
    expect(isValid([entry(), entry({ hidden: true })])).toBe(false)
  })

  it('bounds the width to whole pixels in range', () => {
    expect(isValid([entry({ width: COLUMN_WIDTH_MIN })])).toBe(true)
    expect(isValid([entry({ width: COLUMN_WIDTH_MAX })])).toBe(true)
    expect(isValid([entry({ width: COLUMN_WIDTH_MIN - 1 })])).toBe(false)
    expect(isValid([entry({ width: COLUMN_WIDTH_MAX + 1 })])).toBe(false)
    expect(isValid([entry({ width: 120.5 })])).toBe(false)
  })

  it('requires every entry to state hidden and width', () => {
    expect(isValid([{ key: 'company' }])).toBe(false)
  })

  it('caps the number of entries', () => {
    const columns = Array.from({ length: COLUMN_LAYOUT_MAX_ENTRIES + 1 }, (_, index) =>
      entry({ key: `field_${index}` }),
    )

    expect(isValid(columns)).toBe(false)
    expect(isValid(columns.slice(1))).toBe(true)
  })
})
