import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '#server/db/prisma'
import { FieldService } from '#server/services/fields'
import { RecordService } from '#server/services/records'
import type { IField } from '#shared/types/field'
import type { IRecordQuery } from '#shared/types/record'
import { fieldInputSchema } from '#shared/validation/field'
import { createFields, createRecords, createTable, createUser } from '~~/test/integration/seed'
import { buildRecordActor, buildTableAccess, FULL_RECORD_ACTOR } from '~~/test/membership'

let userId: string
let tableId: string
let fields: IField[]

const view = (overrides: Partial<Pick<IRecordQuery, 'filters' | 'search'>> = {}) => ({
  filters: {},
  search: '',
  ...overrides,
})

beforeEach(async () => {
  const user = await createUser()
  userId = user.id
  tableId = (await createTable(user.workspace.id)).id
  fields = await createFields(tableId, [
    { key: 'company', type: 'TEXT', aggregate: 'UNIQUE' },
    { key: 'amount', type: 'NUMBER', aggregate: 'SUM' },
    { key: 'score', type: 'RATING', aggregate: 'AVERAGE' },
    { key: 'signed_on', type: 'DATE', aggregate: 'RANGE' },
    { key: 'notes', type: 'TEXT', aggregate: 'EMPTY' },
    { key: 'tags', type: 'SELECT', options: { multiple: true }, aggregate: 'FILLED' },
  ])
})

describe('the footer’s aggregates, run', () => {
  it('computes each over every matching row in one statement', async () => {
    await createRecords(tableId, [
      {
        company: 'Acme',
        amount: 100,
        score: 4,
        signed_on: '2025-03-01',
        notes: 'x',
        tags: ['a'],
      },
      { company: 'Acme', amount: 250.5, score: 2, signed_on: '2024-01-15', notes: '', tags: [] },
      { company: 'Beta', amount: '12', signed_on: '2026-07-30', tags: 'legacy' },
      {},
    ])

    const result = await RecordService.listFieldAggregates(
      tableId,
      fields,
      view(),
      FULL_RECORD_ACTOR,
    )

    expect(result).toEqual({
      recordCount: 4,
      results: {
        company: { aggregate: 'UNIQUE', count: 2 },
        // A number stored as text is not a number: it adds nothing, as it filters as nothing
        amount: { aggregate: 'SUM', value: 350.5 },
        score: { aggregate: 'AVERAGE', value: 3, count: 2 },
        signed_on: { aggregate: 'RANGE', min: '2024-01-15', max: '2026-07-30' },
        notes: { aggregate: 'EMPTY', count: 3 },
        // An empty list is blank; a scalar left from before the widening still counts
        tags: { aggregate: 'FILLED', count: 2 },
      },
    })
  })

  it('narrows with the view, and reads no rows as no value, never zero', async () => {
    await createRecords(tableId, [{ company: 'Acme', amount: 100 }])

    const result = await RecordService.listFieldAggregates(
      tableId,
      fields,
      view({ search: 'nobody' }),
      FULL_RECORD_ACTOR,
    )

    expect(result.recordCount).toBe(0)
    expect(result.results.amount).toEqual({ aggregate: 'SUM', value: null })
    expect(result.results.signed_on).toEqual({ aggregate: 'RANGE', min: null, max: null })
    expect(result.results.company).toEqual({ aggregate: 'UNIQUE', count: 0 })
  })

  it('counts only the caller’s own records under an `OWN` scope', async () => {
    const other = await createUser()
    const reader = buildRecordActor(other.id, buildTableAccess({ readScope: 'OWN' }))
    await RecordService.createRecord(tableId, fields, { amount: 5 }, buildRecordActor(userId))
    await RecordService.createRecord(tableId, fields, { amount: 7 }, reader)

    const result = await RecordService.listFieldAggregates(tableId, fields, view(), reader)

    expect(result.recordCount).toBe(1)
    expect(result.results.amount).toEqual({ aggregate: 'SUM', value: 7 })
  })
})

describe('setting a field’s aggregate', () => {
  it('stores it without moving the version an open edit form holds', async () => {
    const amount = fields.find((field) => field.key === 'amount') as IField
    const before = await prisma.field.findUniqueOrThrow({ where: { id: amount.id } })

    const saved = await FieldService.setFieldAggregate(tableId, amount.id, 'AVERAGE')
    const after = await prisma.field.findUniqueOrThrow({ where: { id: amount.id } })

    expect(after.aggregate).toBe('AVERAGE')
    expect(after.updatedAt).toEqual(before.updatedAt)
    expect(saved.updatedAt).toBe(before.updatedAt.toISOString())
  })

  it('is cleared by widening the field to a list that does not offer it', async () => {
    const [stage] = await createFields(tableId, [
      {
        key: 'stage',
        type: 'SELECT',
        options: { choices: [{ value: 'Won', color: 'gray' }] },
        aggregate: 'UNIQUE',
      },
    ])

    const saved = await FieldService.updateField(
      tableId,
      stage!.id,
      fieldInputSchema.parse({
        name: 'stage',
        type: 'SELECT',
        choices: [{ value: 'Won' }],
        multiple: true,
      }),
    )

    expect(saved.aggregate).toBeNull()
  })
})
