import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import BasePopover from '~/components/ui/BasePopover.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

/** Render functions, since `vue` is the runtime-only build here. */
const Host = defineComponent({
  setup() {
    return () =>
      h(
        BasePopover,
        { label: 'Columns' },
        {
          trigger: ({
            triggerAttrs,
            setTriggerRef,
            toggle,
          }: {
            triggerAttrs: Record<string, unknown>
            setTriggerRef: (el: Element | ComponentPublicInstance | null) => void
            toggle: () => void
          }) =>
            h(
              'button',
              { ...triggerAttrs, ref: setTriggerRef, class: 'trigger', onClick: toggle },
              'Columns',
            ),
          default: ({ dismiss }: { dismiss: () => void }) => [
            h('button', { disabled: true }, 'Not yet'),
            h('button', { class: 'first' }, 'First'),
            h('button', { class: 'close', onClick: dismiss }, 'Close'),
          ],
        },
      )
  },
})

async function popover() {
  const wrapper = await mountTracked(Host, { attachTo: document.body })
  return wrapper
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')

async function open(wrapper: Awaited<ReturnType<typeof popover>>) {
  await wrapper.get('.trigger').trigger('click')
  await nextTick()
  await nextTick()
}

describe('BasePopover', () => {
  afterEach(unmountAll)

  it('says its trigger opens a dialog, and shows nothing until it does', async () => {
    const wrapper = await popover()

    expect(wrapper.get('.trigger').attributes()).toMatchObject({
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
    })
    expect(dialog()).toBeNull()
  })

  it('opens a named dialog the trigger controls, focus on its first enabled control', async () => {
    const wrapper = await popover()

    await open(wrapper)

    expect(dialog()?.getAttribute('aria-label')).toBe('Columns')
    expect(wrapper.get('.trigger').attributes('aria-controls')).toBe(dialog()?.id)
    expect(document.activeElement).toBe(dialog()?.querySelector('.first'))
  })

  it('closes on Escape, handing focus back to the trigger', async () => {
    const wrapper = await popover()
    await open(wrapper)

    dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()

    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(wrapper.get('.trigger').element)
  })

  it('lets its content close it', async () => {
    const wrapper = await popover()
    await open(wrapper)

    dialog()!.querySelector<HTMLButtonElement>('.close')!.click()
    await nextTick()

    expect(dialog()).toBeNull()
  })

  it('closes on a pointerdown outside', async () => {
    const wrapper = await popover()
    await open(wrapper)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()

    expect(dialog()).toBeNull()
  })
})
