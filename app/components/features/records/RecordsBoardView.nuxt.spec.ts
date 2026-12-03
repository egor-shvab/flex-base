import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody } from 'h3'
import { setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { useNuxtApp } from '#imports'
import RecordsBoardView from '~/components/features/records/RecordsBoardView.vue'
import { chooseLabel, labels, openWithin } from '~/components/ui/BaseSelect/select-harness'
import { useFieldsStore } from '~/stores/fields'
import { useViewSettingsStore } from '~/stores/view-settings'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'
import type { ITableViewSettings } from '#shared/types/view-settings'
import { asMultiple, selectField, textField } from '~~/test/fixtures'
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

async function board(fields: IField[], settingsTo: string | null = SETTINGS_TO) {
  useFieldsStore().fields = fields
  await useViewSettingsStore().fetchSettings(WS, '1')
  return mountTracked(RecordsBoardView, { props: { settingsTo }, attachTo: document.body })
}

describe('RecordsBoardView', () => {
  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    stored = DEFAULT_TABLE_VIEW_SETTINGS
    written = []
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
      const wrapper = await board([textField()], null)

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
    stored = { ...DEFAULT_TABLE_VIEW_SETTINGS, board: { fieldKey: 'stage', hiddenColumns: [] } }

    const wrapper = await board([asMultiple(STAGE), selectField(['A'], { key: 'tier' })])

    expect(wrapper.text()).toContain('Choose a field to group by')
  })
})
