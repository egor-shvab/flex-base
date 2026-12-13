import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, getQuery } from 'h3'
import { createPinia, setActivePinia } from 'pinia'
import { useRecordCalendarStore, type ICalendarSource } from '~/stores/record-calendar'
import { useRelationsStore } from '~/stores/relations'
import { DEFAULT_SORT_DIRECTION, DEFAULT_SORT_KEY } from '#shared/constants/filter'
import type { IRecordCalendar, IRecordPage, IRecordQueryState } from '#shared/types/record'
import { toRecordQueryParams } from '#shared/utils/record-query'
import { dateField, record } from '~~/test/fixtures'

const WS = 'k3f9x2m8qa'
const QUERY: IRecordQueryState = {
  page: 3,
  sort: { key: DEFAULT_SORT_KEY, direction: DEFAULT_SORT_DIRECTION },
  filters: {},
  search: '',
}
const MAY = { from: '2026-04-27', to: '2026-06-07' }
const JUNE = { from: '2026-06-01', to: '2026-07-12' }
const SIGNED_ON = dateField('signed_on')

const ACME = record({ id: 'rec_1', number: 1 })
const GLOBEX = record({ id: 'rec_2', number: 2 })
const INITECH = record({ id: 'rec_3', number: 3 })

function source(tableAddress = 'tbl_1', dateFieldKey = 'signed_on'): ICalendarSource {
  return { workspaceAddress: WS, tableAddress, dateFieldKey }
}

function calendarOf(overrides: Partial<IRecordCalendar> = {}): IRecordCalendar {
  return {
    days: [{ date: '2026-05-12', count: 5, records: [ACME, GLOBEX] }],
    monthCount: 5,
    outsideCount: 7,
    outsideCapped: false,
    undatedCount: 2,
    undatedCapped: false,
    linkedRecords: {},
    referencedUsers: {},
    referencedFiles: {},
    ...overrides,
  }
}

function pageOf(records: IRecordPage['records'], overrides: Partial<IRecordPage> = {}) {
  return {
    records,
    total: 5,
    totalCapped: false,
    page: 1,
    pageSize: 50,
    linkedRecords: {},
    referencedUsers: {},
    referencedFiles: {},
    ...overrides,
  }
}

let calendarResponse: IRecordCalendar
let listResponse: IRecordPage
let shouldCalendarFail = false
let shouldListFail = false
let calendarQueries: Record<string, unknown>[] = []
let listQueries: Record<string, unknown>[] = []
/** A calendar request answers only when released, so a later one can overtake it. */
let heldCalendar: { release: () => void } | undefined
let shouldHoldCalendar = false

function hold(assign: (held: { release: () => void }) => void) {
  return new Promise<void>((resolve) => assign({ release: resolve }))
}

for (const tableId of ['tbl_1', 'tbl_2']) {
  registerEndpoint(`/api/workspaces/${WS}/tables/${tableId}/records/calendar`, {
    method: 'GET',
    handler: async (event) => {
      calendarQueries.push({ tableId, ...getQuery(event) })
      const answer = calendarResponse
      if (shouldHoldCalendar) {
        shouldHoldCalendar = false
        await hold((held) => (heldCalendar = held))
      }
      if (shouldCalendarFail) throw createError({ statusCode: 500, statusMessage: 'Down' })
      return answer
    },
  })
}

registerEndpoint(`/api/workspaces/${WS}/tables/tbl_1/records`, {
  method: 'GET',
  handler: (event) => {
    listQueries.push(getQuery(event))
    if (shouldListFail) throw createError({ statusCode: 500, statusMessage: 'Down' })
    return listResponse
  },
})

