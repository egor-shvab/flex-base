import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import {
  AUTOSCROLL_EDGE,
  AUTOSCROLL_MAX_STEP,
  CARD_ID_ATTRIBUTE,
  COLUMN_KEY_ATTRIBUTE,
  toAutoscrollStep,
  useCardDrag,
} from '~/components/features/records/RecordsBoardView/useCardDrag'
import { mountTracked, unmountAll } from '~~/test/mount'

/** Two columns, `lead` holding card `rec_1` with a button of its own, and `won` empty. */
function buildBoard() {
  const board = document.createElement('div')
  board.innerHTML = `
    <section ${COLUMN_KEY_ATTRIBUTE}="lead">
      <article ${CARD_ID_ATTRIBUTE}="rec_1"><span class="title">Acme</span><button>⋯</button></article>
    </section>
    <section ${COLUMN_KEY_ATTRIBUTE}="won"></section>`
  document.body.append(board)
  return board
}

let board: HTMLElement
let onDrop: Mock<(cardId: string, columnKey: string) => void>
let onCancel: Mock<() => void>
let onDragStart: Mock<(cardId: string) => void>
let canDrag = true
let canDrop = true
/** What `document.elementFromPoint` answers: the pointer is over this. */
let under: Element | null = null

async function mountDrag() {
  let drag!: ReturnType<typeof useCardDrag>
  await mountTracked(
    defineComponent({
      setup() {
        drag = useCardDrag({
          boardRef: ref(board),
          findDragSource: (cardId) => (canDrag && cardId === 'rec_1' ? 'lead' : undefined),
          canDrop: (_cardId, key) => canDrop && key !== 'lead',
          onDragStart,
          onDrop,
          onCancel,
        })
        return () => h('div')
      },
    }),
  )
  return drag
}

function pointer(
  type: string,
  target: Element,
  { x = 0, y = 0, pointerType = 'mouse', button = 0 } = {},
) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      clientX: x,
      clientY: y,
      pointerId: 1,
      pointerType,
      button,
    }),
  )
}

const title = () => board.querySelector('.title')!
const column = (key: string) => board.querySelector(`[${COLUMN_KEY_ATTRIBUTE}="${key}"]`)!

describe('useCardDrag', () => {
  beforeEach(() => {
    board = buildBoard()
    onDrop = vi.fn()
    onCancel = vi.fn()
    onDragStart = vi.fn()
    canDrag = true
    canDrop = true
    under = null
    vi.spyOn(document, 'elementFromPoint').mockImplementation(() => under)
  })

  afterEach(() => {
    unmountAll()
    board.remove()
    vi.restoreAllMocks()
  })

  it('starts a drag only once the press has travelled past the threshold', async () => {
    const { drag } = await mountDrag()

    pointer('pointerdown', title(), { x: 10, y: 10 })
    pointer('pointermove', title(), { x: 12, y: 13 })
    expect(drag.value).toBeNull()

    pointer('pointermove', title(), { x: 14, y: 13 })
    expect(drag.value).toMatchObject({ cardId: 'rec_1', fromKey: 'lead', x: 14, y: 13 })
    expect(onDragStart).toHaveBeenCalledWith('rec_1')
  })

  it.each([
    ['a touch', { pointerType: 'touch' }],
    ['a secondary button', { button: 2 }],
  ])('leaves %s to the page', async (_name, press) => {
    const { drag } = await mountDrag()

    pointer('pointerdown', title(), press)
    pointer('pointermove', title(), { ...press, x: 40 })

    expect(drag.value).toBeNull()
  })

  it('leaves a press on a control inside the card to the control', async () => {
    const { drag } = await mountDrag()

    pointer('pointerdown', board.querySelector('button')!)
    pointer('pointermove', title(), { x: 40 })

    expect(drag.value).toBeNull()
  })

  it('does not lift a card the member may not move', async () => {
    canDrag = false
    const { drag } = await mountDrag()

    pointer('pointerdown', title())
    pointer('pointermove', title(), { x: 40 })

    expect(drag.value).toBeNull()
  })

  it('targets the column under the pointer only where the card may drop', async () => {
    const { targetKey } = await mountDrag()
    pointer('pointerdown', title())

    under = column('won')
    pointer('pointermove', title(), { x: 40 })
    expect(targetKey.value).toBe('won')

    under = column('lead')
    pointer('pointermove', title(), { x: 50 })
    expect(targetKey.value).toBeNull()

    canDrop = false
    under = column('won')
    pointer('pointermove', title(), { x: 60 })
    expect(targetKey.value).toBeNull()
  })

  it('drops on release over a target, and swallows the click that release fires', async () => {
    const { drag } = await mountDrag()
    pointer('pointerdown', title())
    under = column('won')
    pointer('pointermove', title(), { x: 40 })

    pointer('pointerup', board, { x: 40 })

    expect(onDrop).toHaveBeenCalledWith('rec_1', 'won')
    expect(drag.value).toBeNull()
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    title().dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
  })

  it('cancels a release over no column', async () => {
    await mountDrag()
    pointer('pointerdown', title())
    pointer('pointermove', title(), { x: 40 })

    pointer('pointerup', board, { x: 40 })

    expect(onDrop).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('cancels on Escape, and the release that follows drops nothing', async () => {
    const { drag } = await mountDrag()
    pointer('pointerdown', title())
    under = column('won')
    pointer('pointermove', title(), { x: 40 })

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    board.querySelector('button')!.dispatchEvent(escape)
    pointer('pointerup', board, { x: 40 })

    expect(escape.defaultPrevented).toBe(true)
    expect(drag.value).toBeNull()
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onDrop).not.toHaveBeenCalled()
  })

  it('lets Escape through while nothing is dragged', async () => {
    await mountDrag()

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    title().dispatchEvent(escape)

    expect(escape.defaultPrevented).toBe(false)
  })

  it('stops a link’s own drag from carrying its address off', async () => {
    await mountDrag()

    const dragstart = new Event('dragstart', { bubbles: true, cancelable: true })
    title().dispatchEvent(dragstart)

    expect(dragstart.defaultPrevented).toBe(true)
  })
})

describe('toAutoscrollStep', () => {
  const RECT = { left: 100, right: 900, top: 50, bottom: 650 }

  it('is still away from the edges', () => {
    expect(toAutoscrollStep(RECT, 500, 300)).toEqual({ dx: 0, dy: 0 })
  })

  it('scrolls toward the edge the pointer is in, faster the deeper', () => {
    const shallow = toAutoscrollStep(RECT, 900 - AUTOSCROLL_EDGE + 4, 300)
    const deep = toAutoscrollStep(RECT, 899, 300)

    expect(shallow.dx).toBeGreaterThan(0)
    expect(deep.dx).toBeGreaterThan(shallow.dx)
    expect(toAutoscrollStep(RECT, 101, 300).dx).toBeLessThan(0)
    expect(toAutoscrollStep(RECT, 500, 649).dy).toBeGreaterThan(0)
  })

  it('never passes its top speed, even beyond the edge', () => {
    expect(toAutoscrollStep(RECT, 2000, 300).dx).toBe(AUTOSCROLL_MAX_STEP)
    expect(toAutoscrollStep(RECT, 500, -100).dy).toBe(-AUTOSCROLL_MAX_STEP)
  })
})
