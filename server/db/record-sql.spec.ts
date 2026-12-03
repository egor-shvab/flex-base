import { describe, expect, it } from 'vitest'
import type { Prisma } from '#server/generated/prisma/client'
import {
  buildRecordLabelOrderBy,
  buildRecordLabelSearch,
  buildRecordMergeUpdate,
  buildRecordOrderBy,
  buildRecordWhere,
  toDayExpr,
  type IRecordReader,
} from '#server/db/record-sql'
import { FIELD_TYPES, MULTI_VALUE_BY_TYPE } from '#shared/field-types/registry'
import { CREATED_AT_KEY, RECORD_NUMBER_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import { CALENDAR_RECORD_COLUMN_KEYS } from '#shared/constants/table-view'
import { buildQueryColumns } from '#shared/utils/filter'
import {
  ALL_TYPE_FIELDS,
  asMultiple,
  authorField,
  booleanField,
  dateField,
  createdAtColumn,
  dateTimeField,
  durationField,
  fileField,
  memberField,
  numberField,
  ratingField,
  relationField,
  selectField,
  textField,
  timeField,
  updatedAtColumn,
} from '~~/test/fixtures'

function sqlText(fragment: Prisma.Sql): string {
  return fragment.text.replace(/\s+/g, ' ').trim()
}

const TABLE_ID = 'tbl_deals'
const READ_ALL: IRecordReader = { tableId: TABLE_ID, readScope: 'ALL', userId: 'usr_1' }

describe('buildRecordWhere — scoping', () => {
  it('always scopes to the table first, so ownership cannot be filtered away', () => {
    const where = buildRecordWhere(READ_ALL, [], {})

    expect(sqlText(where)).toBe('WHERE "tableId" = $1')
    expect(where.values).toEqual([TABLE_ID])
  })

  it('narrows a read of the caller’s own records to their author id, right after the table', () => {
    const where = buildRecordWhere({ ...READ_ALL, readScope: 'OWN' }, [], {})

    expect(sqlText(where)).toBe('WHERE "tableId" = $1 AND "createdById" = $2')
    expect(where.values).toEqual([TABLE_ID, 'usr_1'])
  })

  it('matches nothing for a read of none, should one ever get this far', () => {
    expect(sqlText(buildRecordWhere({ ...READ_ALL, readScope: 'NONE' }, [], {}))).toBe(
      'WHERE "tableId" = $1 AND FALSE',
    )
  })

  it('ANDs every filter onto that scope', () => {
    const where = buildRecordWhere(READ_ALL, [textField('company')], { company: 'acme' })

    expect(sqlText(where)).toBe('WHERE "tableId" = $1 AND data ->> $2::text ILIKE $3')
    expect(where.values).toEqual([TABLE_ID, 'company', '%acme%'])
  })

  it('ignores a filter key the table does not own', () => {
    const where = buildRecordWhere(READ_ALL, [textField('company')], { ghost: 'x' })
    expect(sqlText(where)).toBe('WHERE "tableId" = $1')
  })

  it('binds keys and values as parameters rather than interpolating them', () => {
    const where = buildRecordWhere(READ_ALL, [textField('company')], { company: "'; DROP TABLE" })

    expect(sqlText(where)).not.toContain('DROP TABLE')
    expect(where.values).toContain("%'; DROP TABLE%")
  })
})

describe('buildRecordWhere — per type', () => {
  const whereFor = (field: Parameters<typeof buildRecordWhere>[1][number], value: unknown) =>
    buildRecordWhere(READ_ALL, [field], { [field.key]: value as never })

  it('matches TEXT partially', () => {
    expect(sqlText(whereFor(textField(), 'acme'))).toContain('data ->> $2::text ILIKE $3')
  })

  it('filters and sorts every type stored as typed text exactly as TEXT', () => {
    const asText = (field: (typeof ALL_TYPE_FIELDS)['TEXT']) => ({
      where: sqlText(whereFor({ ...field, key: 'contact' }, 'acme')),
      orderBy: sqlText(
        buildRecordOrderBy([{ ...field, key: 'contact' }], { key: 'contact', direction: 'asc' })
          .orderBy,
      ),
    })

    for (const type of ['EMAIL', 'PHONE', 'URL', 'JSON', 'BARCODE'] as const) {
      expect(asText(ALL_TYPE_FIELDS[type])).toEqual(asText(textField()))
    }
  })

  it('filters and sorts RATING and DURATION exactly as NUMBER', () => {
    const asNumber = (field: (typeof ALL_TYPE_FIELDS)['NUMBER']) => ({
      where: sqlText(whereFor({ ...field, key: 'amount' }, { from: 3, to: 5 })),
      orderBy: sqlText(
        buildRecordOrderBy([{ ...field, key: 'amount' }], { key: 'amount', direction: 'asc' })
          .orderBy,
      ),
    })

    for (const type of ['RATING', 'DURATION'] as const) {
      expect(asNumber(ALL_TYPE_FIELDS[type])).toEqual(asNumber(numberField()))
    }
  })

  it('filters and sorts DATETIME and TIME exactly as DATE', () => {
    const asDate = (field: (typeof ALL_TYPE_FIELDS)['DATE']) => ({
      where: sqlText(whereFor({ ...field, key: 'moment' }, { from: 'a', to: 'b' })),
      orderBy: sqlText(
        buildRecordOrderBy([{ ...field, key: 'moment' }], { key: 'moment', direction: 'asc' })
          .orderBy,
      ),
    })

    for (const type of ['DATETIME', 'TIME'] as const) {
      expect(asDate(ALL_TYPE_FIELDS[type])).toEqual(asDate(dateField()))
    }
  })

  it('compares a MEMBER on the user id it stores, and an AUTHOR on the record’s column', () => {
    expect(sqlText(whereFor(memberField(), 'usr_anna'))).toContain('data ->> $2::text = $3')
    expect(sqlText(whereFor(authorField(), 'usr_anna'))).toContain('"createdById" = $2')
    expect(
      sqlText(whereFor(authorField('edited_by', { options: { authorSource: 'updatedBy' } }), 'u')),
    ).toContain('"updatedById" = $2')
  })

  it('sorts a MEMBER and an AUTHOR by the user’s name, reading no other column of theirs', () => {
    const memberOrder = buildRecordOrderBy([memberField()], { key: 'lead', direction: 'asc' })
    const authorOrder = buildRecordOrderBy([authorField()], { key: 'added_by', direction: 'asc' })

    expect(sqlText(memberOrder.join)).toBe(
      'LEFT JOIN (SELECT id AS ref_id, name AS ref_label FROM "User") AS "sort_target" ON "sort_target".ref_id = data ->> $1::text',
    )
    expect(sqlText(authorOrder.join)).toContain('ON "sort_target".ref_id = "createdById"')
    expect(sqlText(authorOrder.orderBy)).toContain('"sort_target".ref_label ASC NULLS LAST')
  })

  it('sorts a FILE by its file’s name and filters by nothing', () => {
    const order = buildRecordOrderBy([fileField()], { key: 'attachments', direction: 'asc' })

    expect(sqlText(order.join)).toBe(
      'LEFT JOIN (SELECT id AS ref_id, name AS ref_label FROM "FileAsset") AS "sort_target" ON "sort_target".ref_id = data ->> $1::text',
    )
    expect(sqlText(whereFor(fileField(), 'fil_1'))).toBe('WHERE "tableId" = $1')
  })

  it('casts NUMBER so 10 does not sort or compare below 9', () => {
    const where = whereFor(numberField(), { from: 100, to: 500 })

    expect(sqlText(where)).toBe(
      `WHERE "tableId" = $1 AND CASE WHEN jsonb_typeof(data -> $2::text) = 'number' THEN (data ->> $3::text)::numeric END >= $4 AND CASE WHEN jsonb_typeof(data -> $5::text) = 'number' THEN (data ->> $6::text)::numeric END <= $7`,
    )
    expect(where.values).toEqual([
      TABLE_ID,
      'contract_value',
      'contract_value',
      100,
      'contract_value',
      'contract_value',
      500,
    ])
  })

  it('emits only the bound a range actually has', () => {
    expect(sqlText(whereFor(numberField(), { from: 100, to: null }))).toBe(
      `WHERE "tableId" = $1 AND CASE WHEN jsonb_typeof(data -> $2::text) = 'number' THEN (data ->> $3::text)::numeric END >= $4`,
    )
    expect(sqlText(whereFor(numberField(), { from: null, to: 500 }))).toBe(
      `WHERE "tableId" = $1 AND CASE WHEN jsonb_typeof(data -> $2::text) = 'number' THEN (data ->> $3::text)::numeric END <= $4`,
    )
  })

  it('drops a range with neither bound', () => {
    expect(sqlText(whereFor(numberField(), { from: null, to: null }))).toBe('WHERE "tableId" = $1')
  })

  it('casts BOOLEAN and compares it exactly', () => {
    const where = whereFor(booleanField(), false)

    expect(sqlText(where)).toBe(
      `WHERE "tableId" = $1 AND CASE WHEN jsonb_typeof(data -> $2::text) = 'boolean' THEN (data ->> $3::text)::boolean END = $4`,
    )
    expect(where.values).toEqual([TABLE_ID, 'active', 'active', false])
  })

  it('compares DATE as stored text, which is already chronological', () => {
    expect(sqlText(whereFor(dateField(), { from: '2026-01-01', to: '2026-12-31' }))).toBe(
      'WHERE "tableId" = $1 AND data ->> $2::text >= $3 AND data ->> $4::text <= $5',
    )
  })

  it("ORs a SELECT's chosen values through a self-parenthesising IN", () => {
    const where = whereFor(selectField(), ['Won', 'Lost'])

    expect(sqlText(where)).toBe('WHERE "tableId" = $1 AND data ->> $2::text IN ($3,$4)')
    expect(where.values).toEqual([TABLE_ID, 'stage', 'Won', 'Lost'])
  })

  it('drops an empty list rather than emitting `IN ()`', () => {
    expect(sqlText(whereFor(selectField(), []))).toBe('WHERE "tableId" = $1')
  })

  it('compares a RELATION on the id it stores', () => {
    const where = whereFor(relationField(), 'rec_1')

    expect(sqlText(where)).toBe('WHERE "tableId" = $1 AND data ->> $2::text = $3')
    expect(where.values).toEqual([TABLE_ID, 'owner', 'rec_1'])
  })
})

describe('buildRecordWhere — multi-value', () => {
  it('asks whether the stored list overlaps the filtered one', () => {
    const where = buildRecordWhere(READ_ALL, [asMultiple(selectField())], {
      stage: ['Won', 'Lost'],
    })

    expect(sqlText(where)).toBe(
      'WHERE "tableId" = $1 AND (data -> $2::text ?| ARRAY[$3,$4]::text[])',
    )
    expect(where.values).toEqual([TABLE_ID, 'stage', 'Won', 'Lost'])
  })

  it('projects to JSONB rather than to text, so a filter cannot match on `[` or `","`', () => {
    const where = buildRecordWhere(READ_ALL, [asMultiple(relationField())], { owner: ['rec_1'] })

    expect(sqlText(where)).toContain('data -> $2::text')
    expect(sqlText(where)).not.toContain('data ->> $2::text')
  })

  it("is self-parenthesising, so it cannot bind to a sibling range's last bound", () => {
    const where = buildRecordWhere(READ_ALL, [numberField(), asMultiple(selectField())], {
      contract_value: { from: 1, to: 2 },
      stage: ['Won'],
    })

    expect(sqlText(where)).toMatch(/AND \(.+ \?\| .+\)$/)
  })
})

describe("buildRecordWhere — the record's own columns", () => {
  it('filters the number as text, so 4 finds #4, #14 and #42', () => {
    const where = buildRecordWhere(READ_ALL, [], { [RECORD_NUMBER_KEY]: '4' })

    expect(sqlText(where)).toBe('WHERE "tableId" = $1 AND "number"::text ILIKE $2')
    expect(where.values).toEqual([TABLE_ID, '%4%'])
  })

  it('filters a timestamp as a date, so an inclusive `to` covers that whole day', () => {
    const where = buildRecordWhere(READ_ALL, [], {
      [CREATED_AT_KEY]: { from: '2026-01-01', to: '2026-01-01' },
    })

    expect(sqlText(where)).toBe(
      'WHERE "tableId" = $1 AND "createdAt"::date >= $2 AND "createdAt"::date <= $3',
    )
  })

  it('takes precedence over the type registry, since these live outside `data`', () => {
    const where = buildRecordWhere(READ_ALL, [], {
      [UPDATED_AT_KEY]: { from: '2026-01-01', to: null },
    })
    expect(sqlText(where)).toContain('"updatedAt"::date')
    expect(sqlText(where)).not.toContain('data ->>')
  })
})

describe('buildRecordWhere — free-text search', () => {
  const table = [
    textField('company'),
    numberField(),
    booleanField(),
    relationField(),
    selectField(),
  ]

  it('adds no group when nothing is being searched', () => {
    expect(sqlText(buildRecordWhere(READ_ALL, table, {}, ''))).toBe('WHERE "tableId" = $1')
  })

  it('never lets the index pre-filter decide alone, so a hidden field’s value matches nothing', () => {
    // The pre-filter flattens all of `data`, hidden keys too; only the visible fields' arms decide
    const where = buildRecordWhere(READ_ALL, [textField('company')], {}, 'secret')
    const group = sqlText(where).split(' AND (')[1] ?? ''

    expect(group).not.toContain('record_search_text')
    expect(where.values).toEqual(expect.arrayContaining(['company']))
    expect(where.values).not.toContain('salary')
  })

  it('wraps every arm in one parenthesised OR group', () => {
    const where = buildRecordWhere(READ_ALL, table, {}, 'acme')
    expect(sqlText(where)).toMatch(/AND \(.+ OR .+\)$/)
  })

  it('leads with the expression the search index is built on, byte for byte', () => {
    const where = buildRecordWhere(READ_ALL, table, {}, 'acme')

    expect(sqlText(where)).toContain('record_search_text(data, "number") ILIKE $2')
    expect(sqlText(where)).toMatch(/record_search_text\(data, "number"\) ILIKE \$2 AND \(/)
    expect(where.values[1]).toBe('%acme%')
  })

  it('keeps that group parenthesised beside a bare two-bound range', () => {
    const where = buildRecordWhere(READ_ALL, table, { contract_value: { from: 1, to: 2 } }, 'acme')
    const text = sqlText(where)

    expect(text).toContain('::numeric END >= $')
    expect(text).toContain('::numeric END <= $')
    expect(text).toMatch(/AND \([^()]*ILIKE[^()]*OR .+\)$/)
  })

  it('searches TEXT, DATE, SELECT and the record number', () => {
    const text = sqlText(
      buildRecordWhere(READ_ALL, [textField('company'), dateField()], {}, 'acme'),
    )

    expect(text).toContain('"number"::text ILIKE')
    expect(text.match(/ OR /g)).toHaveLength(2)
  })

  it('leaves BOOLEAN, RELATION and the timestamps out of the search', () => {
    const text = sqlText(buildRecordWhere(READ_ALL, [booleanField(), relationField()], {}, 'acme'))

    expect(text).toBe(
      'WHERE "tableId" = $1 AND record_search_text(data, "number") ILIKE $2 AND ("number"::text ILIKE $3)',
    )
  })

  it('leaves RATING and DURATION out, where a digit would match any text', () => {
    const text = sqlText(buildRecordWhere(READ_ALL, [ratingField(), durationField()], {}, '4'))

    expect(text).toBe(
      'WHERE "tableId" = $1 AND record_search_text(data, "number") ILIKE $2 AND ("number"::text ILIKE $3)',
    )
  })

  it('leaves MEMBER and AUTHOR out: they store ids, not names', () => {
    const text = sqlText(buildRecordWhere(READ_ALL, [memberField(), authorField()], {}, 'anna'))

    expect(text).toBe(
      'WHERE "tableId" = $1 AND record_search_text(data, "number") ILIKE $2 AND ("number"::text ILIKE $3)',
    )
  })

  it('leaves a multi-value RELATION out too, which widening only strengthens', () => {
    const text = sqlText(buildRecordWhere(READ_ALL, [asMultiple(relationField())], {}, 'acme'))

    expect(text).toBe(
      'WHERE "tableId" = $1 AND record_search_text(data, "number") ILIKE $2 AND ("number"::text ILIKE $3)',
    )
  })

  it('searches a multi-value SELECT element-wise, guarded against a scalar row', () => {
    const text = sqlText(buildRecordWhere(READ_ALL, [asMultiple(selectField())], {}, 'acme'))

    expect(text).toContain("CASE WHEN jsonb_typeof(data -> $4::text) = 'array'")
    expect(text).toContain("ELSE '[]'::jsonb END")
    expect(text).toContain('EXISTS ( SELECT 1 FROM jsonb_array_elements_text(')
    expect(text).toContain('WHERE element ILIKE')
  })

  it('escapes the wildcards a user may legitimately type', () => {
    const where = buildRecordWhere(READ_ALL, [textField('company')], {}, '100%_x')
    expect(where.values).toContain('%100\\%\\_x%')
  })

  it('escapes a backslash too, so the escape character cannot be smuggled in', () => {
    const where = buildRecordWhere(READ_ALL, [textField('company')], {}, 'a\\b')
    expect(where.values).toContain('%a\\\\b%')
  })
})

describe('buildRecordOrderBy', () => {
  const table = [textField('company'), relationField()]

  it('orders by creation for the default key', () => {
    expect(
      sqlText(buildRecordOrderBy(table, { key: CREATED_AT_KEY, direction: 'desc' }).orderBy),
    ).toBe('"createdAt" DESC, "number" DESC')
    expect(
      sqlText(buildRecordOrderBy(table, { key: CREATED_AT_KEY, direction: 'asc' }).orderBy),
    ).toBe('"createdAt" ASC, "number" ASC')
  })

  it('falls back to creation for a key the table no longer owns', () => {
    expect(
      sqlText(buildRecordOrderBy(table, { key: 'deleted_field', direction: 'asc' }).orderBy),
    ).toBe('"createdAt" ASC, "number" ASC')
  })

  it('sorts blanks last and breaks ties newest-first, which is what keeps paging stable', () => {
    expect(sqlText(buildRecordOrderBy(table, { key: 'company', direction: 'asc' }).orderBy)).toBe(
      'left(data ->> $1::text, 255) ASC NULLS LAST, "createdAt" DESC, "number" DESC',
    )
  })

  it('orders a TEXT by its first 255 characters, all a B-tree row can hold', () => {
    const notes = textField('notes', { options: { multiline: true } })

    expect(sqlText(buildRecordOrderBy([notes], { key: 'notes', direction: 'desc' }).orderBy)).toBe(
      'left(data ->> $1::text, 255) DESC NULLS LAST, "createdAt" DESC, "number" DESC',
    )
  })

  it('orders the number as an integer though it filters as text, so #9 precedes #10', () => {
    expect(
      sqlText(buildRecordOrderBy([], { key: RECORD_NUMBER_KEY, direction: 'asc' }).orderBy),
    ).toBe('"number" ASC NULLS LAST, "createdAt" DESC, "number" DESC')
  })

  it('orders a timestamp as a timestamp, so two records made in one day still order by time', () => {
    expect(
      sqlText(buildRecordOrderBy([], { key: UPDATED_AT_KEY, direction: 'desc' }).orderBy),
    ).toBe('"updatedAt" DESC NULLS LAST, "createdAt" DESC, "number" DESC')
  })

  it('orders a RELATION by the label the user reads, not by the id it stores', () => {
    const order = buildRecordOrderBy(table, { key: 'owner', direction: 'asc' })

    expect(sqlText(order.orderBy)).toBe(
      '"sort_target".ref_label ASC NULLS LAST, "createdAt" DESC, "number" DESC',
    )
    expect(sqlText(order.join)).toBe(
      'LEFT JOIN (SELECT id AS ref_id, data ->> $1::text AS ref_label FROM "Record" WHERE "tableId" = $2) AS "sort_target" ON "sort_target".ref_id = data ->> $3::text',
    )
    expect(order.join.values).toEqual(['full_name', 'tbl_people', 'owner'])
  })

  it('exposes only renamed columns, so nothing around it becomes ambiguous', () => {
    const { join } = buildRecordOrderBy(table, { key: 'owner', direction: 'asc' })
    const exposed = sqlText(join).match(/AS (ref_\w+)/g)

    expect(exposed).toEqual(['AS ref_id', 'AS ref_label'])
  })

  it('orders a multi-value RELATION by its first link', () => {
    const multi = asMultiple(relationField())
    const { join } = buildRecordOrderBy([multi], { key: 'owner', direction: 'asc' })

    expect(sqlText(join)).toContain('ON "sort_target".ref_id = data -> $3::text ->> 0')
  })

  it('joins nothing for a type whose ordering is already in the row', () => {
    for (const key of ['company', RECORD_NUMBER_KEY, CREATED_AT_KEY]) {
      expect(buildRecordOrderBy(table, { key, direction: 'asc' }).join.text).toBe('')
    }
  })

  it('orders a multi-value SELECT by its first value', () => {
    const multi = asMultiple(selectField())
    expect(sqlText(buildRecordOrderBy([multi], { key: 'stage', direction: 'asc' }).orderBy)).toBe(
      'data -> $1::text ->> 0 ASC NULLS LAST, "createdAt" DESC, "number" DESC',
    )
  })

  it('falls back to the stored id when the label field was deleted, and joins nothing', () => {
    const orphan = relationField({ labelFieldKey: undefined })
    const order = buildRecordOrderBy([orphan], { key: 'owner', direction: 'asc' })

    expect(sqlText(order.orderBy)).toBe(
      'data ->> $1::text ASC NULLS LAST, "createdAt" DESC, "number" DESC',
    )
    expect(order.join.text).toBe('')
  })
})

describe('buildRecordLabelOrderBy', () => {
  it('orders a picker alphabetically by the label the user will read', () => {
    expect(sqlText(buildRecordLabelOrderBy('full_name'))).toBe(
      'data ->> $1::text ASC NULLS LAST, "createdAt" DESC, "number" DESC',
    )
  })

  it('falls back to newest-first with no label field', () => {
    expect(sqlText(buildRecordLabelOrderBy())).toBe('"createdAt" DESC, "number" DESC')
  })
})

describe('buildRecordLabelSearch', () => {
  it('is null when nothing is being searched', () => {
    expect(buildRecordLabelSearch('full_name', '')).toBeNull()
  })

  it('matches the label field and the #number the label falls back to', () => {
    const search = buildRecordLabelSearch('full_name', 'ada')

    expect(sqlText(search!)).toBe(
      `(('#' || "number"::text) ILIKE $1 OR data ->> $2::text ILIKE $3)`,
    )
    expect(search?.values).toEqual(['%ada%', 'full_name', '%ada%'])
  })

  it('still matches the number when there is no label field', () => {
    const search = buildRecordLabelSearch(undefined, '42')

    expect(sqlText(search!)).toBe(`(('#' || "number"::text) ILIKE $1)`)
    expect(search?.values).toEqual(['%42%'])
  })

  it('escapes wildcards like the record search does', () => {
    expect(buildRecordLabelSearch('full_name', '50%')?.values).toContain('%50\\%%')
  })
})

describe('toDayExpr', () => {
  it("reads a date's stored text as its day", () => {
    const day = toDayExpr(dateField())

    expect(day && sqlText(day)).toBe('data ->> $1::text')
    expect(day?.values).toEqual(['signed_on'])
  })

  it('cuts a date and time to its first ten characters, with no zone conversion', () => {
    const day = toDayExpr(dateTimeField())

    expect(day && sqlText(day)).toBe('left(data ->> $1::text, 10)')
    expect(day?.values).toEqual(['meeting_at'])
  })

  it("reads a timestamp's UTC day as text", () => {
    const createdDay = toDayExpr(createdAtColumn)
    const updatedDay = toDayExpr(updatedAtColumn)

    expect(createdDay && sqlText(createdDay)).toBe('"createdAt"::date::text')
    expect(updatedDay && sqlText(updatedDay)).toBe('"updatedAt"::date::text')
  })

  it('gives a day exactly to the record columns a calendar may use', () => {
    const recordColumns = buildQueryColumns([])
    const dated = recordColumns.filter((column) => toDayExpr(column) !== null)

    expect(dated.map((column) => column.key)).toEqual([...CALENDAR_RECORD_COLUMN_KEYS])
  })

  it('names no day for a list, a time or a select', () => {
    expect(toDayExpr(asMultiple(selectField()))).toBeNull()
    expect(toDayExpr(timeField())).toBeNull()
    expect(toDayExpr(selectField())).toBeNull()
  })
})

describe('MULTI_SQL — the cross-registry invariant', () => {
  it('projects a widened field differently at exactly the types that may hold a list', () => {
    const whole = (order: ReturnType<typeof buildRecordOrderBy>) =>
      `${sqlText(order.orderBy)} | ${sqlText(order.join)}`

    for (const type of FIELD_TYPES) {
      const field = ALL_TYPE_FIELDS[type]
      const sort = { key: field.key, direction: 'asc' as const }

      const flat = buildRecordOrderBy([field], sort)
      const widened = buildRecordOrderBy([asMultiple(field)], sort)

      expect(whole(flat) !== whole(widened)).toBe(MULTI_VALUE_BY_TYPE[type])
    }
  })
})

describe('buildRecordMergeUpdate', () => {
  const merge = {
    tableId: TABLE_ID,
    address: 'rec_1',
    patch: { company: 'Beta' },
    userId: 'usr_1',
    updateScope: 'ALL' as const,
    now: new Date('2026-03-01T10:00:00.000Z'),
  }

  it('merges the patch over the stored data rather than replacing it', () => {
    const statement = buildRecordMergeUpdate(merge)

    expect(sqlText(statement)).toContain(`SET data = COALESCE(data, '{}'::jsonb) || $1::jsonb`)
    expect(statement.values[0]).toBe('{"company":"Beta"}')
  })

  it('sets the version and the editor itself, since only the Prisma client fills @updatedAt', () => {
    const text = sqlText(buildRecordMergeUpdate(merge))

    expect(text).toContain('"updatedAt" = $2::timestamp(3)')
    expect(text).toContain('"updatedById" = $3')
    expect(buildRecordMergeUpdate(merge).values).toContain('2026-03-01T10:00:00.000Z')
  })

  it('finds the record by id or by number, always within the table', () => {
    expect(sqlText(buildRecordMergeUpdate(merge))).toContain('WHERE "tableId" = $4 AND id = $5')
    expect(sqlText(buildRecordMergeUpdate({ ...merge, address: '7' }))).toContain(
      'WHERE "tableId" = $4 AND "number" = $5',
    )
  })

  it('narrows to the caller’s records under OWN, and to the version they read', () => {
    const statement = buildRecordMergeUpdate({
      ...merge,
      updateScope: 'OWN',
      expectedUpdatedAt: new Date('2026-02-11T16:30:00.000Z'),
    })

    expect(sqlText(statement)).toMatch(
      /AND "createdById" = \$6 AND "updatedAt" = \$7::timestamp\(3\) RETURNING/,
    )
    expect(statement.values.slice(5)).toEqual(['usr_1', '2026-02-11T16:30:00.000Z'])
  })

  it('returns the columns a record is read with, the version among them', () => {
    expect(sqlText(buildRecordMergeUpdate(merge))).toMatch(
      /RETURNING id, "number", "createdById", "updatedById", data, "createdAt", "updatedAt"$/,
    )
  })
})
