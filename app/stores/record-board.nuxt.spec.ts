import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, getQuery } from 'h3'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_SORT_DIRECTION, DEFAULT_SORT_KEY } from '#shared/constants/filter'
import type { IRecordBoard, IRecordBoardSlice, IRecordQueryState } from '#shared/types/record'
import { useRecordBoardStore, type IBoardSource } from '~/stores/record-board'
import { useRelationsStore } from '~/stores/relations'
import { record } from '~~/test/fixtures'

const WS = 'k3f9x2m8qa'
const QUERY: IRecordQueryState = {
  page: 3,
  sort: { key: DEFAULT_SORT_KEY, direction: DEFAULT_SORT_DIRECTION },
  filters: {},
  search: '',
}

const ACME = record({ id: 'rec_1', number: 1 })
const GLOBEX = record({ id: 'rec_2', number: 2 })
const INITECH = record({ id: 'rec_3', number: 3 })

function source(tableAddress = 'tbl_1', groupFieldKey = 'stage'): IBoardSource {
  return { workspaceAddress: WS, tableAddress, groupFieldKey }
}

function boardOf(columns: IRecordBoard['columns'], overrides: Partial<IRecordBoard> = {}) {
  return { columns, linkedRecords: {}, referencedUsers: {}, referencedFiles: {}, ...overrides }
}

let boardResponse: IRecordBoard
let sliceResponse: IRecordBoardSlice
let shouldBoardFail = false
let shouldSliceFail = false
let boardQueries: Record<string, unknown>[] = []
let sliceQueries: Record<string, unknown>[] = []
/** A board request answers only when released, so a later one can overtake it. */
let heldBoard: { release: () => void } | undefined
let shouldHoldBoard = false
let heldSlice: { release: () => void } | undefined
let shouldHoldSlice = false

function hold(assign: (held: { release: () => void }) => void) {
  return new Promise<void>((resolve) => assign({ release: resolve }))
}

for (const tableId of ['tbl_1', 'tbl_2']) {
  registerEndpoint(`/api/workspaces/${WS}/tables/${tableId}/records/board`, {
    method: 'GET',
    handler: async (event) => {
      boardQueries.push({ tableId, ...getQuery(event) })
      const answer = boardResponse
      if (shouldHoldBoard) {
        shouldHoldBoard = false
        await hold((held) => (heldBoard = held))
      }
      if (shouldBoardFail) throw createError({ statusCode: 500, statusMessage: 'Down' })
      return answer
    },
  })
  registerEndpoint(`/api/workspaces/${WS}/tables/${tableId}/records/board-column`, {
    method: 'GET',
    handler: async (event) => {
      sliceQueries.push(getQuery(event))
      if (shouldHoldSlice) {
        shouldHoldSlice = false
        await hold((held) => (heldSlice = held))
      }
      if (shouldSliceFail) throw createError({ statusCode: 500, statusMessage: 'Down' })
      return sliceResponse
    },
  })
}

