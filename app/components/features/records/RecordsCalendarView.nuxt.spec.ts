import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody } from 'h3'
import { setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { useNuxtApp } from '#imports'
import RecordsCalendarView from '~/components/features/records/RecordsCalendarView.vue'
import { chooseLabel, labels, openWithin } from '~/components/ui/BaseSelect/select-harness'
import { useFieldsStore } from '~/stores/fields'
import { useViewSettingsStore } from '~/stores/view-settings'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'
import type { ITableViewSettings } from '#shared/types/view-settings'
import { dateField, textField } from '~~/test/fixtures'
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

const RENEWAL = dateField('renewal', { name: 'Renewal' })

async function calendar(fields: IField[]) {
  useFieldsStore().fields = fields
  await useViewSettingsStore().fetchSettings(WS, '1')
  return mountTracked(RecordsCalendarView, { attachTo: document.body })
}

describe('RecordsCalendarView', () => {
  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    stored = DEFAULT_TABLE_VIEW_SETTINGS
    written = []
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
})
