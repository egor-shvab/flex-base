<template>
  <span class="number-cell">{{ formatted }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatNumberValue } from '~/utils/format'
import type { IFieldCellProps } from '~/field-types/types'

const props = defineProps<IFieldCellProps>()

const formatted = computed(() =>
  typeof props.value === 'number'
    ? formatNumberValue(props.value, props.field)
    : String(props.value),
)
</script>

<style lang="scss" scoped>
.number-cell {
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}
</style>
