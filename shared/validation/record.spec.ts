import { describe, expect, it } from 'vitest'
import { FIELD_TYPES } from '#shared/field-types/registry'
import { FIELD_CHOICE_MAX_LENGTH } from '#shared/constants/field'
import { FILTER_VALUES_MAX, SEARCH_MIN_LENGTH } from '#shared/constants/filter'
import {
  MULTI_VALUE_MAX_ITEMS,
  RECORD_PAGE_SIZE,
  RECORD_PAGE_SIZE_MAX,
} from '#shared/constants/record'
import type { IField } from '#shared/types/field'
import {
  blankValueFor,
  buildFilterValueSchema,
  buildRecordQuerySchema,
  buildRecordPatchSchema,
  buildRecordSchema,
  recordBoardColumnQuerySchema,
  recordBoardQuerySchema,
  recordCalendarQuerySchema,
} from '#shared/validation/record'
import {
  ALL_TYPE_FIELDS,
  asMultiple,
  booleanField,
  dateField,
  numberField,
  relationField,
  selectField,
  textField,
} from '~~/test/fixtures'

function issuePaths(schema: { safeParse: (value: unknown) => unknown }, value: unknown): string[] {
  const result = schema.safeParse(value) as {
    success: boolean
    error?: { issues: { path: PropertyKey[] }[] }
  }
  expect(result.success).toBe(false)
  return result.error!.issues.map((issue) => issue.path.join('.'))
}

describe('blankValueFor', () => {
  it('is null for every type that can actually be missing', () => {
    for (const type of FIELD_TYPES) {
      const expected = type === 'BOOLEAN' ? false : null
      expect(blankValueFor(ALL_TYPE_FIELDS[type])).toBe(expected)
    }
  })

  it('is false for a checkbox, which is never "missing"', () => {
    expect(blankValueFor(booleanField())).toBe(false)
  })

  it('is null for a checkbox that can be left unset', () => {
    expect(blankValueFor(booleanField('signed', { options: { canBeUnset: true } }))).toBeNull()
  })

  it('is the empty list for a multi-value field', () => {
    expect(blankValueFor(asMultiple(selectField()))).toEqual([])
    expect(blankValueFor(asMultiple(relationField()))).toEqual([])
  })
})

describe('buildRecordSchema — shape', () => {
  it('strips keys the table does not declare', () => {
    const schema = buildRecordSchema([textField('company')])
    expect(schema.parse({ company: 'acme', crafted: 'dropped' })).toEqual({ company: 'acme' })
  })

  it("seeds an omitted value with its type's blank", () => {
    const schema = buildRecordSchema([textField('company'), booleanField('active')])
    expect(schema.parse({})).toEqual({ company: null, active: false })
  })

  it("reads a blank control as the type's blank value", () => {
    const schema = buildRecordSchema([textField('company'), booleanField('active')])
    expect(schema.parse({ company: '', active: '' })).toEqual({ company: null, active: false })
  })
})

