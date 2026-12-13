<template>
  <div class="records-view-option">
    <span class="records-view-option__label" aria-hidden="true">{{ label }}</span>
    <BaseSelect
      :id="id"
      class="records-view-option__select"
      :aria-label="label"
      :options="options"
      :model-value="modelValue"
      @update:model-value="emit('update:modelValue', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import type { ISelectOption } from '~/types/select'

/**
 * One of a calendar's or a board's view settings: a select named by a visible label, beside it
 * and above it below compact.
 */
defineProps<{
  id: string
  label: string
  options: ISelectOption[]
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<style lang="scss" scoped>
.records-view-option {
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  gap: rem(6);
  min-width: 0;

  @include below-compact {
    flex-direction: column;
    align-items: stretch;
    gap: rem(2);
  }

  &__label {
    font-size: var(--font-size-sm);
    white-space: nowrap;
    color: var(--color-text-secondary);

    @include below-compact {
      font-size: var(--font-size-2xs);
    }
  }

  // Gives way down to a readable value before the settings wrap
  // A width, not a basis: the row is sized by what it holds before it shrinks
  &__select {
    flex: 0 1 auto;
    width: rem(180);
    min-width: rem(110);

    @include below-compact {
      flex: none;
      width: auto;
      min-width: 0;
    }
  }
}
</style>
