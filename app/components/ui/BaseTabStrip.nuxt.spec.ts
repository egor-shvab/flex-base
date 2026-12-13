import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import BaseTabStrip from '~/components/ui/BaseTabStrip.vue'
import type { ITabStripTab } from '~/types/select'
import { mountTracked, unmountAll } from '~~/test/mount'

const TABS: ITabStripTab[] = [
  { key: '', label: 'No Stage', count: 0, color: null },
  { key: 'lead', label: 'Lead', count: 12, color: 'blue' },
  { key: 'won', label: 'Won', count: 3 },
]

function strip(modelValue = 'lead') {
  return mountTracked(BaseTabStrip, {
    props: {
      id: 'board-tabs',
      label: 'Columns',
      tabs: TABS,
      modelValue,
      'onUpdate:modelValue': (key: string) => wrapper.setProps({ modelValue: key }),
    },
    slots: { default: () => h('p', 'Panel') },
    attachTo: document.body,
  }).then((mounted) => (wrapper = mounted))
}

let wrapper: Awaited<ReturnType<typeof mountTracked<typeof BaseTabStrip>>>

const tabs = () => wrapper.findAll('[role="tab"]')
const selected = () => tabs().find((tab) => tab.attributes('aria-selected') === 'true')

async function press(key: string) {
  await wrapper.get('[role="tablist"]').trigger('keydown', { key })
}

describe('BaseTabStrip', () => {
  afterEach(unmountAll)

  it('is a named tablist whose selected tab labels the one panel', async () => {
    await strip()

    expect(wrapper.get('[role="tablist"]').attributes('aria-label')).toBe('Columns')
    expect(tabs().map((tab) => tab.text())).toEqual(['No Stage0', 'Lead12', 'Won3'])
    const panel = wrapper.get('[role="tabpanel"]')
    expect(panel.attributes('aria-labelledby')).toBe(selected()?.attributes('id'))
    expect(tabs().every((tab) => tab.attributes('aria-controls') === panel.attributes('id'))).toBe(
      true,
    )
    expect(panel.text()).toBe('Panel')
  })

  it('draws a dot only for a tab that names a hue or the neutral one', async () => {
    await strip()

    expect(tabs().map((tab) => tab.find('.base-dot').exists())).toEqual([true, true, false])
  })

  it('leaves only the selected tab in the tab order', async () => {
    await strip()

    expect(tabs().map((tab) => tab.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
  })

  it('selects a tab on click', async () => {
    await strip()

    await tabs()[2]!.trigger('click')

    expect(selected()?.text()).toBe('Won3')
  })

  it('moves selection and focus with the arrows, wrapping at either end', async () => {
    await strip()
    ;(tabs()[1]!.element as HTMLElement).focus()

    await press('ArrowRight')
    expect(selected()?.text()).toBe('Won3')
    expect(document.activeElement).toBe(tabs()[2]!.element)

    await press('ArrowRight')
    expect(selected()?.text()).toBe('No Stage0')

    await press('ArrowLeft')
    expect(selected()?.text()).toBe('Won3')
    expect(document.activeElement).toBe(tabs()[2]!.element)
  })

  it('jumps to the first and last tab with Home and End', async () => {
    await strip()
    ;(tabs()[1]!.element as HTMLElement).focus()

    await press('End')
    expect(selected()?.text()).toBe('Won3')

    await press('Home')
    expect(selected()?.text()).toBe('No Stage0')
    expect(document.activeElement).toBe(tabs()[0]!.element)
  })

  it('leaves every other key to the page', async () => {
    await strip()
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true })

    wrapper.get('[role="tablist"]').element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(selected()?.text()).toBe('Lead12')
  })
})
