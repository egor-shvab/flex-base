<template>
  <a
    v-if="href && file"
    class="image-cell"
    :class="{ 'image-cell--detail': layout === 'detail' }"
    :href="href"
    target="_blank"
    rel="noopener"
    :title="file.name"
  >
    <img class="image-cell__image" :src="href" :alt="file.name" loading="lazy" decoding="async" />
  </a>
  <span v-else class="image-cell image-cell--unknown">{{ UNKNOWN_FILE_LABEL }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { UNKNOWN_FILE_LABEL } from '#shared/constants/record'
import type { IFieldCellProps } from '~/field-types/types'
import { useReferencedFilesStore } from '~/stores/referenced-files'

/** The original, scaled by CSS — no preview is generated — and opened whole in a new tab. */
const props = withDefaults(defineProps<IFieldCellProps>(), { layout: 'row' })

const files = useReferencedFilesStore()

const fileId = computed(() => (typeof props.value === 'string' ? props.value : undefined))
const file = computed(() => (fileId.value ? files.findFile(fileId.value) : undefined))
const href = computed(() => (fileId.value ? files.findFileHref(fileId.value) : undefined))
</script>

<style lang="scss" scoped>
.image-cell {
  display: inline-flex;
  min-width: rem(24);
  min-height: rem(24);
  border-radius: var(--radius-sm);
  vertical-align: middle;

  @include focus-ring;

  &__image {
    display: block;
    height: rem(28);
    max-width: rem(56);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    object-fit: cover;
  }

  &--detail &__image {
    height: auto;
    max-width: 100%;
    max-height: rem(240);
    object-fit: contain;
  }

  &--unknown {
    color: var(--color-text-secondary);
  }
}
</style>
