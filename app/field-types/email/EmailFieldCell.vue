<template>
  <BaseValueLink v-if="typeof value === 'string'" :href="`mailto:${value}`">{{
    value
  }}</BaseValueLink>
  <span v-else>{{ value }}</span>
</template>

<script setup lang="ts">
import type { IFieldCellProps } from '~/field-types/types'

defineProps<IFieldCellProps>()
</script>
