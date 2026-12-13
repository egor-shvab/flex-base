<template>
  <BasePopover class="records-board-hidden" label="Columns on this board">
    <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
      <BaseButton
        :id="id"
        :ref="setTriggerRef"
        v-bind="triggerAttrs"
        variant="ghost"
        prepend-icon="material-symbols:visibility-off-outline-rounded"
        selected
        icon-only-below-compact
        @click="toggle"
      >
        Hidden columns
        <template #count>
          <BaseCount>{{ hiddenCount }}</BaseCount>
        </template>
      </BaseButton>
    </template>

    <template #default="{ dismiss }">
      <BasePopoverPanel
        class="records-board-hidden__panel"
        heading="Columns on this board"
        hint="Only you see which columns are hidden."
        @close="dismiss"
      >
        <ul class="records-board-hidden__list">
          <li
            v-for="(column, index) in columns"
            :key="column.key"
            class="records-board-hidden__row"
          >
            <BaseCheckbox
              :id="`${id}-${index}`"
              class="records-board-hidden__shown"
              :model-value="!column.isHidden"
              :label="column.name"
              @update:model-value="emit('toggle', column.value)"
            />
            <span class="records-board-hidden__count">{{ column.count }}</span>
          </li>
        </ul>

        <template #footer>
          <BaseButton
            variant="secondary"
            prepend-icon="material-symbols:visibility-outline-rounded"
            @click="showAll(dismiss)"
          >
            Show all columns
          </BaseButton>
        </template>
      </BasePopoverPanel>
    </template>
  </BasePopover>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { IBoardColumnView } from '~/types/board-column'

/** The board's «Hidden columns» button and the list it opens, to show columns again. */
const props = defineProps<{
  /** The trigger's id, so the board can return focus to it. */
  id: string
  /** Every column the board has, shown or not. */
  columns: IBoardColumnView[]
}>()

const emit = defineEmits<{
  toggle: [value: string | null]
  showAll: []
}>()

const hiddenCount = computed(() => props.columns.filter((column) => column.isHidden).length)

function showAll(dismiss: () => void) {
  dismiss()
  emit('showAll')
}
</script>

<style lang="scss" scoped>
.records-board-hidden {
  &__panel {
    width: rem(300);

    @include below-compact {
      width: auto;
    }
  }

  &__count {
    flex: none;
    font-family: var(--font-mono);
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  &__list {
    @include stack(2);

    flex: 1 1 auto;
    min-height: 0;
    margin: 0;
    padding: rem(6) rem(16) rem(6) rem(8);
    overflow-y: auto;
    list-style: none;
  }

  &__row {
    display: flex;
    align-items: center;
    gap: rem(8);
  }

  &__shown {
    flex: 1;
    min-width: 0;
    padding: 0 rem(8);
  }
}
</style>
