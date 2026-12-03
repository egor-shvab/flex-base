import { ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useRecordsApi } from '~/api/records'
import { useReferencedFilesStore } from '~/stores/referenced-files'
import { useReferencedUsersStore } from '~/stores/referenced-users'
import { useRelationsStore } from '~/stores/relations'
import type { TLoadStatus } from '~/types/load-status'
import { createLatestRequest } from '~/utils/latest-request'
import type { IRecordBoardColumn, IRecordQueryState, IRecordReferences } from '#shared/types/record'

export interface IBoardColumnState extends IRecordBoardColumn {
  /** This column's «Load more»: `idle` until asked, `failed` until asked again. */
  moreStatus: TLoadStatus
}

/** Where a board is read from: the table, and the field it groups by. */
export interface IBoardSource {
  workspaceAddress: string
  tableAddress: string
  groupFieldKey: string
}

/**
 * The records page's board. Like the records store, every action takes the query from the caller,
 * and never mirrors it.
 */
export const useRecordBoardStore = defineStore('record-board', () => {
  const api = useRecordsApi()
  const relations = useRelationsStore()
  const referencedUsers = useReferencedUsersStore()
  const referencedFiles = useReferencedFilesStore()

  const columns = shallowRef<IBoardColumnState[]>([])
  const status = ref<TLoadStatus>('idle')
  // Returned so they hydrate: a client copy left blank would clear the board SSR drew
  const loadedWorkspaceAddress = ref('')
  const loadedTableAddress = ref('')
  const loadedGroupFieldKey = ref('')

  /** Filters, search and the field can each start a fetch before the last one answered. */
  const boardRequest = createLatestRequest()
  /**
   * Bumped whenever the columns are replaced: a «Load more» answering for columns since replaced
   * would append to a board it was not asked for.
   */
  let boardVersion = 0

  function cacheReferences(source: IBoardSource, references: IRecordReferences) {
    relations.cacheLinkedRecords(references.linkedRecords)
    referencedUsers.cacheUsers(references.referencedUsers)
    referencedFiles.cacheFiles(references.referencedFiles, source)
  }

  /** Never throws: a board that fails says so with a Retry, and the page around it still works. */
  async function fetchBoard(source: IBoardSource, query: IRecordQueryState) {
    const { workspaceAddress, tableAddress, groupFieldKey } = source

    // Table 1 of one workspace is not table 1 of another, so both halves decide
    if (
      workspaceAddress !== loadedWorkspaceAddress.value ||
      tableAddress !== loadedTableAddress.value
    ) {
      clearState()
      relations.clearState()
      referencedUsers.clearState()
    } else if (groupFieldKey !== loadedGroupFieldKey.value) {
      // Another field's columns are not a stale view of these: they would show the wrong board
      clearState()
    }

    const { signal, isCurrent } = boardRequest.start()
    status.value = 'loading'

    try {
      const response = await api.board(workspaceAddress, tableAddress, groupFieldKey, query, signal)
      if (!isCurrent()) return

      boardVersion += 1
      columns.value = response.columns.map((column) => ({ ...column, moreStatus: 'idle' }))
      loadedWorkspaceAddress.value = workspaceAddress
      loadedTableAddress.value = tableAddress
      loadedGroupFieldKey.value = groupFieldKey
      cacheReferences(source, response)
      status.value = 'ready'
    } catch {
      if (isCurrent()) status.value = 'failed'
    }
  }

  function setColumn(
    value: string | null,
    change: (column: IBoardColumnState) => IBoardColumnState,
  ) {
    columns.value = columns.value.map((column) =>
      column.value === value ? change(column) : column,
    )
  }

  /**
   * The column's next cards after the ones it shows. A record already shown — moved into the
   * column, or shifted by a delete since — is skipped rather than shown twice.
   */
  async function loadMoreColumn(
    source: IBoardSource,
    query: IRecordQueryState,
    value: string | null,
  ) {
    const column = columns.value.find((candidate) => candidate.value === value)
    if (!column || column.moreStatus === 'loading') return

    const version = boardVersion
    setColumn(value, (current) => ({ ...current, moreStatus: 'loading' }))

    try {
      const response = await api.boardColumn(
        source.workspaceAddress,
        source.tableAddress,
        source.groupFieldKey,
        query,
        { value, offset: column.records.length },
      )
      if (version !== boardVersion) return

      setColumn(value, (current) => {
        const shownIds = new Set(current.records.map((record) => record.id))
        const added = response.records.filter((record) => !shownIds.has(record.id))
        return { ...current, records: [...current.records, ...added], moreStatus: 'ready' }
      })
      cacheReferences(source, response)
    } catch {
      if (version === boardVersion) {
        setColumn(value, (current) => ({ ...current, moreStatus: 'failed' }))
      }
    }
  }

  function clearState() {
    boardRequest.cancel()
    boardVersion += 1
    columns.value = []
    status.value = 'idle'
    loadedGroupFieldKey.value = ''
  }

  return {
    columns,
    status,
    loadedWorkspaceAddress,
    loadedTableAddress,
    loadedGroupFieldKey,
    fetchBoard,
    loadMoreColumn,
    clearState,
  }
})
