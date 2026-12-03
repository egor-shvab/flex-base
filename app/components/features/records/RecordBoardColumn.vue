<template>
  <div class="record-board-column">
    <div class="record-board-column__head">
      <BaseDot :color="view.color" />
      <h3
        :id="headingId"
        class="record-board-column__name"
        :class="{ 'record-board-column__name--muted': column.value === null }"
      >
        {{ name }}
      </h3>
      <span class="record-board-column__count">
        {{ column.count
        }}<span class="g-visually-hidden">{{ column.count === 1 ? ' record' : ' records' }}</span>
      </span>
      <BaseMenu class="record-board-column__menu" :label="`${name} column options`">
        <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
          <BaseButton
            :ref="setTriggerRef"
            v-bind="triggerAttrs"
            variant="icon"
            prepend-icon="material-symbols:more-horiz-rounded"
            :label="`${name} column options`"
            @click="toggle"
          />
        </template>

        <BaseMenuItem icon="material-symbols:visibility-off-outline-rounded" @click="emit('hide')">
          Hide column
        </BaseMenuItem>
      </BaseMenu>
    </div>

    <ul v-if="column.records.length > 0" ref="cardsRef" class="record-board-column__cards">
      <li v-for="record in column.records" :key="record.id">
        <RecordBoardCard
          :record="record"
          :table-number="tableNumber"
          :title-field="titleField"
          :fields="cardFields"
        />
      </li>
    </ul>
    <p v-else class="record-board-column__empty">No records in this column</p>

    <BaseFieldMessage v-if="column.moreStatus === 'failed'" error="Couldn’t load more records.">
      <template #action>
        <BaseButton variant="link" @click="loadMore">Try again</BaseButton>
      </template>
    </BaseFieldMessage>
    <BaseButton
      v-else-if="remainingCount > 0"
      class="record-board-column__more"
      variant="link"
      @click="loadMore"
    >
      Load {{ nextCount }} more
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { IBoardColumnState } from '~/stores/record-board'
import type { IBoardColumnView } from '~/types/board-column'
import { BOARD_COLUMN_PAGE } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'

/** One column of the board: its heading and count, its cards, and the rest a page at a time. */
const props = defineProps<{
  column: IBoardColumnState
  /** How the column is named and coloured. */
  view: IBoardColumnView
  headingId: string
  tableNumber: number
  titleField: IField | undefined
  cardFields: IField[]
}>()

const emit = defineEmits<{
  loadMore: []
  hide: []
}>()

const cardsRef = ref<HTMLElement>()

const name = computed(() => props.view.name)

const remainingCount = computed(() => props.column.count - props.column.records.length)
const nextCount = computed(() => Math.min(BOARD_COLUMN_PAGE, remainingCount.value))

/** How many cards the column showed when «Load more» was pressed, until the next arrive. */
let shownBeforeLoad: number | null = null

function loadMore() {
  shownBeforeLoad = props.column.records.length
  emit('loadMore')
}

/**
 * The button goes once the last records arrive, taking focus with it: focus moves on to the first
 * of the cards it brought.
 */
watch(
  () => props.column.records.length,
  async (shownCount) => {
    const firstAdded = shownBeforeLoad
    if (firstAdded === null || shownCount <= firstAdded) return
    shownBeforeLoad = null

    await nextTick()
    if (document.activeElement !== document.body) return
    cardsRef.value?.querySelectorAll<HTMLElement>('.record-board-card__title')[firstAdded]?.focus()
  },
)
</script>

<style lang="scss" scoped>
.record-board-column {
  @include stack(8);

  &__head {
    display: flex;
    align-items: center;
    gap: rem(7);
    min-height: var(--control-height);
  }

  &__name {
    min-width: 0;
    margin: 0;
    font-size: var(--font-size-sm);
    font-weight: 600;

    @include truncate;

    &--muted {
      color: var(--color-text-secondary);
    }
  }

  &__count {
    flex: none;
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
  }

  &__menu {
    margin-left: auto;
    margin-right: rem(-6);
  }

  &__cards {
    @include stack(8);

    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__empty {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: rem(74);
    margin: 0;
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    font-family: var(--font-mono);
    font-size: var(--font-size-2xs);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text-secondary);
  }

  &__more {
    align-self: flex-start;
  }
}
</style>
