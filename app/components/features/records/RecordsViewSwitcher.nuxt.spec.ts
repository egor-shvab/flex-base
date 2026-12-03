import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError, readBody } from 'h3'
import { setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { useNuxtApp } from '#imports'
import RecordsViewSwitcher from '~/components/features/records/RecordsViewSwitcher.vue'
import { useViewSettingsStore } from '~/stores/view-settings'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { ITableViewSettings } from '#shared/types/view-settings'
import { mountTracked, unmountAll } from '~~/test/mount'

const WS = 'k3f9x2m8qa'
const PATH = `/api/workspaces/${WS}/tables/1/view-settings`

let shouldLoadFail = false
let written: ITableViewSettings[] = []

registerEndpoint(PATH, {
  method: 'GET',
  handler: () => {
    if (shouldLoadFail) throw createError({ statusCode: 500, statusMessage: 'Boom' })
    return { settings: DEFAULT_TABLE_VIEW_SETTINGS }
  },
})
registerEndpoint(PATH, {
  method: 'PUT',
  handler: async (event) => {
    const settings = await readBody<ITableViewSettings>(event)
    written.push(settings)
    return { settings }
  },
})

async function switcher() {
  await useViewSettingsStore().fetchSettings(WS, '1')
  return mountTracked(RecordsViewSwitcher, { attachTo: document.body })
}

type TSwitcher = Awaited<ReturnType<typeof switcher>>

const radios = (wrapper: TSwitcher) => wrapper.findAll('[role="radio"]')

describe('RecordsViewSwitcher', () => {
  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    shouldLoadFail = false
    written = []
  })

  afterEach(unmountAll)

  it('offers the three views, the saved one chosen', async () => {
    const wrapper = await switcher()

    expect(wrapper.get('[role="radiogroup"]').attributes('aria-label')).toBe('View')
    expect(radios(wrapper).map((radio) => radio.text())).toEqual(['Table', 'Calendar', 'Kanban'])
    expect(radios(wrapper).map((radio) => radio.attributes('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ])
  })

  it('saves the view chosen and shows it at once', async () => {
    const wrapper = await switcher()

    await radios(wrapper)[1]!.trigger('click')

    expect(useViewSettingsStore().settings.view).toBe('CALENDAR')
    await expect.poll(() => written.map((settings) => settings.view)).toEqual(['CALENDAR'])
  })

  it('moves to the next view with an arrow key', async () => {
    const wrapper = await switcher()

    await wrapper.get('[role="radiogroup"]').trigger('keydown', { key: 'ArrowRight' })

    expect(useViewSettingsStore().settings.view).toBe('CALENDAR')
  })

  it('is absent while the settings are not loaded, since no choice could be kept', async () => {
    shouldLoadFail = true
    const wrapper = await switcher()

    expect(useViewSettingsStore().status).toBe('failed')
    expect(wrapper.find('[role="radiogroup"]').exists()).toBe(false)
  })
})
