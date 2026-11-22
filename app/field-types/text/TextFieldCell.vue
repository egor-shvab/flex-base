<template>
  <span :class="{ 'text-cell--detail': layout === 'detail' }">{{ value }}</span>
</template>

<script setup lang="ts">
import type { IFieldCellProps } from '~/field-types/types'

defineProps<IFieldCellProps>()
</script>

<style lang="scss" scoped>
// A row truncates to one line, where breaks would be lost anyway
.text-cell--detail {
  white-space: pre-wrap;
}
</style>
