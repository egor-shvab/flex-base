<template>
  <BaseRating
    v-if="typeof value === 'number'"
    :model-value="value"
    :max="readRatingMax(field)"
    readonly
  />
  <span v-else>{{ value }}</span>
</template>

<script setup lang="ts">
import { readRatingMax } from '#shared/field-types/rating'
import type { IFieldCellProps } from '~/field-types/types'

defineProps<IFieldCellProps>()
</script>
