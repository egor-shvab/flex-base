<template>
  <ul ref="listRef" class="base-reorder-list">
    <slot name="before" />
    <li v-for="(item, index) in items" :key="item.key" class="base-reorder-list__row">
      <BaseCheckbox
        :id="`${idPrefix}-${item.key}`"
        class="base-reorder-list__check"
        :model-value="item.isChecked"
        :label="item.label"
        :disabled="!item.isChecked && !item.isCheckable"
        @update:model-value="emit('toggle', item, $event)"
      />
      <slot name="controls" :item="item" />
      <template v-if="item.isMovable">
        <BaseButton
          variant="icon"
          prepend-icon="material-symbols:arrow-upward-rounded"
          :label="moveLabel(item, -1)"
          :disabled="!canMove(index, -1)"
          @click="move(item, index, -1)"
        />
        <BaseButton
          variant="icon"
          prepend-icon="material-symbols:arrow-downward-rounded"
          :label="moveLabel(item, 1)"
          :disabled="!canMove(index, 1)"
          @click="move(item, index, 1)"
        />
      </template>
      <!-- Holds the moves' place, so the rows' controls stay in one column -->
      <span v-else class="base-reorder-list__no-move" aria-hidden="true" />
    </li>
  </ul>
</template>

<script setup lang="ts" generic="TItem extends IReorderItem">
import { nextTick, ref } from 'vue'
import type { IReorderItem } from '~/types/reorder-list'

/**
 * A list a person reorders and picks from with the keyboard: a checkbox per row, then the row's
 * own controls, then Move up and Move down. A row moves only past another movable one.
 */
const props = defineProps<{
  items: TItem[]
  /** Prefixes each checkbox's id, so two lists on a page never share one. */
  idPrefix: string
}>()

const emit = defineEmits<{
  toggle: [item: TItem, isChecked: boolean]
  /** `index` is the row's place once moved. */
  move: [item: TItem, index: number]
}>()

defineSlots<{
  /** Rows of the list's own before the items, such as one that cannot move. */
  before?: () => unknown
  controls?: (props: { item: TItem }) => unknown
}>()

const listRef = ref<HTMLElement>()

function moveLabel(item: IReorderItem, step: -1 | 1): string {
  return `Move ${item.label} ${step === -1 ? 'up' : 'down'}`
}

function canMove(index: number, step: -1 | 1): boolean {
  return props.items[index + step]?.isMovable === true
}

/**
 * Its row is moved in the DOM, which drops focus from the button pressed: focus follows it, or
 * goes to the other direction once the row reaches an end.
 */
function move(item: TItem, index: number, step: -1 | 1) {
  emit('move', item, index + step)
  void nextTick(() => {
    const findButton = (direction: -1 | 1) =>
      listRef.value?.querySelector<HTMLButtonElement>(
        `button[aria-label="${CSS.escape(moveLabel(item, direction))}"]`,
      )
    const pressed = findButton(step)
    ;(pressed && !pressed.disabled ? pressed : findButton(step === -1 ? 1 : -1))?.focus()
  })
}

/** For a control that leaves with what it did, such as a reset: focus lands on the first row. */
function focusFirst() {
  listRef.value?.querySelector<HTMLElement>('input')?.focus()
}

defineExpose({ focusFirst })
</script>

<style lang="scss" scoped>
.base-reorder-list {
  @include stack(2);

  margin: 0;
  padding: 0;
  list-style: none;

  &__row {
    display: flex;
    align-items: center;
    gap: rem(4);
  }

  &__no-move {
    flex: none;
    width: calc(var(--control-height) * 2 + #{rem(4)});
  }

  &__check {
    flex: 1;
    min-width: 0;
    padding: 0 rem(8);
  }
}
</style>
