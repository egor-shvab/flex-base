<template>
  <article class="record-board-card" :aria-labelledby="titleId">
    <NuxtLink
      :id="titleId"
      class="record-board-card__title"
      :class="{ 'record-board-card__title--untitled': label === null }"
      :to="detailTo({ tableAddress: String(tableNumber), recordAddress: String(record.number) })"
    >
      {{ label ?? 'Untitled' }}
    </NuxtLink>

    <dl v-if="fields.length > 0" class="record-board-card__fields">
      <div v-for="field in fields" :key="field.key" class="record-board-card__field">
        <dt class="g-visually-hidden">{{ field.name }}</dt>
        <dd class="record-board-card__value">
          <RecordFieldValue :record="record" :column="field" />
        </dd>
      </div>
    </dl>

    <span class="record-board-card__number">#{{ record.number }}</span>
  </article>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import { useDetailLink } from '~/composables/useDetailLink'
import type { IField } from '#shared/types/field'
import type { IRecord } from '#shared/types/record'
import { buildRecordLabel } from '#shared/utils/record-label'

/**
 * A record on the board: its title links to the record's dialog, and a few more of its fields
 * follow, each as the table draws it.
 */
const props = defineProps<{
  record: IRecord
  tableNumber: number
  /** What names the card; without one, or blank, it reads «Untitled». */
  titleField: IField | undefined
  fields: IField[]
}>()

const titleId = useId()
const detailTo = useDetailLink()

const label = computed(() => buildRecordLabel(props.record, props.titleField?.key))
</script>

<style lang="scss" scoped>
.record-board-card {
  @include stack(8);

  padding: rem(10) rem(11);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);

  &__title {
    align-self: flex-start;
    min-width: rem(24);
    max-width: 100%;
    border-radius: var(--radius-xs);
    font-size: var(--font-size-md);
    // A single truncated line whose box meets the 24px target floor (SC 2.5.8)
    line-height: rem(24);
    color: var(--color-text);
    text-decoration: none;

    @include truncate;
    @include focus-ring;

    @include hover {
      text-decoration: underline;
    }

    &--untitled {
      color: var(--color-text-secondary);
    }
  }

  &__fields {
    @include stack(6);

    margin: 0;
  }

  &__field {
    min-width: 0;
  }

  &__value {
    display: flex;
    min-width: 0;
    margin: 0;
    font-size: var(--font-size-sm);
  }

  &__number {
    align-self: flex-end;
    font-family: var(--font-mono);
    font-size: var(--font-size-2xs);
    color: var(--color-text-secondary);
  }
}
</style>
