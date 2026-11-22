<template>
  <span class="duration-cell">{{ typeof value === 'number' ? formatDuration(value) : value }}</span>
</template>

<script setup lang="ts">
import type { IFieldCellProps } from '~/field-types/types'
import { formatDuration } from '~/utils/duration'

defineProps<IFieldCellProps>()
</script>

<style lang="scss" scoped>
.duration-cell {
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}
</style>
