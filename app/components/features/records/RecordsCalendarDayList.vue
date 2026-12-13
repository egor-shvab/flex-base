<template>
  <div class="records-calendar-day-list">
    <ul v-if="records.length > 0" ref="rowsRef" class="records-calendar-day-list__rows">
      <li v-for="record in records" :key="record.id">
        <RecordCalendarRow
          :record="record"
          :table-number="tableNumber"
          :title-field="titleField"
          :colour-field="colourField"
          @open="emit('open')"
        />
      </li>
    </ul>
    <p v-else-if="status !== 'loading'" class="records-calendar-day-list__empty">
      No records on this day
    </p>

    <p v-if="status === 'loading'" class="records-calendar-day-list__loading" role="status">
      Loading the day’s records…
    </p>
    <BaseFieldMessage v-else-if="status === 'failed'" error="Couldn’t load this day’s records.">
      <template #action>
        <BaseButton variant="link" @click="showMore">Try again</BaseButton>
      </template>
    </BaseFieldMessage>
    <BaseButton
      v-else-if="nextCount > 0"
      class="records-calendar-day-list__more"
      variant="link"
      @click="showMore"
    >
      Show {{ nextCount }} more
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { TLoadStatus } from '~/types/load-status'
import type { IField } from '#shared/types/field'
import type { IRecord } from '#shared/types/record'

/**
 * Every record of a calendar day, as far as read: rows linking to each record's dialog, then
 * «Show N more» until the day is shown whole. The view decides what `more` reads.
 */
const props = defineProps<{
  records: IRecord[]
  /** How many more `more` brings; none hides the button. */
  nextCount: number
  status: TLoadStatus
  tableNumber: number
  titleField: IField | undefined
  colourField: IField | undefined
}>()

const emit = defineEmits<{
  more: []
  /** A row was followed to its record's dialog. */
  open: []
}>()

const rowsRef = ref<HTMLElement>()

/** How many rows were shown when «Show more» was pressed, until the next arrive. */
let shownBeforeMore: number | null = null

function showMore() {
  shownBeforeMore = props.records.length
  emit('more')
}

/** The button goes while the rows load, taking focus with it: focus moves to the first new row. */
watch(
  () => props.records.length,
  async (shownCount) => {
    const firstAdded = shownBeforeMore
    if (firstAdded === null || shownCount <= firstAdded) return
    shownBeforeMore = null

    await nextTick()
    if (document.activeElement !== document.body && document.activeElement !== null) return
    rowsRef.value?.querySelectorAll<HTMLElement>('a')[firstAdded]?.focus()
  },
)
</script>

<style lang="scss" scoped>
.records-calendar-day-list {
  @include stack(4);

  &__rows {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__empty,
  &__loading {
    margin: 0;
    padding: rem(12);
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  &__more {
    align-self: flex-start;
    margin-inline: rem(12);
  }
}
</style>
