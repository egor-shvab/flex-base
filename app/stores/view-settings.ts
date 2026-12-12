import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useViewSettingsApi } from '~/api/view-settings'
import { useFieldsStore } from '~/stores/fields'
import type { TLoadStatus } from '~/types/load-status'
import { getApiErrorMessage } from '~/utils/api-error'
import { createLatestRequest } from '~/utils/latest-request'
import { createWriteQueue } from '~/utils/write-queue'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { ITableViewSettings, TTableViewKind } from '#shared/types/view-settings'
import { findCalendarColumn, findColourField, findGroupField } from '#shared/utils/table-view'

interface IViewSettingsTarget {
  workspaceAddress: string
  tableAddress: string
}

/** The caller's own view of the open table: shown at once, written back on every change. */
export const useViewSettingsStore = defineStore('view-settings', () => {
  const api = useViewSettingsApi()
  const fieldsStore = useFieldsStore()

  const settings = shallowRef<ITableViewSettings>(DEFAULT_TABLE_VIEW_SETTINGS)
  /** What the server last confirmed: a failed write falls back to it. State, so it hydrates. */
  const savedSettings = shallowRef<ITableViewSettings>(DEFAULT_TABLE_VIEW_SETTINGS)
  const status = ref<TLoadStatus>('idle')
  const saveError = ref<string | null>(null)
  const target = shallowRef<IViewSettingsTarget | null>(null)

  const loadRequest = createLatestRequest()
  const writeQueue = createWriteQueue(() => target.value)

  // The chosen fields while they still qualify: a field deleted or changed since reads as none
  const boardGroupField = computed(() =>
    findGroupField(fieldsStore.fields, settings.value.board.fieldKey),
  )
  const calendarDateField = computed(() =>
    findCalendarColumn(fieldsStore.fields, settings.value.calendar.fieldKey),
  )
  const calendarColourField = computed(() =>
    findColourField(fieldsStore.fields, settings.value.calendar.colourFieldKey),
  )

  /** Never throws: without settings the table shows in its default view, and says so. */
  async function fetchSettings(workspaceAddress: string, tableAddress: string) {
    const { signal, isCurrent } = loadRequest.start()

    target.value = { workspaceAddress, tableAddress }
    settings.value = DEFAULT_TABLE_VIEW_SETTINGS
    savedSettings.value = DEFAULT_TABLE_VIEW_SETTINGS
    saveError.value = null
    status.value = 'loading'

    try {
      const response = await api.get(workspaceAddress, tableAddress, signal)
      if (!isCurrent()) return

      settings.value = response.settings
      savedSettings.value = response.settings
      status.value = 'ready'
    } catch {
      if (isCurrent()) status.value = 'failed'
    }
  }

  /** Ignored until settings have loaded: writing over ones never read would erase them. */
  async function saveSettings(next: ITableViewSettings) {
    const sentTo = target.value
    if (status.value !== 'ready' || !sentTo) return

    settings.value = next
    saveError.value = null

    const write = writeQueue.enqueue(sentTo, async () => {
      try {
        const response = await api.save(sentTo.workspaceAddress, sentTo.tableAddress, next)
        if (target.value !== sentTo) return

        savedSettings.value = response.settings
        if (write.isCurrent() && settings.value === next) settings.value = response.settings
      } catch (error) {
        if (!write.isCurrent()) return
        settings.value = savedSettings.value
        saveError.value = getApiErrorMessage(error)
      }
    })
    await write.run
  }

  async function setView(view: TTableViewKind) {
    if (view === settings.value.view) return
    await saveSettings({ ...settings.value, view })
  }

  async function setCalendarField(fieldKey: string | null) {
    const { calendar } = settings.value
    if (fieldKey === calendar.fieldKey) return
    await saveSettings({ ...settings.value, calendar: { ...calendar, fieldKey } })
  }

  async function setCalendarColourField(colourFieldKey: string | null) {
    const { calendar } = settings.value
    if (colourFieldKey === calendar.colourFieldKey) return
    await saveSettings({ ...settings.value, calendar: { ...calendar, colourFieldKey } })
  }

  /** Hidden columns belong to the field they were hidden on, so another field starts with none. */
  async function setBoardField(fieldKey: string | null) {
    if (fieldKey === settings.value.board.fieldKey) return
    await saveSettings({ ...settings.value, board: { fieldKey, hiddenColumns: [] } })
  }

  /** `null` is the «No {field}» column. */
  async function toggleBoardColumn(value: string | null) {
    const { board } = settings.value
    const hiddenColumns = board.hiddenColumns.includes(value)
      ? board.hiddenColumns.filter((hidden) => hidden !== value)
      : [...board.hiddenColumns, value]

    await saveSettings({ ...settings.value, board: { ...board, hiddenColumns } })
  }

  async function showAllBoardColumns() {
    const { board } = settings.value
    if (board.hiddenColumns.length === 0) return
    await saveSettings({ ...settings.value, board: { ...board, hiddenColumns: [] } })
  }

  return {
    settings,
    savedSettings,
    status,
    saveError,
    target,
    boardGroupField,
    calendarDateField,
    calendarColourField,
    fetchSettings,
    setView,
    setCalendarField,
    setCalendarColourField,
    setBoardField,
    toggleBoardColumn,
    showAllBoardColumns,
  }
})
