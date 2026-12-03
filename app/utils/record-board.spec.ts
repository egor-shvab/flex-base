import { describe, expect, it } from 'vitest'
import type { IBoardColumnState } from '~/stores/record-board'
import type { ILayoutColumn } from '~/utils/column-layout'
import {
  BOARD_CARD_FIELD_LIMIT,
  buildBoardCardLayout,
  findDefaultBoardColumn,
  toBoardColumnKey,
  toBoardColumnValue,
  toBoardColumnViews,
} from '~/utils/record-board'
import {
  createdAtColumn,
  dateField,
  numberField,
  relationField,
  selectField,
  textField,
} from '~~/test/fixtures'

const STAGE = selectField(['Lead', { value: 'Won', color: 'green' }], { name: 'Stage' })

function column(value: string | null, count: number): IBoardColumnState {
  return { value, count, records: [], moreStatus: 'idle' }
}

function shown(...fields: ReturnType<typeof textField>[]): ILayoutColumn[] {
  return fields.map((field) => ({ field, hidden: false, width: null }))
}

describe('toBoardColumnValue', () => {
  it('reverses the key, «No {field}» included', () => {
    expect(toBoardColumnValue(toBoardColumnKey(null))).toBeNull()
    expect(toBoardColumnValue(toBoardColumnKey('Won'))).toBe('Won')
  })
})

describe('toBoardColumnKey', () => {
  it('keys «No {field}» as the empty string, which no choice can be', () => {
    expect(toBoardColumnKey(null)).toBe('')
    expect(toBoardColumnKey('Won')).toBe('Won')
  })
})

describe('toBoardColumnViews', () => {
  it('names «No {field}» after the field, colours each choice, and marks the hidden', () => {
    const views = toBoardColumnViews([column(null, 2), column('Won', 5)], STAGE, ['Won'])

    expect(views).toEqual([
      { value: null, key: '', name: 'No Stage', color: null, count: 2, isHidden: false },
      { value: 'Won', key: 'Won', name: 'Won', color: 'green', count: 5, isHidden: true },
    ])
  })

  it('hides «No {field}» by its null entry', () => {
    const [none] = toBoardColumnViews([column(null, 0)], STAGE, [null])

    expect(none?.isHidden).toBe(true)
  })
})

describe('buildBoardCardLayout', () => {
  const company = textField('company')
  const fields = [company, STAGE, numberField(), dateField()]

  it('titles the card by the first shown field that names records, and leaves out the grouping field', () => {
    const owner = relationField()
    const layout = buildBoardCardLayout(
      shown(owner, STAGE, company, numberField(), dateField(), createdAtColumn),
      [...fields, owner],
      STAGE,
    )

    expect(layout.titleField?.key).toBe('company')
    expect(layout.fields.map((field) => field.key)).toEqual([
      owner.key,
      'contract_value',
      'signed_on',
    ])
    expect(layout.fields).toHaveLength(BOARD_CARD_FIELD_LIMIT)
  })

  it('never titles by a record column, whose value is not in the record’s data', () => {
    const layout = buildBoardCardLayout(shown(createdAtColumn, company), fields, STAGE)

    expect(layout.titleField?.key).toBe('company')
    expect(layout.fields.map((field) => field.key)).toEqual([createdAtColumn.key])
  })

  it('skips the columns the member hid', () => {
    const layout = buildBoardCardLayout(
      [
        { field: company, hidden: true, width: null },
        { field: numberField(), hidden: false, width: null },
      ],
      fields,
      STAGE,
    )

    expect(layout.titleField?.key).toBe('contract_value')
    expect(layout.fields).toEqual([])
  })

  it('has no title when nothing shown can name a record', () => {
    expect(buildBoardCardLayout(shown(relationField()), fields, STAGE).titleField).toBeUndefined()
  })
})

describe('findDefaultBoardColumn', () => {
  it('opens on the first column holding records', () => {
    const views = toBoardColumnViews([column(null, 0), column('Lead', 3)], STAGE, [])

    expect(findDefaultBoardColumn(views)?.key).toBe('Lead')
  })

  it('opens on the first column when every one is empty, and on none without columns', () => {
    const views = toBoardColumnViews([column(null, 0), column('Lead', 0)], STAGE, [])

    expect(findDefaultBoardColumn(views)?.key).toBe('')
    expect(findDefaultBoardColumn([])).toBeUndefined()
  })
})
