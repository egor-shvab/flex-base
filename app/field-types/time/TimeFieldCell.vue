<template>
  <span class="time-cell">{{ value }}</span>
</template>

<script setup lang="ts">
import type { IFieldCellProps } from '~/field-types/types'

defineProps<IFieldCellProps>()
</script>

<style lang="scss" scoped>
.time-cell {
  font-variant-numeric: tabular-nums;
}
</style>
