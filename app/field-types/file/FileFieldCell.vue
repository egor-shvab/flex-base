<template>
  <BaseValueLink v-if="href && file" :href="href" :title="file.name" class="file-cell">{{
    file.name
  }}</BaseValueLink>
  <span v-else class="file-cell file-cell--unknown">{{ UNKNOWN_FILE_LABEL }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { UNKNOWN_FILE_LABEL } from '#shared/constants/record'
import type { IFieldCellProps } from '~/field-types/types'
import { useReferencedFilesStore } from '~/stores/referenced-files'

const props = defineProps<IFieldCellProps>()

const files = useReferencedFilesStore()

const fileId = computed(() => (typeof props.value === 'string' ? props.value : undefined))
const file = computed(() => (fileId.value ? files.findFile(fileId.value) : undefined))
const href = computed(() => (fileId.value ? files.findFileHref(fileId.value) : undefined))
</script>

<style lang="scss" scoped>
.file-cell--unknown {
  color: var(--color-text-secondary);
}
</style>
