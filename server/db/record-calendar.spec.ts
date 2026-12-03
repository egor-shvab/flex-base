import { describe, expect, it } from 'vitest'
import type { Prisma } from '#server/generated/prisma/client'
import { buildCalendarQuery } from '#server/db/record-calendar'
import {
  buildRecordOrderBy,
  buildRecordWhere,
  toDayExpr,
  type IRecordReader,
} from '#server/db/record-sql'
import { dateTimeField, textField } from '~~/test/fixtures'

function sqlText(fragment: Prisma.Sql): string {
  return fragment.text.replace(/\s+/g, ' ').trim()
}

const READER: IRecordReader = { tableId: 'tbl_deals', readScope: 'OWN', userId: 'usr_1' }
const meetingAt = dateTimeField('meeting_at')
const fields = [textField('company'), meetingAt]
const where = buildRecordWhere(READER, fields, { company: 'acme' })

const query = buildCalendarQuery({
  where,
  order: buildRecordOrderBy(fields, { key: 'meeting_at', direction: 'asc' }),
  day: toDayExpr(meetingAt)!,
  window: { from: '2026-08-31', to: '2026-10-11' },
  month: { from: '2026-09-01', to: '2026-09-30' },
  limit: 3,
  countCap: 1001,
})
const text = sqlText(query)

describe('buildCalendarQuery', () => {
  it('ranks and counts each day of the window with a window function over the same WHERE', () => {
    expect(text).toMatch(
      /row_number\(\) OVER \(PARTITION BY left\(data ->> \$\d+::text, 10\) ORDER BY/,
    )
    expect(text).toMatch(/\(count\(\*\) OVER \(PARTITION BY left\(.*\)\)::int AS "dayCount"/)
    expect(text).toMatch(/AND "createdById" = \$\d+ AND .* BETWEEN \$\d+ AND \$\d+ \) AS ranked/)
    expect(text).toMatch(/WHERE "dayRank" <= \$\d+ \) AS calendar ON TRUE/)
    expect(text).toMatch(/ORDER BY "calendarDay", "dayRank"$/)
  })

  it('counts the dated records outside the month and the undated ones, each stopping at the cap', () => {
    expect(text).toMatch(
      /<> '' AND left\(.*\) NOT BETWEEN \$\d+ AND \$\d+ LIMIT \$\d+ \) AS outside/,
    )
    expect(text).toMatch(/COALESCE\(left\(.*\), ''\) = '' LIMIT \$\d+ \) AS undated/)
    expect(text).toContain('LEFT JOIN')
  })

  it('binds the scope, the filter, the days and the limits rather than interpolating them', () => {
    expect(query.values).toEqual(
      expect.arrayContaining([
        'tbl_deals',
        'usr_1',
        '%acme%',
        '2026-08-31',
        '2026-10-11',
        '2026-09-01',
        '2026-09-30',
        3,
        1001,
      ]),
    )
    expect(text).not.toContain('acme')
    expect(text).not.toContain('2026')
  })
})