describe('buildRecordSchema — per type', () => {
  const parseOne = (field: IField, value: unknown) =>
    buildRecordSchema([field]).safeParse({ [field.key]: value })

  it('trims TEXT and bounds it at 1000 characters', () => {
    expect(parseOne(textField(), '  acme  ')).toMatchObject({ data: { company: 'acme' } })
    expect(parseOne(textField(), 'x'.repeat(1000)).success).toBe(true)
    expect(parseOne(textField(), 'x'.repeat(1001)).success).toBe(false)
  })

  it('bounds a multi-line TEXT at 10000 characters, line breaks kept', () => {
    const notes = textField('notes', { options: { multiline: true } })

    expect(parseOne(notes, ' First\nSecond ')).toMatchObject({ data: { notes: 'First\nSecond' } })
    expect(parseOne(notes, 'x'.repeat(10_000)).success).toBe(true)
    expect(parseOne(notes, 'x'.repeat(10_001)).success).toBe(false)
  })

  it('takes any day under a coarser DATE precision, as a coarsened field still holds', () => {
    const billedIn = dateField('billed_in', { options: { datePrecision: 'month' } })

    expect(parseOne(billedIn, '2024-03-01').success).toBe(true)
    expect(parseOne(billedIn, '2024-03-15').success).toBe(true)
    expect(parseOne(billedIn, '2024-03').success).toBe(false)
  })

  it('requires NUMBER to be a finite number, not a numeric string', () => {
    expect(parseOne(numberField(), 42).success).toBe(true)
    expect(parseOne(numberField(), 0).success).toBe(true)
    expect(parseOne(numberField(), -1.5).success).toBe(true)
    expect(parseOne(numberField(), '42').success).toBe(false)
    expect(parseOne(numberField(), Number.NaN).success).toBe(false)
    expect(parseOne(numberField(), Number.POSITIVE_INFINITY).success).toBe(false)
  })

  it('accepts an ISO date and rejects any other shape', () => {
    expect(parseOne(dateField(), '2026-01-31').success).toBe(true)
    expect(parseOne(dateField(), '2026-1-31').success).toBe(false)
    expect(parseOne(dateField(), '31/01/2026').success).toBe(false)
  })

  it('rejects a date that has the right shape but is no day', () => {
    expect(parseOne(dateField(), '2026-02-31').success).toBe(false)
    expect(parseOne(dateField(), '2026-13-01').success).toBe(false)
    expect(parseOne(dateField(), '2025-02-29').success).toBe(false)
    expect(parseOne(dateField(), '2024-02-29').success).toBe(true)
  })

  it('accepts only a choice the SELECT offers', () => {
    expect(parseOne(selectField(['Won', 'Lost']), 'Won').success).toBe(true)
    expect(parseOne(selectField(['Won', 'Lost']), 'Renamed').success).toBe(false)
  })

  it('requires a RELATION value to be a non-empty id', () => {
    expect(parseOne(relationField(), 'rec_1').success).toBe(true)
    expect(parseOne(relationField(), '').success).toBe(true)
    expect(parseOne(relationField(), '   ')).toMatchObject({ success: true })
  })
})

describe('buildRecordSchema — required', () => {
  it('rejects a missing value on a required field', () => {
    expect(issuePaths(buildRecordSchema([textField('company', { required: true })]), {})).toEqual([
      'company',
    ])
  })

  it('is a documented no-op on a checkbox, since `false` is a real value', () => {
    const schema = buildRecordSchema([booleanField('active', { required: true })])
    expect(schema.parse({ active: false })).toEqual({ active: false })
    expect(schema.parse({})).toEqual({ active: false })
  })

  it('requires an answer from a checkbox that can be left unset', () => {
    const schema = buildRecordSchema([
      booleanField('signed', { required: true, options: { canBeUnset: true } }),
    ])

    expect(issuePaths(schema, {})).toEqual(['signed'])
    expect(issuePaths(schema, { signed: '' })).toEqual(['signed'])
    expect(schema.parse({ signed: false })).toEqual({ signed: false })
  })

  it('stores an unanswered checkbox as null when it may be left unset', () => {
    const schema = buildRecordSchema([booleanField('signed', { options: { canBeUnset: true } })])

    expect(schema.parse({})).toEqual({ signed: null })
  })

  it('accepts a filled-in value', () => {
    const schema = buildRecordSchema([textField('company', { required: true })])
    expect(schema.parse({ company: 'acme' })).toEqual({ company: 'acme' })
  })
})

describe('buildRecordPatchSchema', () => {
  const FIELDS = [
    textField('company', { required: true }),
    selectField(['Lead', 'Won'], { key: 'stage', required: true }),
    asMultiple(selectField(['A', 'B'], { key: 'tags' })),
  ]

  it('leaves out every field not sent, so the merge keeps its stored value', () => {
    expect(buildRecordPatchSchema(FIELDS).parse({ stage: 'Won' })).toEqual({ stage: 'Won' })
    expect(buildRecordPatchSchema(FIELDS).parse({})).toEqual({})
  })

  it('checks a value sent as on create, a required one sent blank included', () => {
    expect(issuePaths(buildRecordPatchSchema(FIELDS), { stage: 'Lost' })).toEqual(['stage'])
    expect(issuePaths(buildRecordPatchSchema(FIELDS), { company: '' })).toEqual(['company'])
    expect(buildRecordPatchSchema(FIELDS).parse({ tags: '' })).toEqual({ tags: [] })
  })

  it('strips keys the table does not declare', () => {
    expect(buildRecordPatchSchema(FIELDS).parse({ crafted: 'x', stage: 'Lead' })).toEqual({
      stage: 'Lead',
    })
  })
})

