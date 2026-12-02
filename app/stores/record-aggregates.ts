import { ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useRecordsApi } from '~/api/records'
import type { TLoadStatus } from '~/types/load-status'
import { createLatestRequest } from '~/utils/latest-request'
import type { IRecordAggregates, IRecordQueryState } from '#shared/types/record'

/** The table footer: what each field's aggregate comes to over the records a view matches. */
export const useRecordAggregatesStore = defineStore('record-aggregates', () => {
  const api = useRecordsApi()

  const aggregates = shallowRef<IRecordAggregates | null>(null)
  const status = ref<TLoadStatus>('idle')

  const aggregatesRequest = createLatestRequest()

  /** Never throws: a footer that fails says so in its own cells, and the rows still show. */
  async function fetchAggregates(
    workspaceAddress: string,
    tableAddress: string,
    query: IRecordQueryState,
  ) {
    const { signal, isCurrent } = aggregatesRequest.start()
    status.value = 'loading'

    try {
      const response = await api.aggregates(workspaceAddress, tableAddress, query, signal)
      if (!isCurrent()) return

      aggregates.value = response
      status.value = 'ready'
    } catch {
      if (isCurrent()) status.value = 'failed'
    }
  }

  function clearState() {
    aggregatesRequest.cancel()
    aggregates.value = null
    status.value = 'idle'
  }

  return { aggregates, status, fetchAggregates, clearState }
})
