<template>
  <BaseValueLink v-if="address !== undefined" :href="address" :title="address" external>{{
    formatWebAddress(address)
  }}</BaseValueLink>
  <span v-else>{{ value }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { IFieldCellProps } from '~/field-types/types'
import { formatWebAddress, isWebAddress } from '~/utils/links'

const props = defineProps<IFieldCellProps>()

/** An `href` only for http(s): a stored value is never trusted to be what the schema allows. */
const address = computed(() =>
  typeof props.value === 'string' && isWebAddress(props.value) ? props.value : undefined,
)
</script>
