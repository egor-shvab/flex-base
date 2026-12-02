<template>
  <p class="records-hidden-sort" role="status">
    <Icon
      name="material-symbols:visibility-off-outline-rounded"
      class="records-hidden-sort__icon"
      aria-hidden="true"
    />
    <span class="records-hidden-sort__text">
      Sorted by <strong class="records-hidden-sort__name">{{ field.name }}</strong
      >, {{ direction === 'asc' ? 'ascending' : 'descending' }} — a hidden column
    </span>
    <BaseButton variant="link" @click="emit('show')">Show column</BaseButton>
  </p>
</template>

<script setup lang="ts">
import type { IField } from '#shared/types/field'
import type { TSortDirection } from '#shared/types/filter'

defineProps<{ field: IField; direction: TSortDirection }>()

const emit = defineEmits<{ show: [] }>()
</script>

<style lang="scss" scoped>
.records-hidden-sort {
  @include cluster(8);

  align-self: flex-start;
  min-height: rem(32);
  padding: 0 rem(6) 0 rem(12);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);

  &__icon {
    flex: none;
    font-size: rem(16);
    color: var(--color-text-subtle);
  }

  &__name {
    font-weight: 500;
    color: var(--color-text);
  }
}
</style>
