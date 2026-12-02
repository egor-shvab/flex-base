<template>
  <div ref="containerRef" class="base-popover">
    <slot
      name="trigger"
      :trigger-attrs="triggerAttrs"
      :set-trigger-ref="setTriggerRef"
      :toggle="togglePopover"
    />

    <!-- Teleported for the reason `BaseMenu` gives -->
    <Teleport to="body">
      <template v-if="isOpen">
        <div class="base-popover__scrim" aria-hidden="true" />
        <div
          :id="panelId"
          ref="panelRef"
          class="base-popover__panel"
          :style="panelStyle"
          role="dialog"
          :aria-label="label"
          @keydown.esc.stop="dismiss"
        >
          <slot :dismiss="dismiss" />
        </div>
      </template>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { useAnchoredPosition } from '~/composables/useAnchoredPosition'
import { usePopover } from '~/composables/usePopover'

const props = withDefaults(defineProps<{ label: string; maxHeight?: number }>(), {
  maxHeight: 520,
})

defineSlots<{
  trigger: (props: {
    triggerAttrs: Record<string, string | boolean | undefined>
    setTriggerRef: (instance: Element | ComponentPublicInstance | null) => void
    toggle: () => void
  }) => unknown
  default: (props: { dismiss: () => void }) => unknown
}>()

const { isOpen, containerRef, triggerRef, panelRef, panelId, toggle, dismiss } = usePopover()

const panelStyle = useAnchoredPosition(containerRef, panelRef, isOpen, {
  maxHeight: props.maxHeight,
})

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'

const triggerAttrs = computed(() => ({
  'aria-haspopup': 'dialog',
  'aria-expanded': isOpen.value,
  'aria-controls': isOpen.value ? panelId : undefined,
}))

function setTriggerRef(instance: Element | ComponentPublicInstance | null) {
  const el = instance && '$el' in instance ? instance.$el : instance
  triggerRef.value = el instanceof HTMLElement ? el : undefined
}

function togglePopover() {
  toggle()
  if (isOpen.value)
    void nextTick(() => panelRef.value?.querySelector<HTMLElement>(FOCUSABLE)?.focus())
}
</script>

<style lang="scss" scoped>
.base-popover__panel {
  @include popover-panel;

  display: flex;
  flex-direction: column;
  overflow-y: auto;

  // A bottom sheet: `!important` because the anchored position is an inline style
  @include below-compact {
    inset: auto 0 0 !important;
    width: auto;
    max-height: 85% !important;
    border-width: 1px 1px 0;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  }
}

.base-popover__scrim {
  display: none;

  @include below-compact {
    position: fixed;
    inset: 0;
    z-index: var(--z-popover);
    display: block;
    background: var(--color-scrim);
  }
}
</style>