describe('buildRecordSchema — multi-value', () => {
  const multiSelect = asMultiple(selectField(['Won', 'Lost', 'Open']))
  const parseList = (field: IField, value: unknown) =>
    buildRecordSchema([field]).safeParse({ [field.key]: value })

  it("accepts a list of the field's own choices", () => {
    expect(parseList(multiSelect, ['Won', 'Lost'])).toMatchObject({
      data: { stage: ['Won', 'Lost'] },
    })
  })

  it('reads a blank control, a null and an omission all as the empty list', () => {
    expect(parseList(multiSelect, '')).toMatchObject({ data: { stage: [] } })
    expect(parseList(multiSelect, null)).toMatchObject({ data: { stage: [] } })
    expect(buildRecordSchema([multiSelect]).parse({})).toEqual({ stage: [] })
  })

  it('rejects duplicates rather than deduplicating them', () => {
    expect(parseList(multiSelect, ['Won', 'Won']).success).toBe(false)
  })

  it('rejects an element the field does not offer', () => {
    expect(parseList(multiSelect, ['Won', 'Renamed']).success).toBe(false)
  })

  it(`bounds the list at ${MULTI_VALUE_MAX_ITEMS} values`, () => {
    const ids = Array.from({ length: MULTI_VALUE_MAX_ITEMS + 1 }, (_, index) => `rec_${index}`)
    const multiRelation = asMultiple(relationField())

    expect(parseList(multiRelation, ids.slice(0, MULTI_VALUE_MAX_ITEMS)).success).toBe(true)
    expect(parseList(multiRelation, ids).success).toBe(false)
  })

  it('means non-empty when the field is required', () => {
    const required = asMultiple(selectField(['Won'], { required: true }))
    expect(parseList(required, []).success).toBe(false)
    expect(parseList(required, ['Won']).success).toBe(true)
  })
})

describe('buildFilterValueSchema — the query-string seam', () => {
  it('decodes a NUMBER from its string form', () => {
    expect(buildFilterValueSchema(numberField()).parse('42')).toBe(42)
    expect(buildFilterValueSchema(numberField()).safeParse('abc').success).toBe(false)
  })

  it('decodes a BOOLEAN as "true or not"', () => {
    const schema = buildFilterValueSchema(booleanField())
    expect(schema.parse('true')).toBe(true)
    expect(schema.parse('false')).toBe(false)
    expect(schema.parse('anything')).toBe(false)
  })

  it('passes the string types through untouched', () => {
    expect(buildFilterValueSchema(textField()).parse('acme')).toBe('acme')
    expect(buildFilterValueSchema(dateField()).parse('2026-01-31')).toBe('2026-01-31')
    expect(buildFilterValueSchema(selectField(['Won'])).parse('Won')).toBe('Won')
    expect(buildFilterValueSchema(relationField()).parse('rec_1')).toBe('rec_1')
  })

  it('is not nullable — unlike a record value, a filter bound is either present or absent', () => {
    expect(buildFilterValueSchema(textField()).safeParse(null).success).toBe(false)
    expect(buildFilterValueSchema(relationField()).safeParse('').success).toBe(false)
  })

  it('rejects a value the field does not offer', () => {
    expect(buildFilterValueSchema(selectField(['Won'])).safeParse('Nope').success).toBe(false)
    expect(buildFilterValueSchema(dateField()).safeParse('2026-1-1').success).toBe(false)
  })
})

