import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, getQuery, readBody } from 'h3'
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

interface IPatchSeen {
  recordId: string
  body: unknown
  ifMatch: string | undefined
}

let patches: IPatchSeen[] = []
let patchFailure: { statusCode: number; statusMessage: string } | null = null
let heldPatch: { release: () => void } | undefined
let shouldHoldPatch = false

for (const recordId of ['rec_1', 'rec_2']) {
  registerEndpoint(`/api/workspaces/${WS}/tables/tbl_1/records/${recordId}`, {
    method: 'PATCH',
    handler: async (event) => {
      const body = await readBody<Record<string, unknown>>(event)
      patches.push({
        recordId,
        body,
        ifMatch:
          new Headers(event.node.req.headers as Record<string, string>).get('if-match') ??
          undefined,
      })
      if (shouldHoldPatch) {
        shouldHoldPatch = false
        await hold((held) => (heldPatch = held))
      }
      if (patchFailure) throw createError(patchFailure)
      return {
        record: record({
          id: recordId,
          number: recordId === 'rec_1' ? 1 : 2,
          data: body as Record<string, string>,
          updatedAt: '2026-03-01T00:00:00.000Z',
        }),
      }
    },
  })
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
    patches = []
    patchFailure = null
    shouldHoldPatch = false
    heldPatch = undefined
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

  describe('moving a card', () => {
    const cards = (store: ReturnType<typeof useRecordBoardStore>) =>
      store.columns.map((column) => [
        column.value,
        column.count,
        column.records.map((card) => card.id),
      ])

    it('moves it at once, heading its new column, and sends only the grouping value', async () => {
      const store = useRecordBoardStore()
      await store.fetchBoard(source(), QUERY)
      shouldHoldPatch = true

      const moving = store.moveRecord(source(), QUERY, 'rec_1', null)

      expect(cards(store)).toEqual([
        [null, 1, ['rec_1']],
        ['Won', 11, ['rec_2']],
      ])
      expect(store.columns[0]!.records[0]!.data.stage).toBeNull()
      await expect.poll(() => heldPatch).toBeDefined()
      heldPatch?.release()

      expect(await moving).toBe(true)
      expect(patches).toEqual([
        { recordId: 'rec_1', body: { stage: null }, ifMatch: `"${ACME.updatedAt}"` },
      ])
      expect(store.columns[0]!.records[0]!.updatedAt).toBe('2026-03-01T00:00:00.000Z')
      expect(boardQueries).toHaveLength(1)
    })

    it('puts a refused card back where it was, says why, and reads the board again', async () => {
      const store = useRecordBoardStore()
      await store.fetchBoard(source(), QUERY)
      patchFailure = { statusCode: 412, statusMessage: 'Someone else changed this record.' }

      expect(await store.moveRecord(source(), QUERY, 'rec_2', null)).toBe(false)

      expect(cards(store)).toEqual([
        [null, 0, []],
        ['Won', 12, ['rec_1', 'rec_2']],
      ])
      expect(store.moveFailure).toEqual({
        recordNumber: 2,
        message: 'Someone else changed this record.',
      })
      await expect.poll(() => boardQueries).toHaveLength(2)
    })

    it('asks a column’s next cards from the ones it read, not the ones moved in', async () => {
      const store = useRecordBoardStore()
      await store.fetchBoard(source(), QUERY)
      await store.moveRecord(source(), QUERY, 'rec_1', null)
      await store.moveRecord(source(), QUERY, 'rec_1', 'Won')
      sliceResponse = { ...sliceResponse, records: [ACME, INITECH] }

      await store.loadMoreColumn(source(), QUERY, 'Won')
      await store.loadMoreColumn(source(), QUERY, 'Won')

      expect(sliceQueries.map((query) => query.offset)).toEqual(['1', '3'])
      expect(store.columns[1]?.records.map((r) => r.id)).toEqual(['rec_1', 'rec_2', 'rec_3'])
    })

    it('asks a page again when a card it read moves out while the page loads', async () => {
      const store = useRecordBoardStore()
      await store.fetchBoard(source(), QUERY)
      shouldHoldSlice = true
      sliceResponse = { ...sliceResponse, records: [INITECH] }
      const loading = store.loadMoreColumn(source(), QUERY, 'Won')
      await expect.poll(() => heldSlice).toBeDefined()

      await store.moveRecord(source(), QUERY, 'rec_1', null)
      heldSlice?.release()
      await loading

      expect(sliceQueries.map((query) => query.offset)).toEqual(['2', '1'])
      expect(store.columns[1]?.records.map((r) => r.id)).toEqual(['rec_2', 'rec_3'])
      expect(store.columns[1]?.moreStatus).toBe('ready')
    })

    it('counts a refused card as read again once it goes back', async () => {
      const store = useRecordBoardStore()
      await store.fetchBoard(source(), QUERY)
      shouldHoldBoard = true
      patchFailure = { statusCode: 403, statusMessage: 'No' }
      await store.moveRecord(source(), QUERY, 'rec_2', null)

      await store.loadMoreColumn(source(), QUERY, 'Won')

      expect(sliceQueries[0]?.offset).toBe('2')
      await expect.poll(() => heldBoard).toBeDefined()
      heldBoard?.release()
    })

    it('starts the next move without the last one’s failure', async () => {
      const store = useRecordBoardStore()
      await store.fetchBoard(source(), QUERY)
      patchFailure = { statusCode: 403, statusMessage: 'No' }
      await store.moveRecord(source(), QUERY, 'rec_1', null)
      patchFailure = null

      await store.moveRecord(source(), QUERY, 'rec_2', null)

      expect(store.moveFailure).toBeNull()
    })

    it('ignores a card already in the column, unknown, or still moving', async () => {
      const store = useRecordBoardStore()
      await store.fetchBoard(source(), QUERY)

      expect(await store.moveRecord(source(), QUERY, 'rec_1', 'Won')).toBe(false)
      expect(await store.moveRecord(source(), QUERY, 'rec_404', null)).toBe(false)

      shouldHoldPatch = true
      const first = store.moveRecord(source(), QUERY, 'rec_1', null)
      expect(await store.moveRecord(source(), QUERY, 'rec_1', 'Won')).toBe(false)
      await expect.poll(() => heldPatch).toBeDefined()
      heldPatch?.release()
      await first

      expect(patches).toHaveLength(1)
    })
  })
})
