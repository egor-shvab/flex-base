import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { useAnchoredPosition } from '~/composables/useAnchoredPosition'
import { track, unmountAll } from '~~/test/mount'

const VIEWPORT_HEIGHT = 800
const VIEWPORT_WIDTH = 1000

interface IRect {
  top: number
  bottom: number
  left: number
  width: number
}

function elementAt(rect: IRect, offsetWidth = rect.width): HTMLElement {
  const element = document.createElement('div')

  element.getBoundingClientRect = () =>
    ({ ...rect, right: rect.left + rect.width, height: rect.bottom - rect.top }) as DOMRect
  Object.defineProperty(element, 'offsetWidth', { value: offsetWidth, configurable: true })

  return element
}

/**
 * Inside a component: teardown runs in `onBeforeUnmount`, which a bare `effectScope` never
 * registers. The return is captured from `setup`, since `wrapper.vm` unwraps refs.
 */
function host<T>(compose: () => T) {
  let value!: T

  const wrapper = track(
    mount(
      defineComponent({
        setup() {
          value = compose()

          return () => h('div')
        },
      }),
    ),
  )

  return { value, wrapper }
}

async function positionOf(
  anchorRect: IRect,
  options: Parameters<typeof useAnchoredPosition>[3] = {},
  panelWidth?: number,
) {
  const anchor = ref<HTMLElement | undefined>(elementAt(anchorRect))
  const panel = ref<HTMLElement | undefined>(
    elementAt({ top: 0, bottom: 0, left: 0, width: panelWidth ?? anchorRect.width }),
  )
  const isOpen = ref(false)

  const { value: style } = host(() => useAnchoredPosition(anchor, panel, isOpen, options))

  isOpen.value = true
  await nextTick()
  await nextTick()

  return { ...style.value }
}

