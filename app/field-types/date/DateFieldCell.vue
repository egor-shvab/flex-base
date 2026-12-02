<template>
  <span>{{ formatted }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { readDatePrecision } from '#shared/field-types/date'
import { formatDate } from '~/utils/format'
import type { IFieldCellProps } from '~/field-types/types'

const props = defineProps<IFieldCellProps>()

const formatted = computed(() =>
  typeof props.value === 'string'
    ? formatDate(props.value, readDatePrecision(props.field))
    : String(props.value),
)
</script>
