<template>
  <span class="json-cell" :class="{ 'json-cell--detail': layout === 'detail' }">{{ value }}</span>
</template>

<script setup lang="ts">
import type { IFieldCellProps } from '~/field-types/types'

defineProps<IFieldCellProps>()
</script>

<style lang="scss" scoped>
// Stored indented: a row collapses the breaks to single spaces, the detail keeps them
.json-cell {
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);

  &--detail {
    white-space: pre-wrap;
  }
}
</style>
