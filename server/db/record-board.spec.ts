import { describe, expect, it } from 'vitest'
import type { Prisma } from '#server/generated/prisma/client'
import { buildBoardColumnQuery, buildBoardQuery } from '#server/db/record-board'
import { buildRecordOrderBy, buildRecordWhere, type IRecordReader } from '#server/db/record-sql'
import { relationField, selectField, textField } from '~~/test/fixtures'

function sqlText(fragment: Prisma.Sql): string {
  return fragment.text.replace(/\s+/g, ' ').trim()
}

const READER: IRecordReader = { tableId: 'tbl_deals', readScope: 'OWN', userId: 'usr_1' }
const stage = selectField(['Lead', 'Won'])
const fields = [textField('company'), stage]
const where = buildRecordWhere(READER, fields, { company: 'acme' })
const order = buildRecordOrderBy(fields, { key: 'company', direction: 'asc' })

describe('buildBoardQuery', () => {
  const query = buildBoardQuery(where, order, stage, 10)
  const text = sqlText(query)

  it('groups by the value only where it is one of the choices, else into the NULL column', () => {
    expect(text).toContain('CASE WHEN data ->> $1::text IN ($2,$3) THEN data ->> $4::text END')
    expect(query.values.slice(0, 4)).toEqual(['stage', 'Lead', 'Won', 'stage'])
  })

  it('ranks and counts each column with a window over the same WHERE, in the view’s order', () => {
    expect(text).toMatch(/row_number\(\) OVER \(PARTITION BY CASE .* END ORDER BY left\(/)
    expect(text).toMatch(/\(count\(\*\) OVER \(PARTITION BY CASE .* END\)\)::int AS "boardCount"/)
    expect(text).toContain('FROM "Record" WHERE "tableId" = ')
    expect(text).toContain('AND "createdById" = ')
    expect(text).toMatch(/WHERE "boardRank" <= \$\d+ ORDER BY "boardRank"$/)
  })

  it('binds the scope, the filter and the page size rather than interpolating them', () => {
    expect(query.values).toEqual(expect.arrayContaining(['tbl_deals', 'usr_1', '%acme%', 10]))
    expect(text).not.toContain('acme')
    expect(text).not.toContain('Lead')
  })

  it('puts a sort join before the WHERE, where the window can order by it', () => {
    const link = relationField(
      { targetTableId: 'tbl_people', labelFieldKey: 'name' },
      { key: 'contact' },
    )
    const joined = buildRecordOrderBy([link], { key: 'contact', direction: 'desc' })
    const joinedText = sqlText(buildBoardQuery(where, joined, stage, 10))

    expect(joinedText).toMatch(/FROM "Record" LEFT JOIN .* WHERE "tableId"/)
  })

  it('groups every record into the NULL column for a field with no choices', () => {
    const bare = selectField([])
    expect(sqlText(buildBoardQuery(where, order, bare, 10))).toContain(
      'PARTITION BY NULL::text ORDER BY',
    )
  })
})

describe('buildBoardColumnQuery', () => {
  it('reads one choice’s column after the offset, in the view’s order', () => {
    const query = buildBoardColumnQuery(where, order, stage, 'Won', { offset: 10, limit: 10 })
    const text = sqlText(query)

    expect(text).toMatch(/AND CASE WHEN .* END = \$\d+ ORDER BY left\(/)
    expect(text).toMatch(/LIMIT \$\d+ OFFSET \$\d+$/)
    expect(query.values).toContain('Won')
    expect(query.values.slice(-2)).toEqual([10, 10])
  })

  it('reads the «No» column as the NULL group, never as an equality with a bound NULL', () => {
    const text = sqlText(buildBoardColumnQuery(where, order, stage, null, { offset: 0, limit: 10 }))

    expect(text).toMatch(/AND CASE WHEN .* END IS NULL ORDER BY/)
  })
})