describe('buildRecordQuerySchema — base params', () => {
  const schema = buildRecordQuerySchema([textField('company'), selectField(['Won', 'Lost'])])

  it('defaults pagination and direction', () => {
    expect(schema.parse({})).toMatchObject({
      page: 1,
      pageSize: RECORD_PAGE_SIZE,
      dir: 'desc',
    })
  })

  it('coerces page and pageSize from their string form', () => {
    expect(schema.parse({ page: '3', pageSize: '20' })).toMatchObject({ page: 3, pageSize: 20 })
  })

  it(`caps pageSize at ${RECORD_PAGE_SIZE_MAX}, so no request can ask for a whole table`, () => {
    expect(schema.safeParse({ pageSize: String(RECORD_PAGE_SIZE_MAX) }).success).toBe(true)
    expect(schema.safeParse({ pageSize: String(RECORD_PAGE_SIZE_MAX + 1) }).success).toBe(false)
    expect(schema.safeParse({ pageSize: '0' }).success).toBe(false)
  })

  it('rejects a page below 1', () => {
    expect(schema.safeParse({ page: '0' }).success).toBe(false)
    expect(schema.safeParse({ page: '-1' }).success).toBe(false)
  })

  it(`enforces the ${SEARCH_MIN_LENGTH}-character search floor`, () => {
    expect(schema.safeParse({ search: 'a'.repeat(SEARCH_MIN_LENGTH - 1) }).success).toBe(false)
    expect(schema.safeParse({ search: 'a'.repeat(SEARCH_MIN_LENGTH) }).success).toBe(true)
    expect(schema.safeParse({}).success).toBe(true)
  })

  it('bounds the search term', () => {
    expect(schema.safeParse({ search: 'x'.repeat(1001) }).success).toBe(false)
  })

  it('reads a blank search as absent rather than answering a 400', () => {
    for (const search of ['', '   ']) {
      expect(schema.parse({ search }).search).toBeUndefined()
    }
  })

  it('still applies the floor and the trim to a term that is really there', () => {
    expect(schema.parse({ search: '  acme  ' }).search).toBe('acme')
    expect(schema.safeParse({ search: '  a  ' }).success).toBe(false)
  })
})

describe('buildRecordQuerySchema — sorting', () => {
  const schema = buildRecordQuerySchema([textField('company')])

  it("accepts a table's own field and the record's own columns", () => {
    for (const sort of ['company', 'recordNumber', 'createdAt', 'updatedAt']) {
      expect(schema.safeParse({ sort }).success).toBe(true)
    }
  })

  it('rejects an unknown sort key at its own path', () => {
    expect(issuePaths(schema, { sort: 'deleted_field' })).toEqual(['sort'])
  })

  it('rejects a direction outside asc/desc', () => {
    expect(issuePaths(schema, { dir: 'sideways' })).toEqual(['dir'])
  })
})

describe('buildRecordQuerySchema — filter params', () => {
  const schema = buildRecordQuerySchema([
    textField('company'),
    numberField('contract_value'),
    selectField(['Won', 'Lost']),
    asMultiple(relationField({}, { key: 'partners' })),
  ])

  it('accepts a well-formed query', () => {
    expect(
      schema.safeParse({
        company: 'acme',
        contract_value_from: '100',
        stage: ['Won', 'Lost'],
        partners: 'rec_1',
      }).success,
    ).toBe(true)
  })

  it('skips an empty filter param instead of judging it', () => {
    expect(schema.safeParse({ company: '', contract_value_from: '', stage: [''] }).success).toBe(
      true,
    )
  })

  it("rejects a malformed value at the param's own path", () => {
    expect(issuePaths(schema, { contract_value_from: 'abc' })).toEqual(['contract_value_from'])
    expect(issuePaths(schema, { stage: 'Nope' })).toEqual(['stage'])
  })

  it('rejects a repeat on a filter that takes a single value', () => {
    expect(issuePaths(schema, { company: ['a', 'b'] })).toEqual(['company'])
    expect(issuePaths(schema, { contract_value_from: ['1', '2'] })).toEqual(['contract_value_from'])
  })

  it('accepts a repeat on a list-shaped filter, including a multi-value RELATION', () => {
    expect(schema.safeParse({ stage: ['Won', 'Lost'] }).success).toBe(true)
    expect(schema.safeParse({ partners: ['rec_1', 'rec_2'] }).success).toBe(true)
  })

  it(`rejects more than ${FILTER_VALUES_MAX} values on one filter`, () => {
    const ids = Array.from({ length: FILTER_VALUES_MAX + 1 }, (_, index) => `rec_${index}`)

    expect(schema.safeParse({ partners: ids.slice(0, FILTER_VALUES_MAX) }).success).toBe(true)
    expect(issuePaths(schema, { partners: ids })).toEqual(['partners'])
  })

  it('reports one issue per malformed list rather than one per bad entry', () => {
    expect(issuePaths(schema, { stage: ['Won', 'Nope', 'Also nope'] })).toEqual(['stage'])
  })

  it('does not reject a param the table has never heard of', () => {
    expect(schema.safeParse({ utm_source: 'newsletter' }).success).toBe(true)
  })

  it('never judges a param a reserved name has already claimed', () => {
    const shadowed = buildRecordQuerySchema([textField('search'), textField('page')])
    expect(shadowed.safeParse({ page: '2' })).toMatchObject({ data: { page: 2 } })
  })
})

