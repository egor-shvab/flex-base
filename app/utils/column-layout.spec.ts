import { describe, expect, it } from 'vitest'
import { COLUMN_WIDTH_MAX, COLUMN_WIDTH_MIN } from '#shared/constants/column-layout'
import { CREATED_AT_KEY, RECORD_NUMBER_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { TColumnLayout } from '#shared/types/column-layout'
import { buildQueryColumns } from '#shared/utils/filter'
import {
  buildLayoutColumns,
  findTitleField,
  isColumnLayoutDefault,
  setColumnHidden,
  setColumnIndex,
  setColumnWidth,
  toColumnLayout,
  toColumnWidth,
  toShownFields,
  type ILayoutColumn,
} from '~/utils/column-layout'
import { fileField, numberField, textField } from '~~/test/fixtures'

const columns = buildQueryColumns([textField('company'), textField('stage'), numberField('value')])

function keysOf(layoutColumns: ILayoutColumn[]): string[] {
  return layoutColumns.map((column) => column.field.key)
}

describe('buildLayoutColumns', () => {
  it('lays out the default order without the pinned record number', () => {
    const layoutColumns = buildLayoutColumns(columns, [])

    expect(keysOf(layoutColumns)).toEqual([
      'company',
      'stage',
      'value',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
    expect(layoutColumns.every((column) => !column.hidden && column.width === null)).toBe(true)
  })

  it('follows the stored order, visibility and width', () => {
    const layoutColumns = buildLayoutColumns(columns, [
      { key: UPDATED_AT_KEY, hidden: true, width: null },
      { key: 'value', hidden: false, width: 240 },
      { key: 'company', hidden: false, width: null },
      { key: 'stage', hidden: false, width: null },
      { key: CREATED_AT_KEY, hidden: false, width: null },
    ])

    expect(keysOf(layoutColumns)).toEqual([
      UPDATED_AT_KEY,
      'value',
      'company',
      'stage',
      CREATED_AT_KEY,
    ])
    expect(layoutColumns[0]).toMatchObject({ hidden: true, width: null })
    expect(layoutColumns[1]).toMatchObject({ hidden: false, width: 240 })
  })

  it('places a field the layout does not name after the last of its default predecessors', () => {
    const stored: TColumnLayout = [
      { key: 'stage', hidden: false, width: null },
      { key: 'company', hidden: false, width: null },
      { key: CREATED_AT_KEY, hidden: false, width: null },
      { key: UPDATED_AT_KEY, hidden: false, width: null },
    ]

    expect(keysOf(buildLayoutColumns(columns, stored))).toEqual([
      'stage',
      'company',
      'value',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
  })

  it('keeps unnamed record columns after every field, however the fields were reordered', () => {
    const stored: TColumnLayout = [
      { key: 'value', hidden: false, width: null },
      { key: 'company', hidden: false, width: null },
    ]

    expect(keysOf(buildLayoutColumns(columns, stored))).toEqual([
      'value',
      'company',
      'stage',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
  })

  it('puts a new first field at the front when nothing precedes it', () => {
    const stored: TColumnLayout = [{ key: 'stage', hidden: false, width: null }]
    const withNewFirst = buildQueryColumns([textField('owner'), textField('stage')])

    expect(keysOf(buildLayoutColumns(withNewFirst, stored)).slice(0, 2)).toEqual(['owner', 'stage'])
  })

  it('skips entries for deleted or unreadable fields and for the pinned column', () => {
    const stored: TColumnLayout = [
      { key: 'gone', hidden: true, width: 300 },
      { key: RECORD_NUMBER_KEY, hidden: true, width: 300 },
      { key: 'company', hidden: true, width: null },
    ]

    const layoutColumns = buildLayoutColumns(columns, stored)

    expect(keysOf(layoutColumns)).not.toContain('gone')
    expect(keysOf(layoutColumns)).not.toContain(RECORD_NUMBER_KEY)
    expect(layoutColumns[0]).toMatchObject({ hidden: true })
  })

  it('keeps the first entry when a key is stored twice', () => {
    const stored: TColumnLayout = [
      { key: 'company', hidden: true, width: null },
      { key: 'company', hidden: false, width: 200 },
    ]

    const company = buildLayoutColumns(columns, stored).filter(
      (column) => column.field.key === 'company',
    )

    expect(company).toEqual([expect.objectContaining({ hidden: true, width: null })])
  })
})

describe('toColumnLayout', () => {
  it('stores every laid-out column in order', () => {
    const layoutColumns = setColumnHidden(buildLayoutColumns(columns, []), 'stage', true)

    expect(toColumnLayout(layoutColumns, [])).toEqual([
      { key: 'company', hidden: false, width: null },
      { key: 'stage', hidden: true, width: null },
      { key: 'value', hidden: false, width: null },
      { key: CREATED_AT_KEY, hidden: false, width: null },
      { key: UPDATED_AT_KEY, hidden: false, width: null },
    ])
  })

  it('keeps stored entries for columns this member cannot see now', () => {
    const stored: TColumnLayout = [
      { key: 'secret', hidden: false, width: 320 },
      { key: 'company', hidden: false, width: null },
    ]

    const layout = toColumnLayout(buildLayoutColumns(columns, stored), stored)

    expect(layout).toContainEqual({ key: 'secret', hidden: false, width: 320 })
    expect(layout.filter((entry) => entry.key === 'company')).toHaveLength(1)
  })
})

describe('toColumnWidth', () => {
  it('rounds to whole pixels and clamps to the allowed range', () => {
    expect(toColumnWidth(200.6)).toBe(201)
    expect(toColumnWidth(10)).toBe(COLUMN_WIDTH_MIN)
    expect(toColumnWidth(5000)).toBe(COLUMN_WIDTH_MAX)
  })
})

describe('setColumnHidden / setColumnWidth', () => {
  it('changes only the named column and leaves the input untouched', () => {
    const layoutColumns = buildLayoutColumns(columns, [])

    const hidden = setColumnHidden(layoutColumns, 'value', true)

    expect(hidden.find((column) => column.field.key === 'value')?.hidden).toBe(true)
    expect(hidden.filter((column) => column.hidden)).toHaveLength(1)
    expect(layoutColumns.some((column) => column.hidden)).toBe(false)
  })

  it('clamps a width, and null returns the column to its default', () => {
    const layoutColumns = buildLayoutColumns(columns, [])

    const narrow = setColumnWidth(layoutColumns, 'company', 12)
    expect(narrow[0]?.width).toBe(COLUMN_WIDTH_MIN)

    expect(setColumnWidth(narrow, 'company', null)[0]?.width).toBeNull()
  })
})

describe('setColumnIndex', () => {
  const layoutColumns = buildLayoutColumns(columns, [])

  it('moves a column to the given place', () => {
    expect(keysOf(setColumnIndex(layoutColumns, 'value', 0))).toEqual([
      'value',
      'company',
      'stage',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
    expect(keysOf(setColumnIndex(layoutColumns, 'company', 1))).toEqual([
      'stage',
      'company',
      'value',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
  })

  it('clamps an index past either end', () => {
    expect(keysOf(setColumnIndex(layoutColumns, 'stage', -3))[0]).toBe('stage')
    expect(keysOf(setColumnIndex(layoutColumns, 'stage', 99)).at(-1)).toBe('stage')
  })

  it('returns the same columns for a key it does not hold', () => {
    expect(setColumnIndex(layoutColumns, 'gone', 0)).toBe(layoutColumns)
  })
})

describe('isColumnLayoutDefault', () => {
  const layoutColumns = buildLayoutColumns(columns, [])

  it('is true for the default order with nothing hidden or sized', () => {
    expect(isColumnLayoutDefault(layoutColumns, columns)).toBe(true)
  })

  it('is false once anything differs', () => {
    expect(isColumnLayoutDefault(setColumnHidden(layoutColumns, 'stage', true), columns)).toBe(
      false,
    )
    expect(isColumnLayoutDefault(setColumnWidth(layoutColumns, 'stage', 200), columns)).toBe(false)
    expect(isColumnLayoutDefault(setColumnIndex(layoutColumns, 'stage', 0), columns)).toBe(false)
  })
})

describe('toShownFields', () => {
  it('keeps the shown fields in the member’s order, less the one the view is drawn by', () => {
    const layoutColumns = setColumnHidden(buildLayoutColumns(columns, []), 'value', true)

    expect(toShownFields(layoutColumns, 'company').map((field) => field.key)).toEqual([
      'stage',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
  })
})

describe('findTitleField', () => {
  const fields = [fileField('contract'), textField('company')]
  const shown = buildQueryColumns(fields)

  it('is the first shown field that can name a record', () => {
    expect(findTitleField(shown, fields)?.key).toBe('company')
  })

  it('is nothing when only record columns or fields that cannot name one are shown', () => {
    expect(findTitleField(shown.slice(0, 1), fields)).toBeUndefined()
    expect(findTitleField(buildQueryColumns([]), [])).toBeUndefined()
  })
})