describe('useRecordCalendarStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    calendarResponse = calendarOf()
    listResponse = pageOf([ACME, GLOBEX, INITECH])
    shouldCalendarFail = false
    shouldListFail = false
    calendarQueries = []
    listQueries = []
    shouldHoldCalendar = false
    heldCalendar = undefined
  })

  describe('fetchCalendar', () => {
    it('asks for the field, the window and the view, never its page, and holds the counts', async () => {
      const store = useRecordCalendarStore()

      await store.fetchCalendar(source(), { ...QUERY, search: 'acme' }, MAY)

      expect(calendarQueries).toEqual([
        {
          tableId: 'tbl_1',
          calendarField: 'signed_on',
          calendarFrom: MAY.from,
          calendarTo: MAY.to,
          search: 'acme',
        },
      ])
      expect(store.status).toBe('ready')
      expect(store.days.map((day) => [day.date, day.count])).toEqual([['2026-05-12', 5]])
      expect(store.counts).toEqual({
        monthCount: 5,
        outsideCount: 7,
        outsideCapped: false,
        undatedCount: 2,
        undatedCapped: false,
      })
    })

    it('says so when the calendar does not load', async () => {
      const store = useRecordCalendarStore()
      shouldCalendarFail = true

      await store.fetchCalendar(source(), QUERY, MAY)

      expect(store.status).toBe('failed')
    })

    it('drops an answer a newer fetch overtook', async () => {
      const store = useRecordCalendarStore()
      shouldHoldCalendar = true
      const stale = store.fetchCalendar(source(), QUERY, MAY)
      await expect.poll(() => heldCalendar).toBeDefined()

      calendarResponse = calendarOf({
        days: [{ date: '2026-05-14', count: 1, records: [INITECH] }],
      })
      await store.fetchCalendar(source(), { ...QUERY, search: 'init' }, MAY)
      heldCalendar?.release()
      await stale

      expect(store.days.map((day) => day.date)).toEqual(['2026-05-14'])
    })

    it('clears the calendar and the linked records it cached on a switch to another table', async () => {
      const store = useRecordCalendarStore()
      const relations = useRelationsStore()
      calendarResponse = calendarOf({
        linkedRecords: { fld_owner: { rec_9: { number: 9, label: 'Initech' } } },
      })
      await store.fetchCalendar(source(), QUERY, MAY)
      expect(relations.linkedByField).toHaveProperty('fld_owner')

      shouldHoldCalendar = true
      const switching = store.fetchCalendar(source('tbl_2'), QUERY, MAY)

      expect(store.days).toEqual([])
      expect(store.counts).toBeNull()
      expect(relations.linkedByField).toEqual({})
      await expect.poll(() => heldCalendar).toBeDefined()
      heldCalendar?.release()
      await switching
    })

    it.each([
      ['another field', source('tbl_1', 'renewal'), MAY],
      ['another month', source(), JUNE],
    ])('clears the days of %s rather than showing them on wrong dates', async (_, next, window) => {
      const store = useRecordCalendarStore()
      await store.fetchCalendar(source(), QUERY, MAY)

      shouldHoldCalendar = true
      const switching = store.fetchCalendar(next, QUERY, window)

      expect(store.days).toEqual([])
      await expect.poll(() => heldCalendar).toBeDefined()
      heldCalendar?.release()
      await switching
      expect([store.loadedDateFieldKey, store.loadedWindowFrom]).toEqual([
        next.dateFieldKey,
        window.from,
      ])
    })

    it('keeps the days while the same month refetches, so a filter edit does not blank it', async () => {
      const store = useRecordCalendarStore()
      await store.fetchCalendar(source(), QUERY, MAY)

      shouldHoldCalendar = true
      const refetching = store.fetchCalendar(source(), { ...QUERY, search: 'glo' }, MAY)

      expect(store.days).toHaveLength(1)
      expect(store.status).toBe('loading')
      await expect.poll(() => heldCalendar).toBeDefined()
      heldCalendar?.release()
      await refetching
    })
  })

  describe('fetchDay', () => {
    it('reads the list narrowed to the day and ordered by the field', async () => {
      const store = useRecordCalendarStore()

      await store.fetchDay(source(), { ...QUERY, search: 'a' }, SIGNED_ON, '2026-05-12')

      expect(listQueries).toEqual([
        toRecordQueryParams({
          page: 1,
          search: 'a',
          sort: { key: 'signed_on', direction: 'asc' },
          filters: { signed_on: { from: '2026-05-12', to: '2026-05-12' } },
        }),
      ])
      expect(store.dayList).toMatchObject({
        date: '2026-05-12',
        total: 5,
        page: 1,
        status: 'ready',
      })
      expect(store.dayList?.records.map((r) => r.id)).toEqual(['rec_1', 'rec_2', 'rec_3'])
    })

    it('adds a later page to the one shown, skipping a record already there', async () => {
      const store = useRecordCalendarStore()
      await store.fetchDay(source(), QUERY, SIGNED_ON, '2026-05-12')
      listResponse = pageOf([INITECH, record({ id: 'rec_4', number: 4 })], { page: 2 })

      await store.fetchDay(source(), QUERY, SIGNED_ON, '2026-05-12', 2)

      expect(listQueries[1]).toMatchObject({ page: '2' })
      expect(store.dayList?.records.map((r) => r.id)).toEqual(['rec_1', 'rec_2', 'rec_3', 'rec_4'])
      expect(store.dayList?.page).toBe(2)
    })

    it('starts afresh on another day rather than adding to the last', async () => {
      const store = useRecordCalendarStore()
      await store.fetchDay(source(), QUERY, SIGNED_ON, '2026-05-12')
      listResponse = pageOf([INITECH])

      await store.fetchDay(source(), QUERY, SIGNED_ON, '2026-05-13', 2)

      expect(store.dayList?.records.map((r) => r.id)).toEqual(['rec_3'])
    })

    it('asks nothing when a filter on the field already leaves the day out', async () => {
      const store = useRecordCalendarStore()
      const query = {
        ...QUERY,
        filters: { signed_on: { from: '2026-06-01', to: null } },
      }

      await store.fetchDay(source(), query, SIGNED_ON, '2026-05-12')

      expect(listQueries).toEqual([])
      expect(store.dayList).toMatchObject({ records: [], total: 0, status: 'ready' })
    })

    it('keeps the rows read when a later page fails, and says so', async () => {
      const store = useRecordCalendarStore()
      await store.fetchDay(source(), QUERY, SIGNED_ON, '2026-05-12')
      shouldListFail = true

      await store.fetchDay(source(), QUERY, SIGNED_ON, '2026-05-12', 2)

      expect(store.dayList?.status).toBe('failed')
      expect(store.dayList?.records).toHaveLength(3)
    })

    it('is dropped with the calendar it belongs to', async () => {
      const store = useRecordCalendarStore()
      await store.fetchCalendar(source(), QUERY, MAY)
      await store.fetchDay(source(), QUERY, SIGNED_ON, '2026-05-12')

      await store.fetchCalendar(source(), QUERY, JUNE)

      expect(store.dayList).toBeNull()
    })

    it('is dropped when the same month answers again, as it does after a write', async () => {
      const store = useRecordCalendarStore()
      await store.fetchCalendar(source(), QUERY, MAY)
      await store.fetchDay(source(), QUERY, SIGNED_ON, '2026-05-12')

      await store.fetchCalendar(source(), QUERY, MAY)

      expect(store.dayList).toBeNull()
    })
  })
})