describe('useAnchoredPosition', () => {
  afterEach(unmountAll)

  beforeEach(() => {
    window.innerHeight = VIEWPORT_HEIGHT
    window.innerWidth = VIEWPORT_WIDTH
  })

  afterEach(() => vi.restoreAllMocks())

  it('sits below the anchor when there is room', async () => {
    const style = await positionOf({ top: 100, bottom: 140, left: 200, width: 300 })

    expect(style.top).toBe('144px')
    expect(style.bottom).toBeUndefined()
    expect(style.left).toBe('200px')
  })

  it('caps maxHeight at the option, not at the space available', async () => {
    const style = await positionOf({ top: 100, bottom: 140, left: 200, width: 300 })

    expect(style.maxHeight).toBe('280px')
  })

  it('lowers maxHeight to the space actually left below', async () => {
    const style = await positionOf({ top: 50, bottom: 600, left: 200, width: 300 })

    expect(style.top).toBe('604px')
    expect(style.maxHeight).toBe('188px')
  })

  it('stays below whenever the panel still fits there', async () => {
    const style = await positionOf({ top: 400, bottom: 420, left: 0, width: 100 })

    expect(style.top).toBe('424px')
    expect(style.bottom).toBeUndefined()
  })

  it('stays below when neither side fits but below is the roomier one', async () => {
    const flipped = await positionOf({ top: 300, bottom: 600, left: 0, width: 100 })
    expect(flipped.bottom).toBe('504px')

    const stayed = await positionOf({ top: 50, bottom: 600, left: 0, width: 100 })
    expect(stayed.top).toBe('604px')
  })

  it('flips above when below does not fit and above is roomier', async () => {
    const style = await positionOf({ top: 700, bottom: 740, left: 200, width: 300 })

    expect(style.bottom).toBe(`${VIEWPORT_HEIGHT - 700 + 4}px`)
    expect(style.top).toBeUndefined()
    expect(style.maxHeight).toBe('280px')
  })

  it('clamps a panel that would overflow the right edge', async () => {
    const style = await positionOf({ top: 100, bottom: 140, left: 900, width: 400 })

    expect(style.left).toBe('592px')
  })

  it('clamps a panel that would overflow the left edge to the margin', async () => {
    const style = await positionOf({ top: 100, bottom: 140, left: -50, width: 200 })

    expect(style.left).toBe('8px')
  })

  it('measures against the panel’s own width by default', async () => {
    const style = await positionOf({ top: 100, bottom: 140, left: 800, width: 100 }, {}, 500)

    expect(style.left).toBe(`${VIEWPORT_WIDTH - 500 - 8}px`)
    expect(style.width).toBeUndefined()
  })

  it('gives the panel the anchor width when shouldMatchWidth is set', async () => {
    const style = await positionOf(
      { top: 100, bottom: 140, left: 200, width: 300 },
      {
        shouldMatchWidth: true,
      },
    )

    expect(style.width).toBe('300px')
    expect(style.left).toBe('200px')
  })

  describe("on the 'inline-end' side", () => {
    async function besidePositionOf(anchorRect: IRect, panelWidth: number, panelHeight: number) {
      const anchor = ref<HTMLElement | undefined>(elementAt(anchorRect))
      const panelElement = elementAt({ top: 0, bottom: 0, left: 0, width: panelWidth })
      Object.defineProperty(panelElement, 'offsetHeight', { value: panelHeight })
      const panel = ref<HTMLElement | undefined>(panelElement)
      const isOpen = ref(false)

      const { value: style } = host(() =>
        useAnchoredPosition(anchor, panel, isOpen, { side: 'inline-end', gap: 8 }),
      )

      isOpen.value = true
      await nextTick()
      await nextTick()

      return { ...style.value }
    }

    it('sits right of the anchor, centred on it', async () => {
      const style = await besidePositionOf({ top: 100, bottom: 136, left: 12, width: 36 }, 80, 26)

      expect(style.left).toBe('56px')
      expect(style.top).toBe('105px')
      expect(style.maxHeight).toBeUndefined()
    })

    it('stays inside the viewport near its edges', async () => {
      const nearTop = await besidePositionOf({ top: 0, bottom: 10, left: 0, width: 36 }, 80, 40)
      expect(nearTop.top).toBe('8px')

      const nearRight = await besidePositionOf(
        { top: 100, bottom: 136, left: 960, width: 36 },
        200,
        26,
      )
      expect(nearRight.left).toBe(`${VIEWPORT_WIDTH - 200 - 8}px`)
    })
  })

  it('honours custom gap, margin and maxHeight', async () => {
    const style = await positionOf(
      { top: 100, bottom: 140, left: 0, width: 300 },
      {
        gap: 12,
        margin: 20,
        maxHeight: 100,
      },
    )

    expect(style.top).toBe('152px')
    expect(style.left).toBe('20px')
    expect(style.maxHeight).toBe('100px')
  })

  it('never reports a negative maxHeight', async () => {
    const style = await positionOf({ top: -500, bottom: 900, left: 0, width: 300 })

    expect(style.maxHeight).toBe('0px')
  })

  it('writes no style at all when there is no anchor', async () => {
    const anchor = ref<HTMLElement | undefined>(undefined)
    const panel = ref<HTMLElement | undefined>(undefined)
    const isOpen = ref(false)

    const { value: style } = host(() => useAnchoredPosition(anchor, panel, isOpen))

    isOpen.value = true
    await nextTick()
    await nextTick()

    expect(style.value).toEqual({})
  })

  it('re-measures on scroll and resize while open, and stops when closed', async () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')

    const anchor = ref<HTMLElement | undefined>(
      elementAt({ top: 100, bottom: 140, left: 200, width: 300 }),
    )
    const panel = ref<HTMLElement | undefined>(undefined)
    const isOpen = ref(false)

    host(() => useAnchoredPosition(anchor, panel, isOpen))

    isOpen.value = true
    await nextTick()

    expect(add).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(add).toHaveBeenCalledWith('scroll', expect.any(Function), true)

    isOpen.value = false
    await nextTick()

    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function), true)
  })

  describe('re-measuring while open', () => {
    function countingAnchor(rect: IRect) {
      const element = elementAt(rect)
      const measured = vi.fn(element.getBoundingClientRect.bind(element))
      element.getBoundingClientRect = measured

      return { element, measured }
    }

    function frame() {
      return new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    }

    async function openedAt(rect: IRect) {
      const { element, measured } = countingAnchor(rect)
      const anchor = ref<HTMLElement | undefined>(element)
      // Born closed: the watch has no `immediate`, so a ref born `true` would attach nothing
      const isOpen = ref(false)

      const { value: style, wrapper } = host(() =>
        useAnchoredPosition(anchor, ref(undefined), isOpen),
      )
      isOpen.value = true
      await nextTick()
      await nextTick()

      return { style, anchor, measured, wrapper, close: () => (isOpen.value = false) }
    }

    it('follows the anchor when the page scrolls under it', async () => {
      const { style, anchor } = await openedAt({ top: 100, bottom: 140, left: 200, width: 300 })
      expect(style.value.top).toBe('144px')

      anchor.value = elementAt({ top: 40, bottom: 80, left: 200, width: 300 })
      window.dispatchEvent(new Event('scroll'))
      await frame()

      expect(style.value.top).toBe('84px')
    })

    it('re-measures on a resize too, not only on scroll', async () => {
      const { style, anchor } = await openedAt({ top: 100, bottom: 140, left: 200, width: 300 })

      anchor.value = elementAt({ top: 300, bottom: 340, left: 200, width: 300 })
      window.dispatchEvent(new Event('resize'))
      await frame()

      expect(style.value.top).toBe('344px')
    })

    it('collapses a burst of events into one measurement', async () => {
      const { measured } = await openedAt({ top: 100, bottom: 140, left: 200, width: 300 })
      measured.mockClear()

      for (let index = 0; index < 5; index += 1) window.dispatchEvent(new Event('scroll'))
      window.dispatchEvent(new Event('resize'))
      await frame()

      expect(measured).toHaveBeenCalledTimes(1)
    })

    it('stops measuring once closed', async () => {
      const { measured, close } = await openedAt({ top: 100, bottom: 140, left: 200, width: 300 })

      close()
      await nextTick()
      measured.mockClear()

      window.dispatchEvent(new Event('scroll'))
      await frame()

      expect(measured).not.toHaveBeenCalled()
    })

    it('stops measuring when its host unmounts, panel still open', async () => {
      const { measured, wrapper } = await openedAt({
        top: 100,
        bottom: 140,
        left: 200,
        width: 300,
      })

      window.dispatchEvent(new Event('scroll'))
      wrapper.unmount()
      measured.mockClear()

      window.dispatchEvent(new Event('scroll'))
      await frame()

      expect(measured).not.toHaveBeenCalled()
    })
  })
})
