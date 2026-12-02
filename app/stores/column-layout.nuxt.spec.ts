import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, readBody } from 'h3'
import { createPinia, setActivePinia } from 'pinia'
import type { TColumnLayout } from '#shared/types/column-layout'
import { COLUMN_LAYOUT_SAVE_DELAY_MS, useColumnLayoutStore } from '~/stores/column-layout'

const WS = 'k3f9x2m8qa'

const STORED: TColumnLayout = [{ key: 'company', hidden: false, width: 240 }]
const HIDDEN: TColumnLayout = [{ key: 'company', hidden: true, width: 240 }]
const NARROW: TColumnLayout = [{ key: 'company', hidden: true, width: 120 }]

interface ICall {
  table: string
  method: string
  columns?: TColumnLayout
}

let calls: ICall[] = []
let shouldLoadFail = false
let shouldWriteFail = false
/** What the server answers a write with; by default what it was sent. */
let writeAnswer: TColumnLayout | null = null
/** While set, a PUT is held open until it settles: a write still in flight. */
let heldWrite: Promise<void> | null = null

function registerLayout(table: string) {
  const path = `/api/workspaces/${WS}/tables/${table}/column-layout`

  registerEndpoint(path, {
    method: 'GET',
    handler: () => {
      calls.push({ table, method: 'GET' })
      if (shouldLoadFail) throw createError({ statusCode: 500, statusMessage: 'Boom' })
      return { columns: table === '1' ? STORED : [] }
    },
  })
  registerEndpoint(path, {
    method: 'PUT',
    handler: async (event) => {
      const { columns } = await readBody<{ columns: TColumnLayout }>(event)
      calls.push({ table, method: 'PUT', columns })
      if (heldWrite) await heldWrite
      if (shouldWriteFail) throw createError({ statusCode: 500, statusMessage: 'Could not save' })
      return { columns: writeAnswer ?? columns }
    },
  })
  registerEndpoint(path, {
    method: 'DELETE',
    handler: () => {
      calls.push({ table, method: 'DELETE' })
      if (shouldWriteFail) throw createError({ statusCode: 500, statusMessage: 'Could not reset' })
      return { ok: true }
    },
  })
}

registerLayout('1')
registerLayout('2')

const writes = () => calls.filter((call) => call.method !== 'GET')

async function loadedStore() {
  const store = useColumnLayoutStore()
  await store.fetchLayout(WS, '1')
  return store
}

