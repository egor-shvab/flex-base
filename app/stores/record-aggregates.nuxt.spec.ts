import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, getQuery } from 'h3'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_SORT_DIRECTION, DEFAULT_SORT_KEY } from '#shared/constants/filter'
import type { IRecordAggregates, IRecordQueryState } from '#shared/types/record'
import { useRecordAggregatesStore } from '~/stores/record-aggregates'

const WS = 'k3f9x2m8qa'

const AGGREGATES: IRecordAggregates = {
  recordCount: 12,
  results: { amount: { aggregate: 'SUM', value: 300 } },
}

let shouldFail = false
let sentQuery: Record<string, unknown> = {}

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/1/records/aggregates', {
  method: 'GET',
  handler: (event) => {
    sentQuery = getQuery(event)
    if (shouldFail) throw createError({ statusCode: 500, statusMessage: 'Boom' })
    return AGGREGATES
  },
})

function query(overrides: Partial<IRecordQueryState> = {}): IRecordQueryState {
  return {
    page: 1,
    sort: { key: DEFAULT_SORT_KEY, direction: DEFAULT_SORT_DIRECTION },
    filters: {},
    search: '',
    ...overrides,
  }
}

describe('useRecordAggregatesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    shouldFail = false
    sentQuery = {}
  })

  it('starts idle, holding nothing', () => {
    const store = useRecordAggregatesStore()

    expect(store.status).toBe('idle')
    expect(store.aggregates).toBeNull()
  })

  it('holds the footer for the view it was asked about', async () => {
    const store = useRecordAggregatesStore()

    await store.fetchAggregates(WS, '1', query({ search: 'acme' }))

    expect(sentQuery).toMatchObject({ search: 'acme' })
    expect(store.aggregates).toEqual(AGGREGATES)
    expect(store.status).toBe('ready')
  })

  it('says it failed without throwing, so the rows above still show', async () => {
    shouldFail = true
    const store = useRecordAggregatesStore()

    await expect(store.fetchAggregates(WS, '1', query())).resolves.toBeUndefined()

    expect(store.status).toBe('failed')
  })

  it('clears what it held', async () => {
    const store = useRecordAggregatesStore()
    await store.fetchAggregates(WS, '1', query())

    store.clearState()

    expect(store.aggregates).toBeNull()
    expect(store.status).toBe('idle')
  })
})
