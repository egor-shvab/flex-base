<template>
  <!--
    Teleported: the sidebar and its scrolling body clip a fixed panel. `aria-hidden`: the text
    repeats the anchor's own accessible name, so a screen reader would hear it twice.
  -->
  <Teleport to="body">
    <span
      v-if="isVisible"
      ref="panelRef"
      class="base-tooltip"
      :style="panelStyle"
      aria-hidden="true"
      @pointerenter="isPanelHovered = true"
      @pointerleave="isPanelHovered = false"
    >
      <span class="base-tooltip__bubble"><slot /></span>
    </span>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useAnchoredPosition } from '~/composables/useAnchoredPosition'
import { useDelayedFlag } from '~/composables/useDelayedFlag'

/** Long enough that a pointer passing over a column of anchors does not flash each one. */
const TOOLTIP_DELAY_MS = 400
/**
 * Long enough to cross from the anchor onto the panel: the anchor's `pointerleave` flushes before
 * the panel's `pointerenter`, and an instant hide would detach the panel first.
 */
const TOOLTIP_HIDE_DELAY_MS = 100

/**
 * A short label beside `anchor` while it is hovered or focused, for an anchor whose name is not
 * written out. The pointer can move onto it, and Escape hides it without moving focus or pointer
 * (WCAG 1.4.13). A press on the anchor hides it too, until the anchor is left: the focus a click
 * leaves behind is not a request for it. `shouldShow` is asked each time it is about to show.
 */
const props = withDefaults(
  defineProps<{
    anchor: HTMLElement | undefined
    shouldShow?: () => boolean
  }>(),
  { shouldShow: () => true },
)

const isAnchorHovered = ref(false)
const isAnchorFocused = ref(false)
const isPanelHovered = ref(false)
const isDismissed = ref(false)
const isPermitted = ref(false)

const isWanted = computed(
  () =>
    !isDismissed.value && (isAnchorHovered.value || isAnchorFocused.value || isPanelHovered.value),
)

const isShown = useDelayedFlag(isWanted, {
  delay: TOOLTIP_DELAY_MS,
  minDuration: 0,
  hideDelay: TOOLTIP_HIDE_DELAY_MS,
})

// Asked as it shows, not on entry: the anchor's label may have been cut then and not now
watch(isShown, (isOpen) => {
  isPermitted.value = isOpen && props.shouldShow()
  if (isOpen && !isPermitted.value) isDismissed.value = true
})

const isVisible = computed(() => isShown.value && isPermitted.value)

const anchorRef = computed(() => props.anchor)
const panelRef = ref<HTMLElement>()
const panelStyle = useAnchoredPosition(anchorRef, panelRef, isVisible, {
  side: 'inline-end',
  gap: 0,
})

function settleAfterLeave() {
  if (isAnchorHovered.value || isAnchorFocused.value || isPanelHovered.value) return
  isDismissed.value = false
}

function onAnchorPointerenter(event: PointerEvent) {
  // A touch browser fires it for a tap, which is a press, not a pause over the anchor
  if (event.pointerType === 'touch') return
  isAnchorHovered.value = true
}

function onAnchorPointerleave() {
  isAnchorHovered.value = false
  settleAfterLeave()
}

function onAnchorPointerdown() {
  isDismissed.value = true
}

function onAnchorFocusin() {
  isAnchorFocused.value = true
}

function onAnchorFocusout() {
  isAnchorFocused.value = false
  settleAfterLeave()
}

watch(isPanelHovered, settleAfterLeave)

/**
 * A third `document` Escape listener, alive only while the tooltip shows: the pointer may hover the
 * anchor while focus sits anywhere. It never stops the key, so a dialog or the shell still sees it.
 */
function onDocumentKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') isDismissed.value = true
}

watch(isVisible, (isOpen) => {
  if (isOpen) {
    document.addEventListener('keydown', onDocumentKeydown)
    return
  }
  document.removeEventListener('keydown', onDocumentKeydown)
  // A detached panel never reports the pointer leaving it
  isPanelHovered.value = false
})

const anchorListeners = {
  pointerenter: onAnchorPointerenter,
  pointerleave: onAnchorPointerleave,
  pointerdown: onAnchorPointerdown,
  focusin: onAnchorFocusin,
  focusout: onAnchorFocusout,
} as const

function toggleAnchorListeners(anchor: HTMLElement | undefined, isActive: boolean) {
  if (!anchor) return
  for (const [type, listener] of Object.entries(anchorListeners)) {
    if (isActive) anchor.addEventListener(type, listener as EventListener)
    else anchor.removeEventListener(type, listener as EventListener)
  }
}

watch(
  () => props.anchor,
  (anchor, previous) => {
    toggleAnchorListeners(previous, false)
    toggleAnchorListeners(anchor, true)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  toggleAnchorListeners(props.anchor, false)
  document.removeEventListener('keydown', onDocumentKeydown)
})
</script>

<style lang="scss" scoped>
// The panel touches its anchor and pads its own gap, so the pointer crosses into it unbroken
.base-tooltip {
  position: fixed;
  z-index: var(--z-popover);
  padding-left: rem(6);

  &__bubble {
    @include truncate;

    display: block;
    max-width: rem(240);
    padding: rem(4) rem(8);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    box-shadow: var(--shadow-md);
    font-size: var(--font-size-sm);
    color: var(--color-text);
  }
}
</style>
