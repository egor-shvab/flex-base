import { afterEach, describe, expect, it } from 'vitest'
import BaseReorderList from '~/components/ui/BaseReorderList.vue'
import type { IReorderItem } from '~/types/reorder-list'
import { mountTracked, unmountAll } from '~~/test/mount'

function item(key: string, overrides: Partial<IReorderItem> = {}): IReorderItem {
  return { key, label: key, isChecked: true, isCheckable: true, isMovable: true, ...overrides }
}

async function list(items: IReorderItem[]) {
  return mountTracked(BaseReorderList, {
    attachTo: document.body,
    props: { items, idPrefix: 'demo' },
  })
}

type TList = Awaited<ReturnType<typeof list>>

const moveButton = (wrapper: TList, name: string) =>
  wrapper.get<HTMLButtonElement>(`button[aria-label="Move ${name}"]`)

describe('BaseReorderList', () => {
  afterEach(unmountAll)

  it('says which row was turned on or off', async () => {
    const wrapper = await list([item('Company'), item('Value', { isChecked: false })])

    await wrapper.get('#demo-Value').setValue(true)
    await wrapper.get('#demo-Company').setValue(false)

    expect(wrapper.emitted('toggle')).toEqual([
      [expect.objectContaining({ key: 'Value' }), true],
      [expect.objectContaining({ key: 'Company' }), false],
    ])
  })

  it('moves a row by one place either way, never past an end', async () => {
    const wrapper = await list([item('Company'), item('Value')])

    expect(moveButton(wrapper, 'Company up').element.disabled).toBe(true)
    expect(moveButton(wrapper, 'Value down').element.disabled).toBe(true)
    await moveButton(wrapper, 'Company down').trigger('click')

    expect(wrapper.emitted('move')).toEqual([[expect.objectContaining({ key: 'Company' }), 1]])
  })

  it('moves a row only past another that can move, and offers no move to one that cannot', async () => {
    const wrapper = await list([
      item('Company'),
      item('Value', { isChecked: false, isMovable: false }),
    ])

    expect(moveButton(wrapper, 'Company down').element.disabled).toBe(true)
    expect(wrapper.find('button[aria-label="Move Value up"]').exists()).toBe(false)
  })

  it('keeps a row that is off from being turned on while it may not be', async () => {
    const wrapper = await list([
      item('Company', { isCheckable: false }),
      item('Value', { isChecked: false, isCheckable: false }),
    ])

    expect(wrapper.get<HTMLInputElement>('#demo-Company').element.disabled).toBe(false)
    expect(wrapper.get<HTMLInputElement>('#demo-Value').element.disabled).toBe(true)
  })
})
