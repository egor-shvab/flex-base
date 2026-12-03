<template>
  <span class="base-dot" :style="tint" aria-hidden="true" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { buildBadgeTint } from '~/utils/badge-tint'
import type { TBadgeColor } from '#shared/types/color'

/** A choice's hue as a small square beside its name; `null` is the neutral one. Decorative. */
const props = defineProps<{ color: TBadgeColor | null }>()

const tint = computed(() => (props.color === null ? undefined : buildBadgeTint(props.color)))
</script>

<style lang="scss" scoped>
.base-dot {
  flex: none;
  width: rem(6);
  height: rem(6);
  border-radius: rem(2);
  background: var(--badge-dot, var(--color-border-control));
}
</style>
