import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_SORT_DIRECTION, DEFAULT_SORT_KEY } from '#shared/constants/filter'
import type { IField } from '#shared/types/field'
import type { IRecordQueryState } from '#shared/types/record'
import { toAggregatesKey, useRecordAggregates } from '~/composables/useRecordAggregates'
import { useRecordAggregatesStore } from '~/stores/record-aggregates'
import { numberField, textField } from '~~/test/fixtures'

let requestCount = 0

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/1/records/aggregates', {
  method: 'GET',
  handler: () => {
    requestCount += 1
    return { recordCount: 3, results: {} }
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

const AMOUNT = numberField('amount', { aggregate: 'SUM' })

/** The watcher runs after a tick; its fetch answers after the next macrotask. */
async function settle() {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('toAggregatesKey', () => {
  it('is empty while no field shows an aggregate', () => {
    expect(toAggregatesKey([textField()], query({ search: 'acme' }))).toBe('')
  })

  it('ignores the page and the sort, which change no aggregate', () => {
    const first = toAggregatesKey([AMOUNT], query())
    const paged = toAggregatesKey(
      [AMOUNT],
      query({ page: 4, sort: { key: 'amount', direction: 'desc' } }),
    )

    expect(paged).toBe(first)
  })

  it('changes with the search, the filters and the aggregate', () => {
    const base = toAggregatesKey([AMOUNT], query())

    expect(toAggregatesKey([AMOUNT], query({ search: 'acme' }))).not.toBe(base)
    expect(
      toAggregatesKey([AMOUNT], query({ filters: { amount: { from: 1, to: null } } })),
    ).not.toBe(base)
    expect(toAggregatesKey([{ ...AMOUNT, aggregate: 'AVERAGE' }], query())).not.toBe(base)
  })
})

describe('useRecordAggregates', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    requestCount = 0
  })

  function setup(initialFields: IField[]) {
    const fields = ref(initialFields)
    const queryState = ref(query())
    const isEnabled = ref(true)
    const { loadAggregates } = useRecordAggregates({
      workspaceAddress: 'k3f9x2m8qa',
      tableAddress: '1',
      fields: () => fields.value,
      queryState: () => queryState.value,
      isEnabled: () => isEnabled.value,
    })
    return { fields, queryState, isEnabled, loadAggregates }
  }

  it('asks the server nothing while no field shows an aggregate', async () => {
    const { loadAggregates } = setup([textField()])

    await loadAggregates()

    expect(requestCount).toBe(0)
    expect(useRecordAggregatesStore().status).toBe('idle')
  })

  it('refetches for a new search but not for another page', async () => {
    const { queryState, loadAggregates } = setup([AMOUNT])
    await loadAggregates()
    expect(requestCount).toBe(1)

    queryState.value = query({ page: 2 })
    await settle()
    expect(requestCount).toBe(1)

    queryState.value = query({ page: 2, search: 'acme' })
    await settle()
    expect(requestCount).toBe(2)
  })

  it('clears the footer once the last aggregate is taken away', async () => {
    const { fields, loadAggregates } = setup([AMOUNT])
    await loadAggregates()

    fields.value = [{ ...AMOUNT, aggregate: null }]
    await settle()

    expect(useRecordAggregatesStore().aggregates).toBeNull()
  })

  it('refetches nothing by itself while another view is on screen', async () => {
    const { queryState, isEnabled, loadAggregates } = setup([AMOUNT])
    await loadAggregates()
    isEnabled.value = false

    queryState.value = query({ search: 'acme' })
    await settle()

    expect(requestCount).toBe(1)
  })
})
