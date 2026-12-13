import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, getQuery, readBody } from 'h3'
import { setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { useNuxtApp } from '#imports'
import RecordsBoardView from '~/components/features/records/RecordsBoardView/RecordsBoardView.vue'
import { chooseLabel, labels, openWithin } from '~/components/ui/BaseSelect/select-harness'
import { useFieldsStore } from '~/stores/fields'
import { useRecordBoardStore } from '~/stores/record-board'
import { useViewSettingsStore } from '~/stores/view-settings'
import type { ILayoutColumn } from '~/utils/column-layout'
import { DEFAULT_SORT_DIRECTION, DEFAULT_SORT_KEY } from '#shared/constants/filter'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'
import type {
  IRecord,
  IRecordBoard,
  IRecordBoardSlice,
  IRecordQueryState,
} from '#shared/types/record'
import type { ITableViewSettings } from '#shared/types/view-settings'
import { asMultiple, record, selectField, textField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

const WS = 'k3f9x2m8qa'
const PATH = `/api/workspaces/${WS}/tables/1/view-settings`
const SETTINGS_TO = `/w/${WS}/tables/1/settings`

let stored: ITableViewSettings = DEFAULT_TABLE_VIEW_SETTINGS
let written: ITableViewSettings[] = []

registerEndpoint(PATH, { method: 'GET', handler: () => ({ settings: stored }) })
registerEndpoint(PATH, {
  method: 'PUT',
  handler: async (event) => {
    const settings = await readBody<ITableViewSettings>(event)
    written.push(settings)
    return { settings }
  },
})

const STAGE = selectField(['Lead', 'Won'], { key: 'stage', name: 'Stage' })
const COMPANY = textField('company', { name: 'Company' })
const QUERY: IRecordQueryState = {
  page: 1,
  sort: { key: DEFAULT_SORT_KEY, direction: DEFAULT_SORT_DIRECTION },
  filters: {},
  search: '',
}

const ACME = record({ id: 'rec_1', number: 1, data: { company: 'Acme', stage: 'Won' } })
const GLOBEX = record({ id: 'rec_2', number: 2, data: { company: 'Globex', stage: 'Won' } })
const INITECH = record({ id: 'rec_3', number: 3, data: { company: 'Initech', stage: 'Won' } })

function boardOf(columns: IRecordBoard['columns']): IRecordBoard {
  return { columns, linkedRecords: {}, referencedUsers: {}, referencedFiles: {} }
}

let boardResponse: IRecordBoard
let shouldBoardFail = false
let boardRequestCount = 0
let sliceQueries: Record<string, unknown>[] = []

registerEndpoint(`/api/workspaces/${WS}/tables/1/records/board`, {
  method: 'GET',
  handler: () => {
    boardRequestCount += 1
    if (shouldBoardFail) throw createError({ statusCode: 500, statusMessage: 'Down' })
    return boardResponse
  },
})
registerEndpoint(`/api/workspaces/${WS}/tables/1/records/board-column`, {
  method: 'GET',
  handler: (event): IRecordBoardSlice => {
    sliceQueries.push(getQuery(event))
    return { records: [INITECH], linkedRecords: {}, referencedUsers: {}, referencedFiles: {} }
  },
})

let patchBodies: unknown[] = []
let patchFailure: { statusCode: number; statusMessage: string } | null = null

for (const id of ['rec_1', 'rec_9']) {
  registerEndpoint(`/api/workspaces/${WS}/tables/1/records/${id}`, {
    method: 'PATCH',
    handler: async (event) => {
      const body = await readBody<Record<string, string | null>>(event)
      patchBodies.push(body)
      if (patchFailure) throw createError(patchFailure)
      return { record: record({ id, number: id === 'rec_1' ? 1 : 9, data: body }) }
    },
  })
}

function layoutOf(fields: IField[]): ILayoutColumn[] {
  return fields.map((field) => ({ field, hidden: false, width: null }))
}

interface IBoardOptions {
  settingsTo?: string | null
  isNarrowed?: boolean
  canCreate?: boolean
  canEdit?: (record: IRecord) => boolean
}

async function board(fields: IField[], options: IBoardOptions = {}) {
  useFieldsStore().fields = fields
  const viewSettings = useViewSettingsStore()
  await viewSettings.fetchSettings(WS, '1')
  const groupFieldKey = viewSettings.settings.board.fieldKey
  if (groupFieldKey !== null && fields.some((field) => field.key === groupFieldKey)) {
    await useRecordBoardStore().fetchBoard(
      { workspaceAddress: WS, tableAddress: '1', groupFieldKey },
      QUERY,
    )
  }

  return mountTracked(RecordsBoardView, {
    props: {
      workspaceAddress: WS,
      tableAddress: '1',
      tableNumber: 1,
      query: QUERY,
      layoutColumns: layoutOf(fields),
      canCreate: options.canCreate ?? true,
      canEdit: options.canEdit ?? (() => true),
      canDelete: () => true,
      isNarrowed: options.isNarrowed ?? false,
      emptyTitle: 'No records yet',
      emptyMessage: 'Add the first record.',
      emptyIcon: 'material-symbols:table-rows-outline-rounded',
      settingsTo: options.settingsTo === undefined ? SETTINGS_TO : options.settingsTo,
    },
    attachTo: document.body,
  })
}

type TBoard = Awaited<ReturnType<typeof board>>

const desktopColumns = (wrapper: TBoard) => wrapper.findAll('.records-board-view__columns section')
const columnNames = (wrapper: TBoard) =>
  desktopColumns(wrapper).map((section) => section.get('h3').text())

function chooseStage(hiddenColumns: (string | null)[] = []) {
  stored = {
    ...DEFAULT_TABLE_VIEW_SETTINGS,
    view: 'BOARD',
    board: { fieldKey: 'stage', hiddenColumns, titleFieldKey: null, cardFieldKeys: null },
  }
}

describe('RecordsBoardView', () => {
  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    stored = DEFAULT_TABLE_VIEW_SETTINGS
    written = []
    boardResponse = boardOf([
      { value: null, count: 1, records: [record({ id: 'rec_9', number: 9, data: {} })] },
      { value: 'Lead', count: 0, records: [] },
      { value: 'Won', count: 12, records: [ACME, GLOBEX] },
    ])
    shouldBoardFail = false
    boardRequestCount = 0
    sliceQueries = []
    patchBodies = []
    patchFailure = null
    useFieldsStore().readOnlyFieldIds = new Set()
    useRecordBoardStore().clearState()
  })

  afterEach(unmountAll)

  describe('without a single-select field', () => {
    it('says so, with no toolbar, and links a manager to the table settings', async () => {
      const wrapper = await board([textField()])

      expect(wrapper.text()).toContain('No single-select field to group by')
      expect(wrapper.find('.base-card__header').exists()).toBe(false)
      expect(wrapper.find('.base-select').exists()).toBe(false)
      expect(wrapper.get('a').attributes('href')).toBe(SETTINGS_TO)
      expect(wrapper.get('a').text()).toBe('Open table settings')
    })

    it('offers a member who may not manage fields no link', async () => {
      const wrapper = await board([textField()], { settingsTo: null })

      expect(wrapper.text()).toContain('No single-select field to group by')
      expect(wrapper.find('a').exists()).toBe(false)
    })

    it('does not count a multi-select field, which puts a record in several columns', async () => {
      const wrapper = await board([asMultiple(STAGE)])

      expect(wrapper.text()).toContain('No single-select field to group by')
    })
  })

  describe('with no field chosen', () => {
    it('asks for one, offering only the fields a board groups by', async () => {
      const wrapper = await board([textField(), STAGE])

      expect(wrapper.text()).toContain('Choose a field to group by')
      expect(document.getElementById('board-field-name')?.textContent?.trim()).toBe('Group by')
      await openWithin(wrapper.element)
      expect(labels()).toEqual(['Stage'])
    })

    it('saves the field chosen and moves it to the toolbar', async () => {
      const wrapper = await board([STAGE])

      await openWithin(wrapper.element)
      await chooseLabel('Stage')

      expect(useViewSettingsStore().settings.board.fieldKey).toBe('stage')
      expect(wrapper.find('.base-card__header').text()).toContain('Group by')
      await expect.poll(() => written.map((settings) => settings.board.fieldKey)).toEqual(['stage'])
    })
  })

  it('asks again when the saved field no longer groups records', async () => {
    stored = {
      ...DEFAULT_TABLE_VIEW_SETTINGS,
      board: { fieldKey: 'stage', hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null },
    }

    const wrapper = await board([asMultiple(STAGE), selectField(['A'], { key: 'tier' })])

    expect(wrapper.text()).toContain('Choose a field to group by')
  })

  describe('with a field chosen', () => {
    it('draws a column per choice, «No {field}» first and muted, each named with its count', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])

      expect(columnNames(wrapper)).toEqual(['No Stage', 'Lead', 'Won'])
      const [none, lead, won] = desktopColumns(wrapper)
      expect(none!.attributes('aria-labelledby')).toBe(none!.get('h3').attributes('id'))
      expect(none!.get('h3').classes()).toContain('record-board-column__name--muted')
      expect(won!.get('.record-board-column__count').text()).toBe('12 records')
      expect(lead!.text()).toContain('No records in this column')
      expect(won!.findAll('li a').map((link) => link.text())).toEqual(['Acme', 'Globex'])
      expect(wrapper.get('.records-board-view__summary').text()).toBe('13 records · 3 columns')
    })

    it('titles a card with nothing to name it by «Untitled»', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])

      expect(desktopColumns(wrapper)[0]!.get('li a').text()).toBe('Untitled')
    })

    it('draws cards with the title and fields the member chose, in their order', async () => {
      const ownerName = textField('owner', { name: 'Owner' })
      const won = record({
        id: 'rec_1',
        number: 1,
        data: { company: 'Acme', owner: 'Ada', stage: 'Won' },
      })
      boardResponse = boardOf([{ value: 'Won', count: 1, records: [won] }])
      stored = {
        ...DEFAULT_TABLE_VIEW_SETTINGS,
        view: 'BOARD',
        board: {
          fieldKey: 'stage',
          hiddenColumns: [],
          titleFieldKey: 'owner',
          cardFieldKeys: ['stage', 'company'],
        },
      }

      const wrapper = await board([COMPANY, STAGE, ownerName])
      const card = wrapper.get('.record-board-card')

      expect(card.get('.record-board-card__title').text()).toBe('Ada')
      expect(card.findAll('.record-board-card__field dt').map((term) => term.text())).toEqual([
        'Company',
      ])
      expect(wrapper.get('#board-card').classes()).toContain('base-button--selected')
    })

    it('loads a column’s next cards, saying how many are left to come', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])
      const won = () => desktopColumns(wrapper)[2]!

      await won().get('.record-board-column__more').trigger('click')

      await expect
        .poll(() =>
          won()
            .findAll('li a')
            .map((link) => link.text()),
        )
        .toEqual(['Acme', 'Globex', 'Initech'])
      expect(sliceQueries).toEqual([{ groupField: 'stage', groupValue: 'Won', offset: '2' }])
      expect(won().get('.record-board-column__more').text()).toBe('Load 9 more')
    })

    it('offers no «Load more» for a column showing all it holds', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])

      expect(desktopColumns(wrapper)[0]!.find('.record-board-column__more').exists()).toBe(false)
    })

    it('leaves out the columns the member hid, and offers them back', async () => {
      chooseStage(['Lead', null])
      const wrapper = await board([COMPANY, STAGE])

      expect(columnNames(wrapper)).toEqual(['Won'])
      const hidden = wrapper.get('#board-hidden-columns')
      // As assistive technology reads it: runs of space collapse
      expect(hidden.text().replace(/\s+/g, ' ')).toBe('Hidden columns 2')

      await hidden.trigger('click')
      const checkboxes = document.querySelectorAll<HTMLInputElement>(
        '.records-board-hidden__list input[type="checkbox"]',
      )
      expect([...checkboxes].map((checkbox) => checkbox.checked)).toEqual([false, false, true])

      checkboxes[1]!.click()
      await expect.poll(() => written.at(-1)?.board.hiddenColumns).toEqual([null])
    })

    it('hides a column from its menu and moves focus to the button that brings it back', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])

      await desktopColumns(wrapper)[1]!.get('button[aria-haspopup="menu"]').trigger('click')
      const hide = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
        (item) => item.textContent?.trim() === 'Hide column',
      )
      hide!.click()

      await expect.poll(() => columnNames(wrapper)).toEqual(['No Stage', 'Won'])
      await expect.poll(() => document.activeElement?.id).toBe('board-hidden-columns')
      await expect.poll(() => written.at(-1)?.board.hiddenColumns).toEqual(['Lead'])
    })

    it('says so when every column is hidden, with a way to show them all', async () => {
      chooseStage([null, 'Lead', 'Won'])
      const wrapper = await board([COMPANY, STAGE])

      expect(wrapper.text()).toContain('Every column is hidden')
      const showAll = wrapper
        .findAll('button')
        .find((button) => button.text() === 'Show all columns')
      await showAll!.trigger('click')

      await expect.poll(() => columnNames(wrapper)).toEqual(['No Stage', 'Lead', 'Won'])
      await expect.poll(() => written.at(-1)?.board.hiddenColumns).toEqual([])
    })

    it('states an empty view as the table does, with the way out of a narrowed one', async () => {
      chooseStage()
      boardResponse = boardOf([
        { value: null, count: 0, records: [] },
        { value: 'Lead', count: 0, records: [] },
      ])
      const wrapper = await board([COMPANY, STAGE], { isNarrowed: true })

      const empty = wrapper.get('.records-board-view__empty')
      expect(empty.attributes('role')).toBe('status')
      expect(empty.text()).toContain('No records yet')
      expect(desktopColumns(wrapper)).toHaveLength(0)
      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Show all records')!
        .trigger('click')
      expect(wrapper.emitted('clearNarrowing')).toHaveLength(1)
    })

    it('says the board failed to load, and loads it again on Retry', async () => {
      chooseStage()
      shouldBoardFail = true
      const wrapper = await board([COMPANY, STAGE])

      expect(wrapper.get('[role="alert"]').text()).toContain('Couldn’t load the board.')
      expect(wrapper.find('.records-board-view__summary').exists()).toBe(false)

      shouldBoardFail = false
      const failedRequestCount = boardRequestCount
      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Try again')!
        .trigger('click')

      await expect.poll(() => columnNames(wrapper)).toEqual(['No Stage', 'Lead', 'Won'])
      expect(boardRequestCount).toBe(failedRequestCount + 1)
    })

    it('gives a phone a tab per shown column, opening on the first holding records', async () => {
      chooseStage(['Lead'])
      const wrapper = await board([COMPANY, STAGE])

      const tabs = wrapper.findAll('[role="tab"]')
      expect(tabs.map((tab) => tab.text())).toEqual(['No Stage1', 'Won12'])
      expect(tabs[0]!.attributes('aria-selected')).toBe('true')
      expect(wrapper.get('[role="tabpanel"] h3').text()).toBe('No Stage')

      await tabs[1]!.trigger('click')
      expect(wrapper.get('[role="tabpanel"] h3').text()).toBe('Won')
    })
  })

  describe('writing', () => {
    const menuItems = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    const itemNamed = (name: string) =>
      menuItems().find((item) => item.textContent?.replace(/\s+/g, ' ').trim().startsWith(name))
    const cardMenu = (wrapper: TBoard, number: number) =>
      desktopColumns(wrapper)
        .flatMap((section) => section.findAll(`button[aria-label="Actions for #${number}"]`))
        .at(0)!

    async function openMoveList(wrapper: TBoard, number: number) {
      await cardMenu(wrapper, number).trigger('click')
      await nextTick()
      menuItems()
        .find((item) => item.classList.contains('record-board-card-menu__wide-only'))!
        .click()
      await nextTick()
    }

    it('moves a card from its menu, focusing it in its new column and saying so', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])

      await openMoveList(wrapper, 1)
      expect(document.querySelector('[role="menu"]')?.getAttribute('aria-label')).toBe('Move #1 to')
      expect(
        menuItems().map((item) => item.querySelector('.record-board-card-menu__name')?.textContent),
      ).toEqual(['No Stage', 'Lead'])
      expect(document.activeElement).toBe(menuItems()[0])

      itemNamed('Lead')!.click()

      await expect
        .poll(() =>
          desktopColumns(wrapper)[1]!
            .findAll('li a')
            .map((a) => a.text()),
        )
        .toEqual(['Acme'])
      expect(desktopColumns(wrapper)[2]!.get('.record-board-column__count').text()).toBe(
        '11 records',
      )
      await expect
        .poll(() => document.activeElement?.getAttribute('aria-label'))
        .toBe('Actions for #1')
      expect(desktopColumns(wrapper)[1]!.element.contains(document.activeElement)).toBe(true)
      expect(patchBodies).toEqual([{ stage: 'Lead' }])
      await expect
        .poll(() => wrapper.get('.records-board-view__note').text())
        .toBe('Moved #1 to Lead')
    })

    it('puts a refused card back and says why in an alert', async () => {
      chooseStage()
      patchFailure = { statusCode: 412, statusMessage: 'Someone else changed this record.' }
      const wrapper = await board([COMPANY, STAGE])

      await openMoveList(wrapper, 1)
      itemNamed('Lead')!.click()

      await expect
        .poll(() => wrapper.find('.records-board-view__move-failed').text())
        .toBe('Couldn’t move #1: Someone else changed this record.')
      expect(
        desktopColumns(wrapper)[2]!
          .findAll('li a')
          .map((a) => a.text()),
      ).toContain('Acme')
      expect(wrapper.get('.records-board-view__note').text()).toBe('')
    })

    it('offers no «No {field}» to a required field, nor a `+` on it', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, { ...STAGE, required: true }])

      expect(desktopColumns(wrapper)[0]!.find('button[aria-label^="Add a record"]').exists()).toBe(
        false,
      )
      await openMoveList(wrapper, 1)
      expect(
        menuItems().map((item) => item.querySelector('.record-board-card-menu__name')?.textContent),
      ).toEqual(['Lead'])
    })

    it('offers neither Edit nor Move to on a record the member may not change', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE], { canEdit: (row) => row.id !== 'rec_1' })

      await cardMenu(wrapper, 1).trigger('click')
      await nextTick()
      expect(menuItems().map((item) => item.textContent?.trim())).toEqual(['Open', 'Delete'])
      expect(desktopColumns(wrapper)[2]!.findAll('article')[0]!.classes()).not.toContain(
        'record-board-card--draggable',
      )
    })

    it('moves nothing and adds to no column while the grouping field is read-only', async () => {
      chooseStage()
      useFieldsStore().readOnlyFieldIds = new Set([STAGE.id])
      const wrapper = await board([COMPANY, STAGE])

      expect(wrapper.find('button[aria-label^="Add a record"]').exists()).toBe(false)
      await cardMenu(wrapper, 1).trigger('click')
      await nextTick()
      expect(itemNamed('Move to')).toBeUndefined()
      expect(itemNamed('Edit')).toBeDefined()
    })

    it('adds a record to a column with that column’s value', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])

      await wrapper.get('button[aria-label="Add a record to Lead"]').trigger('click')
      await desktopColumns(wrapper)[0]!
        .get('button[aria-label="Add a record to No Stage"]')
        .trigger('click')

      expect(wrapper.emitted('create')).toEqual([[{ stage: 'Lead' }], [{ stage: null }]])
    })

    it('hands Edit and Delete to the page', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])

      await cardMenu(wrapper, 1).trigger('click')
      await nextTick()
      itemNamed('Edit')!.click()
      await cardMenu(wrapper, 1).trigger('click')
      await nextTick()
      itemNamed('Delete')!.click()

      expect(wrapper.emitted('edit')).toEqual([[ACME]])
      expect(wrapper.emitted('delete')).toEqual([[ACME]])
    })

    it('keeps a phone on its tab when the move empties it', async () => {
      chooseStage()
      const wrapper = await board([COMPANY, STAGE])
      const panel = () => wrapper.get('[role="tabpanel"]')
      expect(panel().get('h3').text()).toBe('No Stage')

      await panel().get('button[aria-label="Actions for #9"]').trigger('click')
      await nextTick()
      menuItems()
        .find((item) => item.classList.contains('record-board-card-menu__compact-only'))!
        .click()
      await nextTick()
      const findWon = () =>
        [...document.querySelectorAll<HTMLElement>('.record-board-card-menu__sheet-target')].find(
          (button) => button.textContent?.includes('Won'),
        )
      await expect.poll(findWon).toBeDefined()
      findWon()!.click()

      await expect.poll(() => panel().find('li').exists()).toBe(false)
      expect(panel().get('h3').text()).toBe('No Stage')
    })
  })
})