describe('useRecordBoardStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    boardResponse = boardOf([
      { value: null, count: 0, records: [] },
      { value: 'Won', count: 12, records: [ACME, GLOBEX] },
    ])
    sliceResponse = { records: [], linkedRecords: {}, referencedUsers: {}, referencedFiles: {} }
    shouldBoardFail = false
    shouldSliceFail = false
    boardQueries = []
    sliceQueries = []
    shouldHoldBoard = false
    shouldHoldSlice = false
    heldBoard = undefined
    heldSlice = undefined
  })

  it('asks for the field and the view, never its page, and holds every column', async () => {
    const store = useRecordBoardStore()

    await store.fetchBoard(source(), { ...QUERY, search: 'acme' })

    expect(boardQueries).toEqual([{ tableId: 'tbl_1', groupField: 'stage', search: 'acme' }])
    expect(store.status).toBe('ready')
    expect(store.columns.map((column) => [column.value, column.count])).toEqual([
      [null, 0],
      ['Won', 12],
    ])
  })

  it('says so when the board does not load', async () => {
    const store = useRecordBoardStore()
    shouldBoardFail = true

    await store.fetchBoard(source(), QUERY)

    expect(store.status).toBe('failed')
  })

  it('drops an answer a newer fetch overtook', async () => {
    const store = useRecordBoardStore()
    shouldHoldBoard = true
    const stale = store.fetchBoard(source(), QUERY)
    await expect.poll(() => heldBoard).toBeDefined()

    boardResponse = boardOf([{ value: 'Won', count: 1, records: [INITECH] }])
    await store.fetchBoard(source(), { ...QUERY, search: 'init' })
    heldBoard?.release()
    await stale

    expect(store.columns.map((column) => column.records.map((r) => r.id))).toEqual([['rec_3']])
  })

  it('appends a column’s next cards from where it stands, skipping any already shown', async () => {
    const store = useRecordBoardStore()
    await store.fetchBoard(source(), QUERY)
    sliceResponse = { ...sliceResponse, records: [GLOBEX, INITECH] }

    await store.loadMoreColumn(source(), QUERY, 'Won')

    expect(sliceQueries).toEqual([{ groupField: 'stage', groupValue: 'Won', offset: '2' }])
    expect(store.columns[1]?.records.map((r) => r.id)).toEqual(['rec_1', 'rec_2', 'rec_3'])
    expect(store.columns[1]?.moreStatus).toBe('ready')
  })

  it('asks for «No {field}» with no group value at all', async () => {
    const store = useRecordBoardStore()
    await store.fetchBoard(source(), QUERY)

    await store.loadMoreColumn(source(), QUERY, null)

    expect(sliceQueries[0]).toEqual({ groupField: 'stage', offset: '0' })
  })

  it('marks only that column failed when its next cards do not load', async () => {
    const store = useRecordBoardStore()
    await store.fetchBoard(source(), QUERY)
    shouldSliceFail = true

    await store.loadMoreColumn(source(), QUERY, 'Won')

    expect(store.columns.map((column) => column.moreStatus)).toEqual(['idle', 'failed'])
    expect(store.status).toBe('ready')
  })

  it('drops next cards that answer after the board was fetched again', async () => {
    const store = useRecordBoardStore()
    await store.fetchBoard(source(), QUERY)
    shouldHoldSlice = true
    sliceResponse = { ...sliceResponse, records: [INITECH] }
    const late = store.loadMoreColumn(source(), QUERY, 'Won')
    await expect.poll(() => heldSlice).toBeDefined()

    await store.fetchBoard(source(), QUERY)
    heldSlice?.release()
    await late

    expect(store.columns[1]?.records.map((r) => r.id)).toEqual(['rec_1', 'rec_2'])
  })

  it('clears the board and the linked records it cached on a switch to another table', async () => {
    const store = useRecordBoardStore()
    const relations = useRelationsStore()
    boardResponse = boardOf(boardResponse.columns, {
      linkedRecords: { fld_owner: { rec_9: { number: 9, label: 'Initech' } } },
    })
    await store.fetchBoard(source(), QUERY)
    expect(relations.linkedByField).toHaveProperty('fld_owner')

    shouldHoldBoard = true
    const switching = store.fetchBoard(source('tbl_2'), QUERY)

    expect(store.columns).toEqual([])
    expect(store.status).toBe('loading')
    expect(relations.linkedByField).toEqual({})
    await expect.poll(() => heldBoard).toBeDefined()
    heldBoard?.release()
    await switching
  })

  it('clears the columns of another field rather than showing them while it loads', async () => {
    const store = useRecordBoardStore()
    await store.fetchBoard(source(), QUERY)

    shouldHoldBoard = true
    const switching = store.fetchBoard(source('tbl_1', 'tier'), QUERY)

    expect(store.columns).toEqual([])
    await expect.poll(() => heldBoard).toBeDefined()
    heldBoard?.release()
    await switching
    expect(store.loadedGroupFieldKey).toBe('tier')
  })

  it('keeps the columns while the same board refetches, so a filter edit does not blank it', async () => {
    const store = useRecordBoardStore()
    await store.fetchBoard(source(), QUERY)

    shouldHoldBoard = true
    const refetching = store.fetchBoard(source(), { ...QUERY, search: 'glo' })

    expect(store.columns).toHaveLength(2)
    await expect.poll(() => heldBoard).toBeDefined()
    heldBoard?.release()
    await refetching
  })
})
