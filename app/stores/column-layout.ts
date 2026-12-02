import { ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useColumnLayoutApi } from '~/api/column-layout'
import type { TLoadStatus } from '~/types/load-status'
import { getApiErrorMessage } from '~/utils/api-error'
import { createLatestRequest } from '~/utils/latest-request'
import type { TColumnLayout } from '#shared/types/column-layout'

/** Long enough that a drag or a held arrow key is one write. */
export const COLUMN_LAYOUT_SAVE_DELAY_MS = 500

interface ILayoutTarget {
  workspaceAddress: string
  tableAddress: string
}

/** The caller's own columns of the open table: shown at once, written back after a pause. */
export const useColumnLayoutStore = defineStore('column-layout', () => {
  const api = useColumnLayoutApi()

  const layout = shallowRef<TColumnLayout>([])
  /** What the server last confirmed: a failed write falls back to it. State, so it hydrates. */
  const savedLayout = shallowRef<TColumnLayout>([])
  const status = ref<TLoadStatus>('idle')
  const saveError = ref<string | null>(null)
  const target = shallowRef<ILayoutTarget | null>(null)

  const loadRequest = createLatestRequest()
  let saveTimer: ReturnType<typeof setTimeout> | undefined

  /**
   * Writes go one at a time, in order, and are never aborted: an aborted request can still reach
   * the server after a newer one, and the older layout would win.
   */
  let writeQueue: Promise<void> = Promise.resolve()
  let latestWriteId = 0

  function enqueueWrite(sentTo: ILayoutTarget, send: () => Promise<void>) {
    const writeId = ++latestWriteId
    const run = writeQueue.then(send)
    writeQueue = run.catch(() => undefined)

    return {
      run,
      /** Only the newest write, on the table still open, may change what is shown. */
      isCurrent: () => writeId === latestWriteId && target.value === sentTo,
    }
  }

  function failWrite(error: unknown) {
    layout.value = savedLayout.value
    saveError.value = getApiErrorMessage(error)
  }

  async function saveLayout() {
    saveTimer = undefined
    const sentTo = target.value
    if (!sentTo) return

    const sent = layout.value
    const write = enqueueWrite(sentTo, async () => {
      try {
        const { columns } = await api.save(sentTo.workspaceAddress, sentTo.tableAddress, sent)
        if (target.value !== sentTo) return

        savedLayout.value = columns
        if (write.isCurrent() && layout.value === sent) layout.value = columns
      } catch (error) {
        if (write.isCurrent()) failWrite(error)
      }
    })
    await write.run
  }

  function cancelPendingSave(): boolean {
    if (saveTimer === undefined) return false
    clearTimeout(saveTimer)
    saveTimer = undefined
    return true
  }

  /** A change still waiting out the pause is sent now, to the table it was made on. */
  function flushPendingSave() {
    if (cancelPendingSave()) void saveLayout()
  }

  /** Never throws: without a layout the table shows its default columns, and says so. */
  async function fetchLayout(workspaceAddress: string, tableAddress: string) {
    flushPendingSave()
    const { signal, isCurrent } = loadRequest.start()

    target.value = { workspaceAddress, tableAddress }
    layout.value = []
    savedLayout.value = []
    saveError.value = null
    status.value = 'loading'

    try {
      const { columns } = await api.get(workspaceAddress, tableAddress, signal)
      if (!isCurrent()) return

      layout.value = columns
      savedLayout.value = columns
      status.value = 'ready'
    } catch {
      if (isCurrent()) status.value = 'failed'
    }
  }

  /** Ignored until a layout has loaded: writing over one never read would erase it. */
  function setLayout(columns: TColumnLayout) {
    if (status.value !== 'ready') return

    layout.value = columns
    saveError.value = null
    cancelPendingSave()
    saveTimer = setTimeout(() => void saveLayout(), COLUMN_LAYOUT_SAVE_DELAY_MS)
  }

  async function resetLayout() {
    const sentTo = target.value
    if (status.value !== 'ready' || !sentTo) return

    cancelPendingSave()
    layout.value = []
    saveError.value = null

    const write = enqueueWrite(sentTo, async () => {
      try {
        await api.reset(sentTo.workspaceAddress, sentTo.tableAddress)
        if (target.value === sentTo) savedLayout.value = []
      } catch (error) {
        if (write.isCurrent()) failWrite(error)
      }
    })
    await write.run
  }

  return {
    layout,
    savedLayout,
    status,
    saveError,
    target,
    fetchLayout,
    setLayout,
    resetLayout,
  }
})
