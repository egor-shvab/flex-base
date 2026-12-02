<template>
  <span>{{ typeof value === 'string' ? formatDateTime(value) : value }}</span>
</template>

<script setup lang="ts">
import type { IFieldCellProps } from '~/field-types/types'
import { formatDateTime } from '~/utils/format'

defineProps<IFieldCellProps>()
</script>
