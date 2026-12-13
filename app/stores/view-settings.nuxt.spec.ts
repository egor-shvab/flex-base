import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, readBody } from 'h3'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { ITableViewSettings } from '#shared/types/view-settings'
import { useFieldsStore } from '~/stores/fields'
import { useViewSettingsStore } from '~/stores/view-settings'
import { dateField, selectField, textField } from '~~/test/fixtures'

const WS = 'k3f9x2m8qa'

const STORED: ITableViewSettings = {
  view: 'BOARD',
  calendar: { fieldKey: 'signed_on', colourFieldKey: null, titleFieldKey: null },
  board: { fieldKey: 'stage', hiddenColumns: ['Lost'], titleFieldKey: null, cardFieldKeys: null },
}

interface ICall {
  table: string
  method: string
  settings?: ITableViewSettings
}

let calls: ICall[] = []
let shouldLoadFail = false
let shouldWriteFail = false
/** What the server answers a write with; by default what it was sent. */
let writeAnswer: ITableViewSettings | null = null
/** While set, a PUT is held open until it settles: a write still in flight. */
let heldWrite: Promise<void> | null = null

function registerSettings(table: string) {
  const path = `/api/workspaces/${WS}/tables/${table}/view-settings`

  registerEndpoint(path, {
    method: 'GET',
    handler: () => {
      calls.push({ table, method: 'GET' })
      if (shouldLoadFail) throw createError({ statusCode: 500, statusMessage: 'Boom' })
      return { settings: table === '1' ? STORED : DEFAULT_TABLE_VIEW_SETTINGS }
    },
  })
  registerEndpoint(path, {
    method: 'PUT',
    handler: async (event) => {
      const settings = await readBody<ITableViewSettings>(event)
      calls.push({ table, method: 'PUT', settings })
      if (heldWrite) await heldWrite
      if (shouldWriteFail) throw createError({ statusCode: 400, statusMessage: 'Could not save' })
      return { settings: writeAnswer ?? settings }
    },
  })
}

registerSettings('1')
registerSettings('2')

const writes = () => calls.filter((call) => call.method === 'PUT')

async function loadedStore() {
  const store = useViewSettingsStore()
  await store.fetchSettings(WS, '1')
  return store
}

function holdWrites(): () => void {
  let release = () => {}
  heldWrite = new Promise((resolve) => {
    release = resolve
  })
  return () => {
    heldWrite = null
    release()
  }
}

