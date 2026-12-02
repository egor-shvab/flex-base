import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, readBody } from 'h3'
import { createPinia, setActivePinia } from 'pinia'
import type { IField } from '#shared/types/field'
import { fieldInputSchema } from '#shared/validation/field'
import { useFieldsStore } from '~/stores/fields'
import { useTablesStore } from '~/stores/tables'
import { numberField, textField } from '~~/test/fixtures'

const WS = 'k3f9x2m8qa'

const COMPANY = textField('company', { name: 'Company' })
const TOTAL = numberField('total', { name: 'Total' })

let listing: IField[] = []
let created: IField = COMPANY
let updated: IField = COMPANY
let shouldFail = false

function buildTableRow(counts: { fields: number; records: number }) {
  return {
    id: 'tbl_1',
    name: 'Deals',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    _count: counts,
  }
}

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/tbl_1/fields', {
  method: 'GET',
  handler: () => {
    if (shouldFail) throw createError({ statusCode: 404, statusMessage: 'No such table' })
    return { fields: listing, readOnlyFieldIds: [TOTAL.id] }
  },
})

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/tbl_1/fields', {
  method: 'POST',
  handler: () => ({ field: created, table: buildTableRow({ fields: 3, records: 7 }) }),
})

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/tbl_1/fields/fld_company', {
  method: 'PATCH',
  handler: () => ({ field: updated }),
})

let sentAggregateBody: unknown = null

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/tbl_1/fields/fld_total/aggregate', {
  method: 'PUT',
  handler: async (event) => {
    sentAggregateBody = await readBody(event)
    return { field: { ...TOTAL, aggregate: 'SUM' } }
  },
})

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/tbl_1/fields/fld_company', {
  method: 'DELETE',
  handler: () => ({ ok: true, table: buildTableRow({ fields: 1, records: 7 }) }),
})

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables', {
  method: 'GET',
  handler: () => ({ tables: [buildTableRow({ fields: 2, records: 7 })] }),
})

async function loadedTables() {
  const tables = useTablesStore()
  await tables.fetchTables(WS)

  return tables
}

const INPUT = fieldInputSchema.parse({ name: 'Company', type: 'TEXT' })

describe('useFieldsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    listing = [COMPANY, TOTAL]
    created = textField('notes', { name: 'Notes' })
    updated = textField('company', { name: 'Renamed' })
    shouldFail = false
  })

  it('starts with no fields', () => {
    expect(useFieldsStore().fields).toEqual([])
  })

  it('replaces the list on fetch', async () => {
    const store = useFieldsStore()

    await store.fetchFields(WS, 'tbl_1')

    expect(store.fields).toEqual([COMPANY, TOTAL])
  })

  it('holds which fields the caller may only read, as the list says', async () => {
    const store = useFieldsStore()

    await store.fetchFields(WS, 'tbl_1')

    expect([...store.readOnlyFieldIds]).toEqual([TOTAL.id])
  })

  it('lets a failed fetch reject', async () => {
    shouldFail = true
    const store = useFieldsStore()

    await expect(store.fetchFields(WS, 'tbl_1')).rejects.toThrow()
  })

  it('appends a created field', async () => {
    const store = useFieldsStore()
    await store.fetchFields(WS, 'tbl_1')

    await store.createField(WS, 'tbl_1', INPUT)

    expect(store.fields).toHaveLength(3)
    expect(store.fields.at(-1)).toEqual(created)
  })

  it('swaps an updated field in place and leaves its neighbours alone', async () => {
    const store = useFieldsStore()
    await store.fetchFields(WS, 'tbl_1')

    await store.updateField(
      WS,
      'tbl_1',
      { id: 'fld_company', updatedAt: '2026-02-11T16:30:00.000Z' },
      INPUT,
    )

    expect(store.fields).toEqual([updated, TOTAL])
  })

  it('sets an aggregate and swaps the field the server answered in place', async () => {
    const store = useFieldsStore()
    await store.fetchFields(WS, 'tbl_1')

    await store.setFieldAggregate(WS, 'tbl_1', TOTAL.id, 'SUM')

    expect(sentAggregateBody).toEqual({ aggregate: 'SUM' })
    expect(store.fields).toEqual([COMPANY, { ...TOTAL, aggregate: 'SUM' }])
  })

  it('removes only the deleted field', async () => {
    const store = useFieldsStore()
    await store.fetchFields(WS, 'tbl_1')

    await store.deleteField(WS, 'tbl_1', 'fld_company')

    expect(store.fields).toEqual([TOTAL])
  })

  describe('the cached field count', () => {
    it('goes up on a create', async () => {
      const tables = await loadedTables()
      const store = useFieldsStore()

      await store.createField(WS, 'tbl_1', INPUT)

      expect(tables.tables[0]?._count).toEqual({ fields: 3, records: 7 })
    })

    it('goes down on a delete', async () => {
      const tables = await loadedTables()
      const store = useFieldsStore()

      await store.deleteField(WS, 'tbl_1', 'fld_company')

      expect(tables.tables[0]?._count).toEqual({ fields: 1, records: 7 })
    })

    it('does not move on an edit', async () => {
      const tables = await loadedTables()
      const store = useFieldsStore()

      await store.updateField(
        WS,
        'tbl_1',
        { id: 'fld_company', updatedAt: '2026-02-11T16:30:00.000Z' },
        INPUT,
      )

      expect(tables.tables[0]?._count).toEqual({ fields: 2, records: 7 })
    })
  })

  it.each([
    [
      'createField',
      (store: ReturnType<typeof useFieldsStore>) => store.createField(WS, 'tbl_1', INPUT),
    ],
    [
      'updateField',
      (store: ReturnType<typeof useFieldsStore>) =>
        store.updateField(
          WS,
          'tbl_1',
          { id: 'fld_company', updatedAt: '2026-02-11T16:30:00.000Z' },
          INPUT,
        ),
    ],
    [
      'deleteField',
      (store: ReturnType<typeof useFieldsStore>) => store.deleteField(WS, 'tbl_1', 'fld_company'),
    ],
  ])('replaces the array rather than mutating it in %s', async (_name, act) => {
    const store = useFieldsStore()
    await store.fetchFields(WS, 'tbl_1')
    const before = store.fields

    await act(store)

    expect(store.fields).not.toBe(before)
    expect(before).toEqual([COMPANY, TOTAL])
  })
})