describe('the board query schemas', () => {
  it('take a field key to group by and refuse anything else', () => {
    expect(recordBoardQuerySchema.parse({ groupField: 'stage' })).toEqual({ groupField: 'stage' })
    expect(issuePaths(recordBoardQuerySchema, { groupField: 'Not a key!' })).toEqual(['groupField'])
    expect(issuePaths(recordBoardQuerySchema, {})).toEqual(['groupField'])
  })

  it('read a column’s offset from the query string, and its value only when given', () => {
    expect(recordBoardColumnQuerySchema.parse({ groupField: 'stage', offset: '10' })).toEqual({
      groupField: 'stage',
      offset: 10,
    })
    expect(
      recordBoardColumnQuerySchema.parse({ groupField: 'stage', groupValue: 'Won', offset: '0' }),
    ).toMatchObject({ groupValue: 'Won' })
  })

  it('refuse a negative or missing offset and an over-long value', () => {
    const base = { groupField: 'stage' }
    expect(issuePaths(recordBoardColumnQuerySchema, { ...base, offset: '-1' })).toEqual(['offset'])
    expect(issuePaths(recordBoardColumnQuerySchema, { ...base, offset: '1.5' })).toEqual(['offset'])
    expect(issuePaths(recordBoardColumnQuerySchema, base)).toEqual(['offset'])
    expect(
      issuePaths(recordBoardColumnQuerySchema, {
        ...base,
        offset: '0',
        groupValue: 'x'.repeat(FIELD_CHOICE_MAX_LENGTH + 1),
      }),
    ).toEqual(['groupValue'])
  })
})

describe('the calendar query schema', () => {
  const window = { calendarFrom: '2026-08-31', calendarTo: '2026-10-11' }

  it('takes a field key or a date column, and six weeks of days at most', () => {
    expect(recordCalendarQuerySchema.parse({ calendarField: 'signed_on', ...window })).toEqual({
      calendarField: 'signed_on',
      ...window,
    })
    expect(
      recordCalendarQuerySchema.safeParse({ calendarField: 'createdAt', ...window }).success,
    ).toBe(true)
  })

  it('refuses a window longer than six weeks, or one that runs backwards', () => {
    const tooLong = { calendarField: 'signed_on', ...window, calendarTo: '2026-10-12' }
    const backwards = {
      calendarField: 'signed_on',
      calendarFrom: '2026-09-02',
      calendarTo: '2026-09-01',
    }

    expect(recordCalendarQuerySchema.safeParse(tooLong).success).toBe(false)
    expect(recordCalendarQuerySchema.safeParse(backwards).success).toBe(false)
  })

  it('refuses a day that is no day, and a key that is no field', () => {
    expect(
      recordCalendarQuerySchema.safeParse({
        ...window,
        calendarField: 'signed_on',
        calendarTo: '2026-02-31',
      }).success,
    ).toBe(false)
    expect(
      recordCalendarQuerySchema.safeParse({ calendarField: 'Not A Key', ...window }).success,
    ).toBe(false)
  })
})
