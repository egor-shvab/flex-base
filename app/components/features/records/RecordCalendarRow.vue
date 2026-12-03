<template>
  <NuxtLink class="record-calendar-row" :to="openTo" @click="emit('open')">
    <span
      class="record-calendar-row__title"
      :class="{ 'record-calendar-row__title--untitled': label === null }"
    >
      {{ label ?? 'Untitled' }}
    </span>
    <BaseBadge v-if="colourValue" class="record-calendar-row__badge" :color="color ?? undefined">
      {{ colourValue }}
    </BaseBadge>
    <span class="record-calendar-row__number">#{{ record.number }}</span>
  </NuxtLink>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useDetailLink } from '~/composables/useDetailLink'
import { toRecordColor } from '~/utils/record-calendar'
import type { IField } from '#shared/types/field'
import type { IRecord } from '#shared/types/record'
import { buildRecordLabel } from '#shared/utils/record-label'

/** A record of a calendar day's full list: a link to its dialog, its «Colour» choice as a badge. */
const props = defineProps<{
  record: IRecord
  tableNumber: number
  /** What names the record; without one, or blank, it reads «Untitled». */
  titleField: IField | undefined
  colourField: IField | undefined
}>()

const emit = defineEmits<{ open: [] }>()

const detailTo = useDetailLink()

const openTo = computed(() =>
  detailTo({ tableAddress: String(props.tableNumber), recordAddress: String(props.record.number) }),
)

const label = computed(() => buildRecordLabel(props.record, props.titleField?.key))
const color = computed(() => toRecordColor(props.record, props.colourField))

const colourValue = computed(() => {
  const value = props.colourField ? props.record.data[props.colourField.key] : null
  return typeof value === 'string' && value !== '' ? value : null
})
</script>

<style lang="scss" scoped>
.record-calendar-row {
  display: flex;
  align-items: center;
  gap: rem(9);
  min-height: rem(44);
  padding: rem(8) rem(12);
  border-radius: var(--radius-md);
  color: var(--color-text);
  text-decoration: none;

  @include focus-ring(calc(var(--focus-ring-width) * -1));

  @include hover {
    background: var(--color-surface-row-hover);
  }

  &__title {
    flex: 1;
    min-width: 0;
    font-size: var(--font-size-md);

    @include truncate;

    &--untitled {
      color: var(--color-text-secondary);
    }
  }

  &__badge {
    flex: none;
  }

  &__number {
    flex: none;
    font-family: var(--font-mono);
    font-size: var(--font-size-2xs);
    color: var(--color-text-subtle);
  }
}
</style>
