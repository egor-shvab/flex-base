import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { getQuery, readBody } from 'h3'
import { setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { useNuxtApp } from '#imports'
import RecordsCalendarView from '~/components/features/records/RecordsCalendarView.vue'
import { chooseLabel, labels, openWithin } from '~/components/ui/BaseSelect/select-harness'
import { useFieldsStore } from '~/stores/fields'
import { useRecordCalendarStore } from '~/stores/record-calendar'
import { useViewSettingsStore } from '~/stores/view-settings'
import { buildMonthGrid } from '~/utils/calendar'
import { buildLayoutColumns } from '~/utils/column-layout'
import { DEFAULT_SORT_DIRECTION, DEFAULT_SORT_KEY } from '#shared/constants/filter'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'
import type { IRecordCalendar, IRecordPage, IRecordQueryState } from '#shared/types/record'
import type { ITableViewSettings } from '#shared/types/view-settings'
import { buildQueryColumns } from '#shared/utils/filter'
import { dateField, record, selectField, textField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

const WS = 'k3f9x2m8qa'
const PATH = `/api/workspaces/${WS}/tables/1/view-settings`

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

let calendarResponse: IRecordCalendar
let listQueries: Record<string, unknown>[] = []
let listResponse: IRecordPage

registerEndpoint(`/api/workspaces/${WS}/tables/1/records/calendar`, {
  method: 'GET',
  handler: () => calendarResponse,
})
registerEndpoint(`/api/workspaces/${WS}/tables/1/records`, {
  method: 'GET',
  handler: (event) => {
    listQueries.push(getQuery(event))
    return listResponse
  },
})

const RENEWAL = dateField('renewal', { name: 'Renewal' })
const COMPANY = textField('company', { name: 'Company' })
const STAGE = selectField([{ value: 'Won', color: 'green' }], { name: 'Stage' })
const QUERY: IRecordQueryState = {
  page: 1,
  sort: { key: DEFAULT_SORT_KEY, direction: DEFAULT_SORT_DIRECTION },
  filters: {},
  search: '',
}
const ANCHOR = '2026-05-12'

const DAY_RECORDS = ['Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli'].map((company, index) =>
  record({ id: `rec_${index + 1}`, number: index + 1, data: { company, stage: 'Won' } }),
)

function calendarOf(): IRecordCalendar {
  return {
    days: [{ date: ANCHOR, count: 5, records: DAY_RECORDS.slice(0, 3) }],
    monthCount: 5,
    outsideCount: 4,
    outsideCapped: false,
    undatedCount: 1,
    undatedCapped: false,
    linkedRecords: {},
    referencedUsers: {},
    referencedFiles: {},
  }
}

async function calendar(fields: IField[]) {
  useFieldsStore().fields = fields
  await useViewSettingsStore().fetchSettings(WS, '1')
  return mountTracked(RecordsCalendarView, {
    attachTo: document.body,
    props: {
      workspaceAddress: WS,
      tableAddress: '1',
      tableNumber: 1,
      query: QUERY,
      anchorDate: ANCHOR,
      todayDate: '2026-05-20',
      layoutColumns: buildLayoutColumns(buildQueryColumns(fields), []),
    },
  })
}

/** A calendar dated by Renewal with its month read, as the page leaves it. */
async function shownCalendar(colourFieldKey: string | null = null) {
  stored = {
    ...DEFAULT_TABLE_VIEW_SETTINGS,
    calendar: { fieldKey: 'renewal', colourFieldKey },
  }
  await useRecordCalendarStore().fetchCalendar(
    { workspaceAddress: WS, tableAddress: '1', dateFieldKey: 'renewal' },
    QUERY,
    buildMonthGrid(ANCHOR).window,
  )
  return calendar([COMPANY, RENEWAL, STAGE])
}

function chipsOf(wrapper: Awaited<ReturnType<typeof calendar>>) {
  return wrapper.findAll('.records-calendar-view__chip')
}

describe('RecordsCalendarView', () => {
  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    stored = DEFAULT_TABLE_VIEW_SETTINGS
    written = []
    calendarResponse = calendarOf()
    listResponse = {
      records: DAY_RECORDS,
      total: 5,
      totalCapped: false,
      page: 1,
      pageSize: 50,
      linkedRecords: {},
      referencedUsers: {},
      referencedFiles: {},
    }
    listQueries = []
    useRecordCalendarStore().clearState()
  })

  afterEach(unmountAll)

  it('asks for a date field, always offering Created and Updated', async () => {
    const wrapper = await calendar([textField()])

    expect(wrapper.text()).toContain('Choose a date field')
    await openWithin(wrapper.element)
    expect(labels()).toEqual(['Created at', 'Updated at'])
  })

  it('saves the field chosen and shows it in the toolbar', async () => {
    const wrapper = await calendar([RENEWAL])

    await openWithin(wrapper.element)
    await chooseLabel('Renewal')

    expect(wrapper.get('.base-card__header').text()).toContain('Dated by')
    expect(wrapper.get('.base-card__header .base-select__value').text()).toBe('Renewal')
    await expect
      .poll(() => written.map((settings) => settings.calendar.fieldKey))
      .toEqual(['renewal'])
  })

  it('asks again when the saved field no longer places records on a day', async () => {
    stored = {
      ...DEFAULT_TABLE_VIEW_SETTINGS,
      calendar: { fieldKey: 'renewal', colourFieldKey: null },
    }

    const wrapper = await calendar([
      dateField('renewal', { name: 'Renewal', options: { datePrecision: 'month' } }),
    ])

    expect(wrapper.text()).toContain('Choose a date field')
  })

  it('shows a day’s first records as links to their dialogs, and the month’s counts', async () => {
    const wrapper = await shownCalendar()

    expect(chipsOf(wrapper).map((chip) => chip.text())).toEqual(['Acme', 'Globex', 'Initech'])
    expect(chipsOf(wrapper)[0]?.attributes('href')).toContain('detail=1.1')
    expect(wrapper.text()).toContain('5 of 10 records dated here')
    expect(wrapper.text()).toContain('4 records · 1 without a date')
  })

  it('moves a month either way, and back to today’s', async () => {
    const wrapper = await shownCalendar()

    await wrapper.get('button[aria-label="Previous month"]').trigger('click')
    await wrapper.get('button[aria-label="Next month"]').trigger('click')
    const today = wrapper.findAll('button').find((button) => button.text() === 'Today')
    await today?.trigger('click')

    expect(wrapper.emitted('navigate')).toEqual([['2026-04-01'], ['2026-06-01'], [null]])
  })

  it('opens the day’s full list from +N more, read from the records list', async () => {
    const wrapper = await shownCalendar()

    const more = wrapper.get('.records-calendar-view__more')
    expect(more.text()).toContain('+2 more')
    await more.trigger('click')

    const dialog = await expect
      .poll(() => document.querySelector('[role="dialog"]'))
      .not.toBeNull()
      .then(() => document.querySelector<HTMLElement>('[role="dialog"]')!)
    expect(dialog.getAttribute('aria-label')).toBe('Tuesday, 12 May')
    await expect.poll(() => dialog.querySelectorAll('.record-calendar-row').length).toBe(5)
    expect(listQueries).toHaveLength(1)
    expect(listQueries[0]).toMatchObject({ sort: 'renewal', dir: 'asc' })
  })

  it('tints chips by the Colour field, and leaves them neutral with None', async () => {
    const tinted = await shownCalendar('stage')
    expect(chipsOf(tinted)[0]?.classes()).toContain('records-calendar-view__chip--tinted')
    unmountAll()

    const neutral = await shownCalendar(null)
    expect(chipsOf(neutral)[0]?.classes()).not.toContain('records-calendar-view__chip--tinted')
    expect(
      neutral.findAll('.base-card__header .base-select__value').map((value) => value.text()),
    ).toEqual(['Renewal', 'None'])
  })
})
