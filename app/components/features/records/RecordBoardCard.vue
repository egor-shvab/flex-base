<template>
  <article
    class="record-board-card"
    :class="{
      'record-board-card--draggable': isDraggable,
      'record-board-card--drag-source': isDragSource,
    }"
    :aria-labelledby="titleId"
    :[CARD_ID_ATTRIBUTE]="record.id"
  >
    <div class="record-board-card__head">
      <NuxtLink
        :id="titleId"
        class="record-board-card__title"
        :class="{ 'record-board-card__title--untitled': label === null }"
        :to="openTo"
        draggable="false"
      >
        {{ label ?? 'Untitled' }}
      </NuxtLink>
      <RecordBoardCardMenu
        class="record-board-card__menu"
        :record-number="record.number"
        :record-label="label ?? 'Untitled'"
        :open-to="openTo"
        :can-edit="canEdit"
        :can-delete="canDelete"
        :move-targets="moveTargets"
        @edit="emit('edit')"
        @delete="emit('delete')"
        @move="emit('move', $event)"
      />
    </div>

    <dl v-if="fields.length > 0" class="record-board-card__fields">
      <div v-for="field in fields" :key="field.key" class="record-board-card__field">
        <dt class="g-visually-hidden">{{ field.name }}</dt>
        <dd class="record-board-card__value">
          <RecordFieldValue :record="record" :column="field" layout="card" />
        </dd>
      </div>
    </dl>

    <span class="record-board-card__number">#{{ record.number }}</span>
  </article>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import { CARD_ID_ATTRIBUTE } from '~/components/features/records/RecordsBoardView/useCardDrag'
import { useDetailLink } from '~/composables/useDetailLink'
import type { IBoardColumnView } from '~/types/board-column'
import type { IField } from '#shared/types/field'
import type { IRecord } from '#shared/types/record'
import { buildRecordLabel } from '#shared/utils/record-label'

/**
 * A record on the board: its title links to the record's dialog, its `⋯` holds what the member may
 * do to it, and a few more of its fields follow, each as the table draws it.
 */
const props = defineProps<{
  record: IRecord
  tableNumber: number
  /** What names the card; without one, or blank, it reads «Untitled». */
  titleField: IField | undefined
  fields: IField[]
  canEdit: boolean
  canDelete: boolean
  /** The columns its menu offers to move it to; none leaves Move to… out. */
  moveTargets: IBoardColumnView[]
  isDraggable: boolean
  /** The card a drag is carrying: it stays, faded, where it was. */
  isDragSource: boolean
}>()

const emit = defineEmits<{
  edit: []
  delete: []
  move: [value: string | null]
}>()

const titleId = useId()
const detailTo = useDetailLink()

const openTo = computed(() =>
  detailTo({ tableAddress: String(props.tableNumber), recordAddress: String(props.record.number) }),
)

const label = computed(() => buildRecordLabel(props.record, props.titleField?.key))
</script>

<style lang="scss" scoped>
.record-board-card {
  @include stack(8);

  padding: rem(10) rem(11);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);

  @include in-dense {
    gap: rem(4);
    padding: rem(6) rem(8);
  }

  &--draggable {
    cursor: grab;
  }

  &--drag-source {
    border-style: dashed;
    border-color: var(--color-border-strong);
    opacity: 0.45;
  }

  &__head {
    display: flex;
    align-items: flex-start;
    gap: rem(6);
  }

  &__menu {
    flex: none;
    // The 36px button keeps its target while the row stays the title's height
    margin: rem(-6) rem(-8) rem(-6) auto;

    @include in-dense {
      margin: rem(-2) rem(-5) rem(-2) auto;
    }
  }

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

    @include in-dense {
      gap: rem(4);
    }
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
