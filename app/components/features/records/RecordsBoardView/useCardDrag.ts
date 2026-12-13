import { onBeforeUnmount, readonly, ref, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'

/** How far a press travels, across both axes, before it becomes a drag rather than a click. */
export const CARD_DRAG_THRESHOLD = 6
/** The band along the board's edges where a dragged card scrolls it. */
export const AUTOSCROLL_EDGE = 48
/** The most the board scrolls per frame, reached at its very edge. */
export const AUTOSCROLL_MAX_STEP = 16

/** Where a card's element says it is, and where a column's says which column it is. */
export const CARD_ID_ATTRIBUTE = 'data-board-card-id'
export const COLUMN_KEY_ATTRIBUTE = 'data-board-column-key'

/** A press on one of these is the control's, never the start of a drag. */
const OWN_PRESS_SELECTOR = 'button, input, select, textarea'

export interface ICardDrag {
  cardId: string
  fromKey: string
  x: number
  y: number
}

export interface ICardDragOptions {
  /** The scrolling element holding the columns; it hears the pointer and scrolls. */
  boardRef: Ref<HTMLElement | undefined>
  /** The key of the column a card is in, or `undefined` for a card that may not move. */
  findDragSource: (cardId: string) => string | undefined
  canDrop: (cardId: string, columnKey: string) => boolean
  onDragStart?: (cardId: string) => void
  onDrop: (cardId: string, columnKey: string) => void
  onCancel?: () => void
}

/**
 * How far to scroll `rect` this frame for a pointer at (`x`, `y`): faster the deeper into an edge's
 * band, nothing outside them.
 */
export function toAutoscrollStep(
  rect: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>,
  x: number,
  y: number,
): { dx: number; dy: number } {
  const along = (position: number, start: number, end: number) => {
    if (position < start + AUTOSCROLL_EDGE) {
      return -Math.ceil(
        AUTOSCROLL_MAX_STEP * Math.min(1, (start + AUTOSCROLL_EDGE - position) / AUTOSCROLL_EDGE),
      )
    }
    if (position > end - AUTOSCROLL_EDGE) {
      return Math.ceil(
        AUTOSCROLL_MAX_STEP * Math.min(1, (position - end + AUTOSCROLL_EDGE) / AUTOSCROLL_EDGE),
      )
    }
    return 0
  }

  return { dx: along(x, rect.left, rect.right), dy: along(y, rect.top, rect.bottom) }
}

interface IPress {
  pointerId: number
  cardId: string
  fromKey: string
  startX: number
  startY: number
}

/**
 * A board card dragged to another column with a mouse or pen. Touch is left to scroll the page:
 * the card's menu offers the same move to every pointer and to the keyboard (SC 2.5.7).
 */
export function useCardDrag(options: ICardDragOptions) {
  const { boardRef } = options

  const drag = shallowRef<ICardDrag | null>(null)
  const targetKey = ref<string | null>(null)

  let press: IPress | null = null
  let frame: number | null = null
  /** The click a drag's release would fire on whatever it ended over. */
  let shouldSwallowClick = false

  function findTargetKey(cardId: string, x: number, y: number): string | null {
    const column = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>(`[${COLUMN_KEY_ATTRIBUTE}]`)
    if (!column || !boardRef.value?.contains(column)) return null

    const key = column.getAttribute(COLUMN_KEY_ATTRIBUTE)!
    return options.canDrop(cardId, key) ? key : null
  }

  function stopAutoscroll() {
    if (frame !== null) cancelAnimationFrame(frame)
    frame = null
  }

  function autoscroll() {
    frame = null
    const board = boardRef.value
    const current = drag.value
    if (!board || !current) return

    const { dx, dy } = toAutoscrollStep(board.getBoundingClientRect(), current.x, current.y)
    if (dx === 0 && dy === 0) return

    board.scrollBy(dx, dy)
    targetKey.value = findTargetKey(current.cardId, current.x, current.y)
    frame = requestAnimationFrame(autoscroll)
  }

  function startDrag(event: PointerEvent, started: IPress) {
    drag.value = {
      cardId: started.cardId,
      fromKey: started.fromKey,
      x: event.clientX,
      y: event.clientY,
    }
    try {
      boardRef.value?.setPointerCapture(event.pointerId)
    } catch {
      // A pointer already released cannot be captured; its pointerup still ends the drag
    }
    window.getSelection()?.removeAllRanges()
    options.onDragStart?.(started.cardId)
  }

  function endDrag() {
    press = null
    stopAutoscroll()
    drag.value = null
    targetKey.value = null
  }

  function cancelDrag() {
    const wasDragging = drag.value !== null
    endDrag()
    if (wasDragging) options.onCancel?.()
  }

  function onBoardPointerdown(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0 || drag.value) return

    const target = event.target as Element
    if (target.closest(OWN_PRESS_SELECTOR)) return

    const cardId = target.closest(`[${CARD_ID_ATTRIBUTE}]`)?.getAttribute(CARD_ID_ATTRIBUTE)
    if (!cardId) return

    const fromKey = options.findDragSource(cardId)
    if (fromKey === undefined) return

    press = {
      pointerId: event.pointerId,
      cardId,
      fromKey,
      startX: event.clientX,
      startY: event.clientY,
    }
  }

  function onBoardPointermove(event: PointerEvent) {
    if (!press || event.pointerId !== press.pointerId) return

    if (!drag.value) {
      const travel = Math.abs(event.clientX - press.startX) + Math.abs(event.clientY - press.startY)
      if (travel < CARD_DRAG_THRESHOLD) return
      startDrag(event, press)
    }

    const current = drag.value!
    drag.value = { ...current, x: event.clientX, y: event.clientY }
    targetKey.value = findTargetKey(current.cardId, event.clientX, event.clientY)
    if (frame === null) frame = requestAnimationFrame(autoscroll)
  }

  function onBoardPointerup(event: PointerEvent) {
    if (!press || event.pointerId !== press.pointerId) return

    const current = drag.value
    const key = targetKey.value
    endDrag()
    if (!current) return

    shouldSwallowClick = true
    setTimeout(() => (shouldSwallowClick = false))
    if (key === null) options.onCancel?.()
    else options.onDrop(current.cardId, key)
  }

  function onBoardPointercancel(event: PointerEvent) {
    if (press && event.pointerId === press.pointerId) cancelDrag()
  }

  /** Focus is in the board while a card is dragged (`onDragStart` puts it there). */
  function onBoardKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !drag.value) return

    event.preventDefault()
    event.stopPropagation()
    cancelDrag()
  }

  function onBoardClick(event: MouseEvent) {
    if (!shouldSwallowClick) return

    event.preventDefault()
    event.stopPropagation()
    shouldSwallowClick = false
  }

  /** A link's or an image's own drag would carry its address off instead of moving the card. */
  function onBoardDragstart(event: DragEvent) {
    event.preventDefault()
  }

  const listeners = [
    ['pointerdown', onBoardPointerdown, false],
    ['pointermove', onBoardPointermove, false],
    ['pointerup', onBoardPointerup, false],
    ['pointercancel', onBoardPointercancel, false],
    ['lostpointercapture', onBoardPointercancel, false],
    ['keydown', onBoardKeydown, false],
    ['click', onBoardClick, true],
    ['dragstart', onBoardDragstart, false],
  ] as const

  function listen(board: HTMLElement, isAdding: boolean) {
    for (const [type, listener, capture] of listeners) {
      if (isAdding) board.addEventListener(type, listener as EventListener, capture)
      else board.removeEventListener(type, listener as EventListener, capture)
    }
  }

  watch(
    boardRef,
    (board, previous) => {
      if (previous) {
        listen(previous, false)
        cancelDrag()
      }
      if (board) listen(board, true)
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    if (boardRef.value) listen(boardRef.value, false)
    stopAutoscroll()
  })

  return {
    drag: readonly(drag) as Readonly<Ref<ICardDrag | null>>,
    targetKey: readonly(targetKey) as Readonly<Ref<string | null>>,
    cancelDrag,
  }
}
