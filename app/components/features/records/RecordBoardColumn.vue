<template>
  <div class="record-board-column">
    <div class="record-board-column__head">
      <BaseDot v-if="!nameHidden" :color="view.color" />
      <!-- Focusable from script: a card moved to a hidden column leaves focus here -->
      <h3
        :id="headingId"
        class="record-board-column__name"
        :class="{
          'record-board-column__name--muted': column.value === null,
          'g-visually-hidden': nameHidden,
        }"
        tabindex="-1"
      >
        {{ name }}
      </h3>
      <span class="record-board-column__count" :class="{ 'g-visually-hidden': nameHidden }">
        {{ column.count
        }}<span class="g-visually-hidden">{{ column.count === 1 ? ' record' : ' records' }}</span>
      </span>
      <BaseButton
        v-if="canAdd"
        class="record-board-column__add"
        variant="icon"
        prepend-icon="material-symbols:add-rounded"
        :label="`Add a record to ${name}`"
        @click="emit('add')"
      />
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
          :can-edit="canEdit(record)"
          :can-delete="canDelete(record)"
          :move-targets="canMove(record) ? moveTargets : []"
          :is-draggable="canMove(record)"
          :is-drag-source="record.id === dragCardId"
          @edit="emit('edit', record)"
          @delete="emit('delete', record)"
          @move="emit('move', record, $event)"
        />
      </li>
    </ul>
    <p v-else-if="!isDropTarget" class="record-board-column__empty">No records in this column</p>

    <div v-if="isDropTarget" class="record-board-column__drop" aria-hidden="true">
      <Icon name="material-symbols:south-rounded" class="record-board-column__drop-icon" />
      Move to {{ name }}
    </div>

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
import type { IRecord } from '#shared/types/record'

/**
 * One column of the board: its heading and count, its cards, and the rest a page at a time. What
 * a member may do to each card is asked per record, since an `OWN` scope decides it row by row.
 */
const props = defineProps<{
  column: IBoardColumnState
  /** How the column is named and coloured. */
  view: IBoardColumnView
  headingId: string
  tableNumber: number
  titleField: IField | undefined
  cardFields: IField[]
  /** Whether its `+` adds a record already in this column. */
  canAdd: boolean
  canEdit: (record: IRecord) => boolean
  canDelete: (record: IRecord) => boolean
  canMove: (record: IRecord) => boolean
  /** Where a card here may move to, for each card the member may move. */
  moveTargets: IBoardColumnView[]
  /** The card being dragged, wherever it is from; `null` while none is. */
  dragCardId: string | null
  /** A dragged card is over this column, and may be dropped in it. */
  isDropTarget: boolean
  /** A tab already shows its name and count: they stay for assistive technology alone. */
  nameHidden?: boolean
}>()

const emit = defineEmits<{
  loadMore: []
  hide: []
  add: []
  edit: [record: IRecord]
  delete: [record: IRecord]
  move: [record: IRecord, value: string | null]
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

  @include in-dense {
    gap: rem(4);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: rem(7);
    min-height: var(--control-height);
  }

  &__name {
    min-width: 0;
    margin: 0;
    border-radius: var(--radius-xs);
    font-size: var(--font-size-sm);
    font-weight: 600;

    @include truncate;
    @include focus-ring;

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

  &__add {
    margin-left: auto;
  }

  // Its icon over the cards' own menus below
  &__menu {
    margin-right: rem(3);
  }

  &__count + &__menu {
    margin-left: auto;
  }

  &__drop {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: rem(6);
    min-height: rem(52);
    border: 1px dashed var(--color-accent);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    font-size: var(--font-size-xs);
    font-weight: 500;
    color: var(--color-accent);
  }

  &__drop-icon {
    font-size: rem(17);
  }

  &__cards {
    @include stack(8);

    margin: 0;
    padding: 0;
    list-style: none;

    @include in-dense {
      gap: rem(6);
    }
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
