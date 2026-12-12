<template>
  <div class="base-popover-panel">
    <header class="base-popover-panel__head">
      <div class="base-popover-panel__title">
        <span class="base-popover-panel__heading">{{ heading }}</span>
        <span v-if="hint" class="base-popover-panel__hint">{{ hint }}</span>
      </div>
      <BaseButton
        variant="icon"
        prepend-icon="material-symbols:close-rounded"
        label="Close"
        @click="emit('close')"
      />
    </header>

    <slot />

    <footer v-if="$slots.footer" class="base-popover-panel__foot">
      <slot name="footer" />
    </footer>
  </div>
</template>

<script setup lang="ts">
/**
 * What a `BasePopover` opens to: a heading with a close button, the content, and a footer. Only
 * the content should scroll, so the head and the footer stay in reach; the width is the caller's.
 */
defineProps<{
  heading: string
  hint?: string
}>()

const emit = defineEmits<{ close: [] }>()

defineSlots<{
  default: () => unknown
  footer?: () => unknown
}>()
</script>

<style lang="scss" scoped>
.base-popover-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  max-width: 100%;

  &__head {
    display: flex;
    align-items: flex-start;
    gap: rem(10);
    padding: rem(12) rem(12) rem(10) rem(16);
    border-bottom: 1px solid var(--color-border-subtle);
  }

  &__title {
    @include stack(2);

    flex: 1;
    min-width: 0;
    padding-top: rem(4);
  }

  &__heading {
    font-size: var(--font-size-lg);
    font-weight: 600;
  }

  &__hint {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: rem(8);
    min-height: rem(56);
    padding: rem(10) rem(12) rem(10) rem(16);
    border-top: 1px solid var(--color-border-subtle);
  }
}
</style>
