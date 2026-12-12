import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import BaseTooltip from '~/components/ui/BaseTooltip.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

const TOOLTIP_DELAY_MS = 400

function findTooltip() {
  return document.body.querySelector('.base-tooltip')
}

async function mountTooltip(shouldShow: () => boolean = () => true) {
  const anchor = document.createElement('button')
  document.body.append(anchor)
  const anchorRef = shallowRef<HTMLElement>(anchor)

  await mountTracked(
    defineComponent({
      setup: () => () => h(BaseTooltip, { anchor: anchorRef.value, shouldShow }, () => 'Clients'),
    }),
  )
  // Only now: `mountSuspended` itself awaits real timers
  vi.useFakeTimers()

  return anchor
}

/** The flag's watcher schedules its timer on the next flush, so the clock moves after it. */
async function waitPastDelay() {
  await nextTick()
  vi.advanceTimersByTime(TOOLTIP_DELAY_MS)
  await nextTick()
}

describe('BaseTooltip', () => {
  afterEach(() => {
    unmountAll()
    vi.useRealTimers()
    document.body.querySelectorAll('button').forEach((button) => button.remove())
  })

  it('shows beside a hovered anchor only after its delay, hidden from assistive tech', async () => {
    const anchor = await mountTooltip()

    anchor.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await nextTick()
    expect(findTooltip()).toBeNull()

    await waitPastDelay()
    expect(findTooltip()?.textContent).toBe('Clients')
    expect(findTooltip()?.getAttribute('aria-hidden')).toBe('true')

    anchor.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
    await waitPastDelay()
    expect(findTooltip()).toBeNull()
  })

  it('shows for keyboard focus as well', async () => {
    const anchor = await mountTooltip()

    anchor.dispatchEvent(new FocusEvent('focusin'))
    await waitPastDelay()

    expect(findTooltip()).not.toBeNull()
  })

  it('ignores a tap', async () => {
    const anchor = await mountTooltip()

    anchor.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }))
    await waitPastDelay()

    expect(findTooltip()).toBeNull()
  })

  it('hides on Escape and stays hidden until the anchor is left and entered again', async () => {
    const anchor = await mountTooltip()

    anchor.dispatchEvent(new FocusEvent('focusin'))
    await waitPastDelay()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await waitPastDelay()
    expect(findTooltip()).toBeNull()

    anchor.dispatchEvent(new FocusEvent('focusout'))
    anchor.dispatchEvent(new FocusEvent('focusin'))
    await waitPastDelay()
    expect(findTooltip()).not.toBeNull()
  })

  it('lets the key through for whatever else listens to it', async () => {
    const anchor = await mountTooltip()
    const onKeydown = vi.fn()
    window.addEventListener('keydown', onKeydown)

    anchor.dispatchEvent(new FocusEvent('focusin'))
    await waitPastDelay()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

    expect(onKeydown).toHaveBeenCalledOnce()
    window.removeEventListener('keydown', onKeydown)
  })

  it('stays up while the pointer crosses from the anchor onto it', async () => {
    const anchor = await mountTooltip()

    anchor.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await waitPastDelay()
    anchor.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
    await nextTick()
    findTooltip()?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await waitPastDelay()

    expect(findTooltip()).not.toBeNull()
  })

  it('does not come back on its own once the pointer has left it', async () => {
    const anchor = await mountTooltip()

    anchor.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await waitPastDelay()
    anchor.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
    await nextTick()
    findTooltip()?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await nextTick()
    findTooltip()?.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
    await waitPastDelay()
    expect(findTooltip()).toBeNull()

    await waitPastDelay()
    expect(findTooltip()).toBeNull()
  })

  it('hides on a press, and the focus the click leaves does not bring it back', async () => {
    const anchor = await mountTooltip()

    anchor.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await waitPastDelay()
    anchor.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse' }))
    anchor.dispatchEvent(new FocusEvent('focusin'))
    anchor.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
    await waitPastDelay()
    expect(findTooltip()).toBeNull()

    anchor.dispatchEvent(new FocusEvent('focusout'))
    anchor.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    await waitPastDelay()
    expect(findTooltip()).not.toBeNull()
  })

  it('asks shouldShow as it shows, not when the anchor was entered', async () => {
    let isLabelCut = true
    const anchor = await mountTooltip(() => isLabelCut)

    anchor.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    isLabelCut = false
    await waitPastDelay()

    expect(findTooltip()).toBeNull()
  })

  it('stays away while shouldShow says no', async () => {
    const anchor = await mountTooltip(() => false)

    anchor.dispatchEvent(new FocusEvent('focusin'))
    await waitPastDelay()

    expect(findTooltip()).toBeNull()
  })
})
