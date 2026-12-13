import { ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useRecordsApi } from '~/api/records'
import { useReferencedFilesStore } from '~/stores/referenced-files'
import { useReferencedUsersStore } from '~/stores/referenced-users'
import { useRelationsStore } from '~/stores/relations'
import type { TLoadStatus } from '~/types/load-status'
import { getApiErrorMessage } from '~/utils/api-error'
import { createLatestRequest } from '~/utils/latest-request'
import type {
  IRecord,
  IRecordBoardColumn,
  IRecordQueryState,
  IRecordReferences,
} from '#shared/types/record'

export interface IBoardColumnState extends IRecordBoardColumn {
  /** This column's «Load more»: `idle` until asked, `failed` until asked again. */
  moreStatus: TLoadStatus
  /**
   * Cards a move put here, not read from the server: the view's order may put them past the cards
   * read, so they are no part of where the next page starts.
   */
  placedRecordIds: readonly string[]
}

/** Where a board is read from: the table, and the field it groups by. */
export interface IBoardSource {
  workspaceAddress: string
  tableAddress: string
  groupFieldKey: string
}

/** A move the server refused, after the card went back where it was. */
export interface IBoardMoveFailure {
  recordNumber: number
  message: string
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
  const moveFailure = ref<IBoardMoveFailure | null>(null)

  /** A card answers one move at a time: a second would carry the version the first replaced. */
  const movingRecordIds = new Set<string>()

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
      columns.value = response.columns.map((column) => ({
        ...column,
        moreStatus: 'idle',
        placedRecordIds: [],
      }))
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
   * The column's next cards after the ones it read. A record already shown — moved into the column,
   * or shifted by a write since — is skipped rather than shown twice; one moved in and now read is
   * no longer placed. A card read here that moved out meanwhile shortened the column under the
   * offset, so a card would be skipped: the answer is dropped and the page asked again.
   */
  async function loadMoreColumn(
    source: IBoardSource,
    query: IRecordQueryState,
    value: string | null,
  ) {
    const column = columns.value.find((candidate) => candidate.value === value)
    if (!column || column.moreStatus === 'loading') return

    const version = boardVersion
    const offset = column.records.length - column.placedRecordIds.length
    setColumn(value, (current) => ({ ...current, moreStatus: 'loading' }))

    try {
      const response = await api.boardColumn(
        source.workspaceAddress,
        source.tableAddress,
        source.groupFieldKey,
        query,
        { value, offset },
      )
      if (version !== boardVersion) return

      const current = columns.value.find((candidate) => candidate.value === value)
      if (current && current.records.length - current.placedRecordIds.length < offset) {
        setColumn(value, (shifted) => ({ ...shifted, moreStatus: 'idle' }))
        return loadMoreColumn(source, query, value)
      }

      setColumn(value, (current) => {
        const shownIds = new Set(current.records.map((record) => record.id))
        const readIds = new Set(response.records.map((record) => record.id))
        const added = response.records.filter((record) => !shownIds.has(record.id))
        return {
          ...current,
          records: [...current.records, ...added],
          moreStatus: 'ready',
          placedRecordIds: current.placedRecordIds.filter((id) => !readIds.has(id)),
        }
      })
      cacheReferences(source, response)
    } catch {
      if (version === boardVersion) {
        setColumn(value, (current) => ({ ...current, moreStatus: 'failed' }))
      }
    }
  }

  function findColumnOf(recordId: string): IBoardColumnState | undefined {
    return columns.value.find((column) => column.records.some((record) => record.id === recordId))
  }

  /**
   * Takes the card out of whichever column holds it, and puts `card` at `index` of `toValue`'s —
   * placed there, unless it goes back to the column it was read in.
   */
  function placeCard(card: IRecord, toValue: string | null, index: number, isPlaced: boolean) {
    const fromColumn = findColumnOf(card.id)
    columns.value = columns.value.map((column) => {
      let { records, count, placedRecordIds } = column
      if (column === fromColumn) {
        records = records.filter((record) => record.id !== card.id)
        placedRecordIds = placedRecordIds.filter((id) => id !== card.id)
        count -= 1
      }
      if (column.value === toValue) {
        records = [...records.slice(0, index), card, ...records.slice(index)]
        if (isPlaced) placedRecordIds = [...placedRecordIds, card.id]
        count += 1
      }
      return records === column.records ? column : { ...column, records, count, placedRecordIds }
    })
  }

  function replaceCard(card: IRecord) {
    const column = findColumnOf(card.id)
    if (!column) return
    setColumn(column.value, (current) => ({
      ...current,
      records: current.records.map((record) => (record.id === card.id ? card : record)),
    }))
  }

  /**
   * Writes the record's grouping value at once: the card heads the column it moves to and the
   * counts follow, until the server's answer replaces it. Refused, the card goes back and the
   * board is read again. Resolves whether the move was saved.
   */
  async function moveRecord(
    source: IBoardSource,
    query: IRecordQueryState,
    recordId: string,
    toValue: string | null,
  ): Promise<boolean> {
    const fromColumn = findColumnOf(recordId)
    if (!fromColumn || fromColumn.value === toValue || movingRecordIds.has(recordId)) return false

    const fromIndex = fromColumn.records.findIndex((record) => record.id === recordId)
    const stored = fromColumn.records[fromIndex]!
    const patch = { [source.groupFieldKey]: toValue }
    const version = boardVersion

    movingRecordIds.add(recordId)
    moveFailure.value = null
    const wasPlaced = fromColumn.placedRecordIds.includes(recordId)
    placeCard({ ...stored, data: { ...stored.data, ...patch } }, toValue, 0, true)

    try {
      const response = await api.update(
        source.workspaceAddress,
        source.tableAddress,
        recordId,
        patch,
        stored.updatedAt,
      )
      if (version === boardVersion) replaceCard(response.record)
      return true
    } catch (error) {
      if (version === boardVersion) placeCard(stored, fromColumn.value, fromIndex, wasPlaced)
      moveFailure.value = { recordNumber: stored.number, message: getApiErrorMessage(error) }
      void fetchBoard(source, query)
      return false
    } finally {
      movingRecordIds.delete(recordId)
    }
  }

  function clearState() {
    boardRequest.cancel()
    boardVersion += 1
    columns.value = []
    status.value = 'idle'
    loadedGroupFieldKey.value = ''
    moveFailure.value = null
  }

  return {
    columns,
    status,
    loadedWorkspaceAddress,
    loadedTableAddress,
    loadedGroupFieldKey,
    moveFailure,
    fetchBoard,
    loadMoreColumn,
    moveRecord,
    clearState,
  }
})