describe('useViewSettingsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    calls = []
    shouldLoadFail = false
    shouldWriteFail = false
    writeAnswer = null
    heldWrite = null
  })

  it('starts idle, holding the defaults', () => {
    const store = useViewSettingsStore()

    expect(store.status).toBe('idle')
    expect(store.settings).toEqual(DEFAULT_TABLE_VIEW_SETTINGS)
  })

  it('finds each chosen field among the table’s, while it still qualifies', async () => {
    const stage = selectField(['Won', 'Lost'])
    const signedOn = dateField('signed_on')
    const fieldsStore = useFieldsStore()
    fieldsStore.fields = [signedOn, stage]
    const store = await loadedStore()
    await store.setCalendarColourField('stage')

    expect(store.boardGroupField).toBe(stage)
    expect(store.calendarDateField).toBe(signedOn)
    expect(store.calendarColourField).toBe(stage)

    fieldsStore.fields = [textField('stage'), signedOn]

    expect(store.boardGroupField).toBeUndefined()
    expect(store.calendarColourField).toBeUndefined()

    fieldsStore.fields = []

    expect(store.calendarDateField).toBeUndefined()
  })

  it('holds the caller’s settings of the table it was asked about', async () => {
    const store = await loadedStore()

    expect(store.settings).toEqual(STORED)
    expect(store.savedSettings).toEqual(STORED)
    expect(store.status).toBe('ready')
  })

  it('says it failed without throwing, and holds the defaults', async () => {
    shouldLoadFail = true
    const store = useViewSettingsStore()

    await expect(store.fetchSettings(WS, '1')).resolves.toBeUndefined()

    expect(store.status).toBe('failed')
    expect(store.settings).toEqual(DEFAULT_TABLE_VIEW_SETTINGS)
  })

  it('ignores every change before settings have loaded, so it cannot erase the stored ones', async () => {
    shouldLoadFail = true
    const store = useViewSettingsStore()
    await store.fetchSettings(WS, '1')

    await store.setView('CALENDAR')
    await store.setCalendarField('signed_on')
    await store.setBoardField('stage')
    await store.toggleBoardColumn(null)

    expect(store.settings).toEqual(DEFAULT_TABLE_VIEW_SETTINGS)
    expect(writes()).toEqual([])
  })

  it('shows a change at once and writes the whole settings without waiting', async () => {
    const release = holdWrites()
    const store = await loadedStore()

    const write = store.setView('CALENDAR')

    expect(store.settings.view).toBe('CALENDAR')
    await expect
      .poll(() => writes())
      .toEqual([{ table: '1', method: 'PUT', settings: { ...STORED, view: 'CALENDAR' } }])
    release()
    await write
    expect(store.savedSettings.view).toBe('CALENDAR')
  })

  it('writes nothing for a choice already made', async () => {
    const store = await loadedStore()

    await store.setView('BOARD')
    await store.setCalendarField('signed_on')
    await store.setCalendarColourField(null)
    await store.setBoardField('stage')
    await store.setCalendarTitleField(null)
    await store.setBoardTitleField(null)

    expect(writes()).toEqual([])
  })

  it('keeps each mode’s choices apart', async () => {
    const store = await loadedStore()

    await store.setCalendarField('meeting_at')
    await store.setCalendarColourField('stage')

    expect(store.settings).toEqual({
      ...STORED,
      calendar: { fieldKey: 'meeting_at', colourFieldKey: 'stage', titleFieldKey: null },
    })
  })

  it('starts another board field with no hidden columns', async () => {
    const store = await loadedStore()

    await store.setBoardField('priority')

    expect(store.settings.board).toEqual({
      fieldKey: 'priority',
      hiddenColumns: [],
      titleFieldKey: null,
      cardFieldKeys: null,
    })
  })

  it('keeps the card choices when the board groups by another field', async () => {
    const store = await loadedStore()
    await store.setBoardCardFields(['signed_on'])

    await store.setBoardField('priority')

    expect(store.settings.board.cardFieldKeys).toEqual(['signed_on'])
  })

  it('chooses titles and card fields, and resets the card to automatic in one write', async () => {
    const store = await loadedStore()

    await store.setCalendarTitleField('company')
    await store.setBoardTitleField('company')
    await store.setBoardCardFields(['signed_on', 'stage'])
    expect(store.settings.calendar.titleFieldKey).toBe('company')
    expect(store.settings.board).toMatchObject({
      titleFieldKey: 'company',
      cardFieldKeys: ['signed_on', 'stage'],
    })
    const writeCount = writes().length

    await store.resetBoardCard()

    expect(store.settings.board).toMatchObject({ titleFieldKey: null, cardFieldKeys: null })
    expect(writes()).toHaveLength(writeCount + 1)
    await store.resetBoardCard()
    expect(writes()).toHaveLength(writeCount + 1)
  })

  it('hides and shows a board column, the no-value one included', async () => {
    const store = await loadedStore()

    await store.toggleBoardColumn(null)
    expect(store.settings.board.hiddenColumns).toEqual(['Lost', null])

    await store.toggleBoardColumn('Lost')
    expect(store.settings.board.hiddenColumns).toEqual([null])
  })

  it('shows every hidden board column at once, writing nothing when none is hidden', async () => {
    const store = await loadedStore()

    await store.showAllBoardColumns()
    expect(store.settings.board.hiddenColumns).toEqual([])
    const writeCount = writes().length

    await store.showAllBoardColumns()
    expect(writes()).toHaveLength(writeCount)
  })

  it('takes the server’s answer when nothing changed while the write was out', async () => {
    writeAnswer = { ...STORED, view: 'TABLE' }
    const store = await loadedStore()

    await store.setView('CALENDAR')

    expect(store.settings).toEqual(writeAnswer)
    expect(store.savedSettings).toEqual(writeAnswer)
  })

  it('falls back to the saved settings and says why when a write fails', async () => {
    shouldWriteFail = true
    const store = await loadedStore()

    await store.setView('CALENDAR')

    expect(store.settings).toEqual(STORED)
    expect(store.saveError).toBe('Could not save')
  })

  it('clears the error with the next change', async () => {
    shouldWriteFail = true
    const store = await loadedStore()
    await store.setView('CALENDAR')

    shouldWriteFail = false
    const write = store.setView('TABLE')

    expect(store.saveError).toBeNull()
    await write
  })

  it('writes two changes in the order they were made, the second after the first lands', async () => {
    const release = holdWrites()
    const store = await loadedStore()

    const first = store.setView('CALENDAR')
    await expect.poll(() => writes()).toHaveLength(1)
    const second = store.setCalendarField('meeting_at')
    expect(writes()).toHaveLength(1)

    release()
    await Promise.all([first, second])

    expect(writes().map((call) => call.settings?.view)).toEqual(['CALENDAR', 'CALENDAR'])
    expect(writes()[1]?.settings?.calendar.fieldKey).toBe('meeting_at')
    expect(store.settings).toEqual({
      ...STORED,
      view: 'CALENDAR',
      calendar: { ...STORED.calendar, fieldKey: 'meeting_at' },
    })
  })

  it('lets a write that lands for a table no longer open change nothing shown', async () => {
    const release = holdWrites()
    const store = await loadedStore()
    const write = store.setView('CALENDAR')
    await expect.poll(() => writes()).toHaveLength(1)

    await store.fetchSettings(WS, '2')
    release()
    await write

    expect(store.settings).toEqual(DEFAULT_TABLE_VIEW_SETTINGS)
    expect(store.savedSettings).toEqual(DEFAULT_TABLE_VIEW_SETTINGS)
  })
})
