import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import RecordsColumnsPanel from '~/components/features/records/RecordsColumnsPanel.vue'
import type { TLoadStatus } from '~/types/load-status'
import { buildLayoutColumns, setColumnHidden, type ILayoutColumn } from '~/utils/column-layout'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import { buildQueryColumns } from '#shared/utils/filter'
import { numberField, textField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

const COLUMNS = buildLayoutColumns(
  buildQueryColumns([
    textField('company', { name: 'Company' }),
    numberField('value', { name: 'Value' }),
  ]),
  [],
)

interface IPanelProps {
  columns?: ILayoutColumn[]
  isDefault?: boolean
  status?: TLoadStatus
}

async function panel(props: IPanelProps = {}) {
  const wrapper = await mountTracked(RecordsColumnsPanel, {
    attachTo: document.body,
    props: {
      columns: props.columns ?? COLUMNS,
      isDefault: props.isDefault ?? true,
      status: props.status ?? 'ready',
    },
  })
  await wrapper.get('button[aria-haspopup="dialog"]').trigger('click')
  await nextTick()
  return wrapper
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const button = (name: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
    (candidate) =>
      candidate.getAttribute('aria-label') === name || candidate.textContent?.trim() === name,
  )
const checkbox = (name: string) =>
  [...document.querySelectorAll<HTMLLabelElement>('[role="dialog"] label')]
    .find((label) => label.textContent?.trim() === name)
    ?.querySelector('input')

type TPanel = Awaited<ReturnType<typeof panel>>

function lastColumns(wrapper: TPanel): ILayoutColumn[] {
  const events = wrapper.emitted('update:columns') ?? []
  return events.at(-1)?.[0] as ILayoutColumn[]
}

describe('RecordsColumnsPanel', () => {
  afterEach(unmountAll)

  it('opens a dialog listing every column but the pinned record number, which it names as fixed', async () => {
    await panel()

    expect(dialog()?.getAttribute('aria-label')).toBe('Columns')
    expect(dialog()?.textContent).toContain('Always shown')
    expect(
      [...dialog()!.querySelectorAll('label')].map((label) => label.textContent?.trim()),
    ).toEqual(['Company', 'Value', 'Created at', 'Updated at'])
  })

  it('moves focus into the dialog', async () => {
    await panel()

    expect(dialog()?.contains(document.activeElement)).toBe(true)
  })

  it('hides a column from its checkbox', async () => {
    const wrapper = await panel()

    checkbox('Value')!.click()
    await nextTick()

    const value = lastColumns(wrapper).find((column) => column.field.key === 'value')
    expect(value?.hidden).toBe(true)
  })

  it('sets a width from a preset, and the panel stays open while one is picked', async () => {
    const wrapper = await panel()

    const control = dialog()!.querySelector<HTMLElement>('[id^="columns-width-company"]')
    control!.closest('.base-select')!.querySelector<HTMLElement>('.base-select__control')!.click()
    await nextTick()
    await nextTick()
    const narrow = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
      (option) => option.textContent?.trim() === 'Narrow',
    )
    narrow!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    narrow!.click()
    await nextTick()

    expect(lastColumns(wrapper).find((column) => column.field.key === 'company')?.width).toBe(120)
    expect(dialog()).not.toBeNull()
  })

  it('offers a dragged width back as its own option', async () => {
    const columns = COLUMNS.map((column) =>
      column.field.key === 'company' ? { ...column, width: 236 } : column,
    )
    await panel({ columns, isDefault: false })

    const control = dialog()!
      .querySelector('[id^="columns-width-company"]')!
      .closest('.base-select')!
    expect(control.textContent).toContain('236 px')
  })

  it('moves a column up and down, and cannot move past either end', async () => {
    const wrapper = await panel()

    expect(button('Move Company up')?.disabled).toBe(true)
    expect(button('Move Updated at down')?.disabled).toBe(true)

    button('Move Value up')!.click()
    await nextTick()

    expect(lastColumns(wrapper).map((column) => column.field.key)).toEqual([
      'value',
      'company',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
  })

  it('keeps focus on the move button that moved its column, or the other one at an end', async () => {
    // The page feeds each change straight back, as `v-model` would
    const Host = defineComponent({
      setup() {
        const columns = shallowRef(COLUMNS)
        return () =>
          h(RecordsColumnsPanel, {
            columns: columns.value,
            isDefault: true,
            status: 'ready',
            'onUpdate:columns': (next: ILayoutColumn[]) => {
              columns.value = next
            },
          })
      },
    })
    const wrapper = await mountTracked(Host, { attachTo: document.body })
    await wrapper.get('button[aria-haspopup="dialog"]').trigger('click')
    await nextTick()

    async function press(name: string) {
      button(name)!.focus()
      button(name)!.click()
      await flushPromises()
    }

    await press('Move Created at up')
    expect(document.activeElement).toBe(button('Move Created at up'))

    await press('Move Created at up')
    expect(button('Move Created at up')?.disabled).toBe(true)
    expect(document.activeElement).toBe(button('Move Created at down'))

    await press('Move Company down')
    expect(document.activeElement).toBe(button('Move Company down'))
  })

  it('names how many columns are shown, and counts the hidden ones on its trigger', async () => {
    const wrapper = await panel({
      columns: setColumnHidden(COLUMNS, 'value', true),
      isDefault: false,
    })

    expect(dialog()?.textContent).toContain('3 of 4 columns shown')
    expect(wrapper.get('button[aria-haspopup="dialog"]').text()).toContain('1 hidden')
  })

  it('offers a reset only for a layout that differs from the default', async () => {
    await panel()
    expect(button('Reset to default')).toBeUndefined()

    unmountAll()
    const wrapper = await panel({ isDefault: false })
    button('Reset to default')!.click()

    expect(wrapper.emitted('reset')).toHaveLength(1)
  })

  it('says a failed layout and offers to try again instead of the list', async () => {
    const wrapper = await panel({ status: 'failed' })

    expect(dialog()?.textContent).toContain('couldn’t be loaded')
    expect(checkbox('Company')).toBeUndefined()

    button('Try again')!.click()
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('says it is loading rather than offering controls that cannot act yet', async () => {
    await panel({ status: 'loading' })

    expect(dialog()?.querySelector('[role="status"]')?.textContent).toContain('Loading')
    expect(checkbox('Company')).toBeUndefined()
  })

  it('closes on Escape and returns focus to its trigger', async () => {
    const wrapper = await panel()

    dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()

    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(wrapper.get('button[aria-haspopup="dialog"]').element)
  })
})
