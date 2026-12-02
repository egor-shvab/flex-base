import { onBeforeUnmount, readonly, ref, useId, watch } from 'vue'
import type { Ref } from 'vue'

/** Open panels, oldest first: a later one was opened from inside an earlier one, or beside it. */
const openPanels: Ref<HTMLElement | undefined>[] = []

/**
 * Popover open state, outside-pointer dismissal and focus return. Owns no Escape listener and must
 * not grow one: the panel's `@keydown.esc.stop` keeps one keypress from closing an enclosing modal.
 */
export function usePopover() {
  const panelId = useId()

  const containerRef = ref<HTMLElement>()
  const triggerRef = ref<HTMLElement>()
  const panelRef = ref<HTMLElement>()

  const isOpen = ref(false)

  /** A select opened inside this panel teleports its own; picking from it stays inside this one. */
  function isInsideLaterPanel(target: Node): boolean {
    const laterPanels = openPanels.slice(openPanels.indexOf(panelRef) + 1)
    return laterPanels.some((panel) => panel.value?.contains(target))
  }

  function isInside(target: Node): boolean {
    return Boolean(
      containerRef.value?.contains(target) ||
      panelRef.value?.contains(target) ||
      isInsideLaterPanel(target),
    )
  }

  function forgetPanel() {
    const index = openPanels.indexOf(panelRef)
    if (index !== -1) openPanels.splice(index, 1)
  }

  function onPointerDown(event: PointerEvent) {
    // Both refs are tested because a teleported panel is outside the trigger's subtree
    if (!isInside(event.target as Node)) isOpen.value = false
  }

  function show() {
    isOpen.value = true
  }

  function toggle() {
    isOpen.value = !isOpen.value
  }

  function dismiss() {
    isOpen.value = false

    if (triggerRef.value?.isConnected) triggerRef.value.focus()
  }

  watch(isOpen, () => {
    if (isOpen.value) {
      openPanels.push(panelRef)
      document.addEventListener('pointerdown', onPointerDown)
    } else {
      forgetPanel()
      document.removeEventListener('pointerdown', onPointerDown)
    }
  })

  onBeforeUnmount(() => {
    forgetPanel()
    document.removeEventListener('pointerdown', onPointerDown)
  })

  return {
    isOpen: readonly(isOpen) as Readonly<Ref<boolean>>,
    containerRef,
    triggerRef,
    panelRef,
    panelId,
    show,
    toggle,
    dismiss,
  }
}
