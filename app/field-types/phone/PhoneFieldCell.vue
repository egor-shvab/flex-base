<template>
  <BaseValueLink v-if="typeof value === 'string'" :href="toPhoneHref(value)">{{
    value
  }}</BaseValueLink>
  <span v-else>{{ value }}</span>
</template>

<script setup lang="ts">
import type { IFieldCellProps } from '~/field-types/types'
import { toPhoneHref } from '~/utils/links'

defineProps<IFieldCellProps>()
</script>