describe('useColumnLayoutStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    calls = []
    shouldLoadFail = false
    shouldWriteFail = false
    writeAnswer = null
    heldWrite = null
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts idle, holding no layout', () => {
    const store = useColumnLayoutStore()

    expect(store.status).toBe('idle')
    expect(store.layout).toEqual([])
  })

  it('holds the caller’s layout of the table it was asked about', async () => {
    const store = await loadedStore()

    expect(store.layout).toEqual(STORED)
    expect(store.savedLayout).toEqual(STORED)
    expect(store.status).toBe('ready')
  })

  it('says it failed without throwing, and holds the default layout', async () => {
    shouldLoadFail = true
    const store = useColumnLayoutStore()

    await expect(store.fetchLayout(WS, '1')).resolves.toBeUndefined()

    expect(store.status).toBe('failed')
    expect(store.layout).toEqual([])
  })

  it('ignores a change before a layout has loaded, so it cannot erase the stored one', async () => {
    shouldLoadFail = true
    const store = useColumnLayoutStore()
    await store.fetchLayout(WS, '1')

    store.setLayout(HIDDEN)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS)

    expect(store.layout).toEqual([])
    expect(writes()).toEqual([])
  })

  it('shows a change at once and writes only the last of a burst, after the pause', async () => {
    const store = await loadedStore()

    store.setLayout(HIDDEN)
    expect(store.layout).toEqual(HIDDEN)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS - 1)
    store.setLayout(NARROW)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS - 1)
    expect(writes()).toEqual([])

    await vi.advanceTimersByTimeAsync(1)
    await vi.waitFor(() => expect(store.savedLayout).toEqual(NARROW))

    expect(writes()).toEqual([{ table: '1', method: 'PUT', columns: NARROW }])
  })

  it('takes the server’s answer when nothing changed while the write was out', async () => {
    writeAnswer = []
    const store = await loadedStore()

    store.setLayout(HIDDEN)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS)

    await vi.waitFor(() => expect(store.savedLayout).toEqual([]))
    expect(store.layout).toEqual([])
  })

  it('falls back to the saved layout and says why when a write fails', async () => {
    shouldWriteFail = true
    const store = await loadedStore()

    store.setLayout(HIDDEN)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS)

    await vi.waitFor(() => expect(store.saveError).toBe('Could not save'))
    expect(store.layout).toEqual(STORED)
  })

  it('clears the error with the next change', async () => {
    shouldWriteFail = true
    const store = await loadedStore()
    store.setLayout(HIDDEN)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS)
    await vi.waitFor(() => expect(store.saveError).not.toBeNull())

    store.setLayout(NARROW)

    expect(store.saveError).toBeNull()
  })

  it('sends a change still waiting to the table it was made on when another table opens', async () => {
    const store = await loadedStore()
    store.setLayout(HIDDEN)

    await store.fetchLayout(WS, '2')
    await vi.waitFor(() => expect(writes()).toHaveLength(1))

    expect(writes()).toEqual([{ table: '1', method: 'PUT', columns: HIDDEN }])
    expect(store.layout).toEqual([])
    expect(store.savedLayout).toEqual([])
  })

  it('resets at once, dropping a change still waiting', async () => {
    const store = await loadedStore()
    store.setLayout(HIDDEN)

    await store.resetLayout()
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS)

    expect(store.layout).toEqual([])
    expect(store.savedLayout).toEqual([])
    expect(writes()).toEqual([{ table: '1', method: 'DELETE' }])
  })

  it('sends a reset only once a write already out has landed, so the reset wins', async () => {
    let releaseWrite = () => {}
    heldWrite = new Promise((resolve) => {
      releaseWrite = resolve
    })
    const store = await loadedStore()
    store.setLayout(HIDDEN)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS)
    await vi.waitFor(() => expect(writes()).toHaveLength(1))

    const reset = store.resetLayout()
    await vi.advanceTimersByTimeAsync(0)
    expect(writes().map((call) => call.method)).toEqual(['PUT'])

    releaseWrite()
    await reset

    expect(writes().map((call) => call.method)).toEqual(['PUT', 'DELETE'])
    expect(store.layout).toEqual([])
    expect(store.savedLayout).toEqual([])
  })

  it('writes two changes in the order they were made, the second after the first lands', async () => {
    let releaseWrite = () => {}
    heldWrite = new Promise((resolve) => {
      releaseWrite = resolve
    })
    const store = await loadedStore()
    store.setLayout(HIDDEN)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS)
    await vi.waitFor(() => expect(writes()).toHaveLength(1))

    store.setLayout(NARROW)
    await vi.advanceTimersByTimeAsync(COLUMN_LAYOUT_SAVE_DELAY_MS)
    expect(writes()).toHaveLength(1)

    heldWrite = null
    releaseWrite()
    await vi.waitFor(() => expect(store.savedLayout).toEqual(NARROW))

    expect(writes().map((call) => call.columns)).toEqual([HIDDEN, NARROW])
    expect(store.layout).toEqual(NARROW)
  })

  it('falls back to the saved layout when a reset fails', async () => {
    shouldWriteFail = true
    const store = await loadedStore()

    await store.resetLayout()

    expect(store.layout).toEqual(STORED)
    expect(store.saveError).toBe('Could not reset')
  })

  it('refuses a reset before a layout has loaded', async () => {
    const store = useColumnLayoutStore()

    await store.resetLayout()

    expect(writes()).toEqual([])
  })
})
