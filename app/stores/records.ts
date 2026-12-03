import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useRecordsApi } from '~/api/records'
import { useReferencedFilesStore } from '~/stores/referenced-files'
import { useReferencedUsersStore } from '~/stores/referenced-users'
import { useRelationsStore } from '~/stores/relations'
import { useTablesStore } from '~/stores/tables'
import type { TLoadStatus } from '~/types/load-status'
import { isStaleWrite } from '~/utils/api-error'
import { createLatestRequest } from '~/utils/latest-request'
import { DEFAULT_SORT_DIRECTION, DEFAULT_SORT_KEY } from '#shared/constants/filter'
import { RECORD_PAGE_SIZE } from '#shared/constants/record'
import type { IRecordResponse } from '#shared/types/api'
import type { IRecord, IRecordQueryState, TRecordData } from '#shared/types/record'

function isDefaultView(query: IRecordQueryState): boolean {
  return (
    Object.keys(query.filters).length === 0 &&
    query.search === '' &&
    query.sort.key === DEFAULT_SORT_KEY &&
    query.sort.direction === DEFAULT_SORT_DIRECTION
  )
}

export const useRecordsStore = defineStore('records', () => {
  const api = useRecordsApi()
  const relations = useRelationsStore()
  const referencedUsers = useReferencedUsersStore()
  const referencedFiles = useReferencedFilesStore()
  const tables = useTablesStore()

  const records = shallowRef<IRecord[]>([])
  const total = ref(0)
  const totalCapped = ref(false)
  const page = ref(1)
  const pageSize = ref(RECORD_PAGE_SIZE)
  const status = ref<TLoadStatus>('idle')
  // Returned although nothing outside reads them: only returned state is hydrated, and a client
  // copy left at '' makes the first refetch after SSR clear the rows
  const loadedWorkspaceAddress = ref('')
  const loadedTableAddress = ref('')

  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))

  const hasNextPage = computed(() => records.value.length === pageSize.value)

  /** Filters, sort and paging can each start a fetch before the last one answered. */
  const listRequest = createLatestRequest()

  async function fetchRecords(
    workspaceAddress: string,
    tableAddress: string,
    query: IRecordQueryState,
  ) {
    // Table 1 of one workspace is not table 1 of another, so both halves decide
    if (
      workspaceAddress !== loadedWorkspaceAddress.value ||
      tableAddress !== loadedTableAddress.value
    ) {
      clearState()
      relations.clearState()
      referencedUsers.clearState()
    }
    const { signal, isCurrent } = listRequest.start()
    status.value = 'loading'

    try {
      const response = await api.list(workspaceAddress, tableAddress, query, signal)
      if (!isCurrent()) return

      records.value = response.records
      total.value = response.total
      totalCapped.value = response.totalCapped
      page.value = response.page
      pageSize.value = response.pageSize
      loadedWorkspaceAddress.value = workspaceAddress
      loadedTableAddress.value = tableAddress
      relations.cacheLinkedRecords(response.linkedRecords)
      referencedUsers.cacheUsers(response.referencedUsers)
      referencedFiles.cacheFiles(response.referencedFiles, { workspaceAddress, tableAddress })
      status.value = 'ready'
    } catch (error) {
      if (!isCurrent()) return

      // A refetch runs from a watcher, where a rejection would be unhandled; the initial load still
      // throws, so `useAsyncData` can produce the 404
      status.value = 'failed'
      throw error
    }
  }

  /**
   * The list's write actions take its query, or `null` while another view is on screen: then no
   * list is refreshed, since that view reloads its own data. A create answers the page the list
   * should show, `null` without a list.
   */
  async function createRecord(
    workspaceAddress: string,
    tableAddress: string,
    data: TRecordData,
    query: IRecordQueryState | null,
  ): Promise<number | null> {
    const created = await api.create(workspaceAddress, tableAddress, data)
    tables.applyTableRow(created.table)
    if (query === null) return null

    const nextPage = isDefaultView(query) ? 1 : query.page
    if (nextPage === query.page) await fetchRecords(workspaceAddress, tableAddress, query)

    return nextPage
  }

  async function updateRecord(
    workspaceAddress: string,
    tableAddress: string,
    edited: Pick<IRecord, 'id' | 'updatedAt'>,
    data: TRecordData,
    query: IRecordQueryState | null,
  ) {
    let response: IRecordResponse
    try {
      response = await api.update(workspaceAddress, tableAddress, edited.id, data, edited.updatedAt)
    } catch (error) {
      // The list still holds the version that lost; refreshed, so reopening shows the one that won
      if (query !== null && isStaleWrite(error)) {
        void fetchRecords(workspaceAddress, tableAddress, { ...query, page: page.value }).catch(
          () => {},
        )
      }
      throw error
    }

    if (query === null) return

    if (!isDefaultView(query)) {
      await fetchRecords(workspaceAddress, tableAddress, { ...query, page: page.value })
      return
    }

    // On the id the server answered with: a numeric address would match no row
    records.value = records.value.map((record) =>
      record.id === response.record.id ? response.record : record,
    )
  }

  async function deleteRecord(
    workspaceAddress: string,
    tableAddress: string,
    recordAddress: string,
    query: IRecordQueryState | null,
  ) {
    const removed = await api.remove(workspaceAddress, tableAddress, recordAddress)
    tables.applyTableRow(removed.table)
    if (query === null) return

    const lastPage = Math.max(1, Math.ceil(Math.max(0, total.value - 1) / pageSize.value))
    const next = totalCapped.value ? page.value : Math.min(page.value, lastPage)
    await fetchRecords(workspaceAddress, tableAddress, { ...query, page: next })
  }

  function clearState() {
    records.value = []
    total.value = 0
    totalCapped.value = false
    page.value = 1
    pageSize.value = RECORD_PAGE_SIZE
  }

  return {
    records,
    total,
    totalCapped,
    page,
    pageSize,
    pageCount,
    hasNextPage,
    status,
    loadedWorkspaceAddress,
    loadedTableAddress,
    fetchRecords,
    createRecord,
    updateRecord,
    deleteRecord,
  }
})
