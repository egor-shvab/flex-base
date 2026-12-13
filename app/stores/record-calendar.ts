import { ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useRecordsApi } from '~/api/records'
import { useReferencedFilesStore } from '~/stores/referenced-files'
import { useReferencedUsersStore } from '~/stores/referenced-users'
import { useRelationsStore } from '~/stores/relations'
import type { TLoadStatus } from '~/types/load-status'
import { createLatestRequest } from '~/utils/latest-request'
import type { IField } from '#shared/types/field'
import type {
  IRecord,
  IRecordCalendar,
  IRecordCalendarDay,
  IRecordQueryState,
  IRecordReferences,
} from '#shared/types/record'
import type { IDayWindow } from '#shared/utils/calendar-day'
import { buildCalendarDayFilters } from '#shared/utils/table-view'

/** Where a calendar is read from: the table, and the field it dates records by. */
export interface ICalendarSource {
  workspaceAddress: string
  tableAddress: string
  dateFieldKey: string
}

/** What a calendar window leaves out, beside the days it shows. */
export type TCalendarCounts = Omit<IRecordCalendar, 'days' | keyof IRecordReferences>

/** Every record of one day, read a page at a time from the records list. */
export interface ICalendarDayList {
  date: string
  records: IRecord[]
  total: number
  totalCapped: boolean
  /** The last page read. */
  page: number
  /** `loading` while any page is asked for; the pages already read stay shown. */
  status: TLoadStatus
}

/**
 * The records page's month calendar. Like the records store, every action takes the query from the
 * caller, and never mirrors it.
 */
export const useRecordCalendarStore = defineStore('record-calendar', () => {
  const api = useRecordsApi()
  const relations = useRelationsStore()
  const referencedUsers = useReferencedUsersStore()
  const referencedFiles = useReferencedFilesStore()

  const days = shallowRef<IRecordCalendarDay[]>([])
  const counts = ref<TCalendarCounts | null>(null)
  const status = ref<TLoadStatus>('idle')
  // Returned so they hydrate: a client copy left blank would clear the calendar SSR drew
  const loadedWorkspaceAddress = ref('')
  const loadedTableAddress = ref('')
  const loadedDateFieldKey = ref('')
  const loadedWindowFrom = ref('')

  const dayList = shallowRef<ICalendarDayList | null>(null)

  /** Filters, search, the field and the month can each start a fetch before the last answered. */
  const calendarRequest = createLatestRequest()
  const dayRequest = createLatestRequest()

  function cacheReferences(source: ICalendarSource, references: IRecordReferences) {
    relations.cacheLinkedRecords(references.linkedRecords)
    referencedUsers.cacheUsers(references.referencedUsers)
    referencedFiles.cacheFiles(references.referencedFiles, source)
  }

  /** Never throws: a calendar that fails says so with a Retry, and the page around it still works. */
  async function fetchCalendar(
    source: ICalendarSource,
    query: IRecordQueryState,
    window: IDayWindow,
  ) {
    const { workspaceAddress, tableAddress, dateFieldKey } = source

    // Table 1 of one workspace is not table 1 of another, so both halves decide
    if (
      workspaceAddress !== loadedWorkspaceAddress.value ||
      tableAddress !== loadedTableAddress.value
    ) {
      clearState()
      relations.clearState()
      referencedUsers.clearState()
    } else if (
      dateFieldKey !== loadedDateFieldKey.value ||
      window.from !== loadedWindowFrom.value
    ) {
      // Another field's or month's days are not a stale view of these: they would sit on wrong dates
      clearState()
    }

    const { signal, isCurrent } = calendarRequest.start()
    status.value = 'loading'

    try {
      const response = await api.calendar(
        workspaceAddress,
        tableAddress,
        dateFieldKey,
        query,
        window,
        signal,
      )
      if (!isCurrent()) return

      // A day's pages were read against the days being replaced: after a write they miss or keep a record
      clearDayList()
      const { monthCount, outsideCount, outsideCapped, undatedCount, undatedCapped } = response
      days.value = response.days
      counts.value = { monthCount, outsideCount, outsideCapped, undatedCount, undatedCapped }
      loadedWorkspaceAddress.value = workspaceAddress
      loadedTableAddress.value = tableAddress
      loadedDateFieldKey.value = dateFieldKey
      loadedWindowFrom.value = window.from
      cacheReferences(source, response)
      status.value = 'ready'
    } catch {
      if (isCurrent()) status.value = 'failed'
    }
  }

  /**
   * A page of every record `dateField` puts on `date`, from the records list narrowed to that day
   * and ordered by the field, as the calendar orders a day. Page 1 starts the list afresh; a later
   * page adds to it, skipping a record already shown. A filter that leaves the day out asks nothing.
   * Never throws: the list's `status` says it failed.
   */
  async function fetchDay(
    source: ICalendarSource,
    query: IRecordQueryState,
    dateField: IField,
    date: string,
    page = 1,
  ) {
    const shown = page > 1 && dayList.value?.date === date ? dayList.value : null
    const filters = buildCalendarDayFilters(query.filters, dateField, date)
    const { signal, isCurrent } = dayRequest.start()

    if (!filters) {
      dayList.value = { date, records: [], total: 0, totalCapped: false, page: 1, status: 'ready' }
      return
    }

    dayList.value = shown
      ? { ...shown, status: 'loading' }
      : { date, records: [], total: 0, totalCapped: false, page: 0, status: 'loading' }

    try {
      const response = await api.list(
        source.workspaceAddress,
        source.tableAddress,
        { ...query, filters, page, sort: { key: dateField.key, direction: 'asc' } },
        signal,
      )
      if (!isCurrent()) return

      const shownIds = new Set(shown?.records.map((record) => record.id))
      dayList.value = {
        date,
        records: [
          ...(shown?.records ?? []),
          ...response.records.filter((record) => !shownIds.has(record.id)),
        ],
        total: response.total,
        totalCapped: response.totalCapped,
        page,
        status: 'ready',
      }
      cacheReferences(source, response)
    } catch {
      if (isCurrent() && dayList.value) dayList.value = { ...dayList.value, status: 'failed' }
    }
  }

  function clearDayList() {
    dayRequest.cancel()
    dayList.value = null
  }

  function clearState() {
    calendarRequest.cancel()
    days.value = []
    counts.value = null
    status.value = 'idle'
    loadedDateFieldKey.value = ''
    loadedWindowFrom.value = ''
    clearDayList()
  }

  return {
    days,
    counts,
    status,
    loadedWorkspaceAddress,
    loadedTableAddress,
    loadedDateFieldKey,
    loadedWindowFrom,
    dayList,
    fetchCalendar,
    fetchDay,
    clearDayList,
    clearState,
  }
})
