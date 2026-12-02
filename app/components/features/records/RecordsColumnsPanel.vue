<template>
  <BasePopover class="records-columns" label="Columns">
    <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
      <BaseButton
        :ref="setTriggerRef"
        v-bind="triggerAttrs"
        variant="ghost"
        prepend-icon="material-symbols:view-column-outline-rounded"
        :selected="!isDefault"
        icon-only-below-compact
        @click="toggle"
      >
        Columns
        <BaseCount v-if="hiddenCount > 0" class="records-columns__count">
          {{ hiddenCount }} hidden
        </BaseCount>
      </BaseButton>
    </template>

    <template #default="{ dismiss }">
      <div class="records-columns__panel">
        <header class="records-columns__head">
          <div class="records-columns__title">
            <span class="records-columns__heading">Columns</span>
            <span class="records-columns__hint">
              Only you see this layout. Drag a header’s edge for an exact width.
            </span>
          </div>
          <BaseButton
            variant="icon"
            prepend-icon="material-symbols:close-rounded"
            label="Close"
            @click="dismiss"
          />
        </header>

        <div v-if="status === 'failed'" class="records-columns__state">
          <BaseErrorBanner message="Your column layout couldn’t be loaded." />
          <BaseButton variant="secondary" @click="emit('retry')">Try again</BaseButton>
        </div>

        <p v-else-if="status !== 'ready'" class="records-columns__state" role="status">
          Loading your columns…
        </p>

        <template v-else>
          <ul ref="listRef" class="records-columns__list">
            <li class="records-columns__row records-columns__row--pinned">
              <Icon
                name="material-symbols:lock-outline-rounded"
                class="records-columns__lock"
                aria-hidden="true"
              />
              <span class="records-columns__pinned-name">Record #</span>
              <span class="records-columns__pinned-note">Always shown</span>
            </li>
            <li
              v-for="(column, index) in columns"
              :key="column.field.key"
              class="records-columns__row"
            >
              <BaseCheckbox
                :id="`columns-shown-${column.field.key}`"
                class="records-columns__shown"
                :model-value="!column.hidden"
                :label="column.field.name"
                @update:model-value="setHidden(column, !$event)"
              />
              <BaseSelect
                :id="`columns-width-${column.field.key}`"
                class="records-columns__width"
                :aria-label="`Width of ${column.field.name}`"
                :model-value="toWidthValue(column.width)"
                :options="widthOptionsFor(column.width)"
                @update:model-value="setWidth(column, $event)"
              />
              <BaseButton
                variant="icon"
                prepend-icon="material-symbols:arrow-upward-rounded"
                :label="moveLabel(column, -1)"
                :disabled="index === 0"
                @click="move(column, index, -1)"
              />
              <BaseButton
                variant="icon"
                prepend-icon="material-symbols:arrow-downward-rounded"
                :label="moveLabel(column, 1)"
                :disabled="index === columns.length - 1"
                @click="move(column, index, 1)"
              />
            </li>
          </ul>

          <footer class="records-columns__foot">
            <span class="records-columns__summary">
              {{ shownCount }} of {{ columns.length }} columns shown
            </span>
            <BaseButton v-if="!isDefault" variant="secondary" @click="resetColumns">
              Reset to default
            </BaseButton>
          </footer>
        </template>
      </div>
    </template>
  </BasePopover>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { TLoadStatus } from '~/types/load-status'
import type { ISelectOption } from '~/types/select'
import {
  setColumnHidden,
  setColumnIndex,
  setColumnWidth,
  type ILayoutColumn,
} from '~/utils/column-layout'

const props = defineProps<{
  columns: ILayoutColumn[]
  isDefault: boolean
  status: TLoadStatus
}>()

const emit = defineEmits<{
  'update:columns': [columns: ILayoutColumn[]]
  reset: []
  retry: []
}>()

const AUTO_WIDTH = 'auto'
const CUSTOM_WIDTH = 'custom'

/** A column's whole width; a header drag sets any other, offered back as its own option. */
const WIDTH_PRESETS: ISelectOption[] = [
  { value: AUTO_WIDTH, label: 'Auto' },
  { value: '120', label: 'Narrow' },
  { value: '200', label: 'Medium' },
  { value: '320', label: 'Wide' },
  { value: '480', label: 'Extra wide' },
]

const listRef = ref<HTMLElement>()

const hiddenCount = computed(() => props.columns.filter((column) => column.hidden).length)
const shownCount = computed(() => props.columns.length - hiddenCount.value)

function isPresetWidth(width: number | null): boolean {
  return width === null || WIDTH_PRESETS.some((preset) => preset.value === String(width))
}

function toWidthValue(width: number | null): string {
  if (width === null) return AUTO_WIDTH
  return isPresetWidth(width) ? String(width) : CUSTOM_WIDTH
}

function widthOptionsFor(width: number | null): ISelectOption[] {
  return isPresetWidth(width)
    ? WIDTH_PRESETS
    : [...WIDTH_PRESETS, { value: CUSTOM_WIDTH, label: `${width} px` }]
}

function setHidden(column: ILayoutColumn, hidden: boolean) {
  emit('update:columns', setColumnHidden(props.columns, column.field.key, hidden))
}

function setWidth(column: ILayoutColumn, value: string) {
  if (value === CUSTOM_WIDTH) return
  const width = value === AUTO_WIDTH ? null : Number(value)
  emit('update:columns', setColumnWidth(props.columns, column.field.key, width))
}

/** The reset button leaves with the custom layout, so focus moves to the list it reset. */
function resetColumns() {
  emit('reset')
  void nextTick(() => listRef.value?.querySelector<HTMLElement>('input')?.focus())
}

const moveLabel = (column: ILayoutColumn, step: -1 | 1) =>
  `Move ${column.field.name} ${step === -1 ? 'up' : 'down'}`

/**
 * Its row is moved in the DOM, which drops focus from the button pressed: focus follows it, or
 * goes to the other direction once the row reaches an end.
 */
function move(column: ILayoutColumn, index: number, step: -1 | 1) {
  emit('update:columns', setColumnIndex(props.columns, column.field.key, index + step))
  void nextTick(() => {
    const findButton = (direction: -1 | 1) =>
      listRef.value?.querySelector<HTMLButtonElement>(
        `button[aria-label="${CSS.escape(moveLabel(column, direction))}"]`,
      )
    const pressed = findButton(step)
    ;(pressed && !pressed.disabled ? pressed : findButton(step === -1 ? 1 : -1))?.focus()
  })
}
</script>

<style lang="scss" scoped>
.records-columns {
  &__count {
    @include below-compact {
      display: none;
    }
  }

  // Only the list scrolls: the head and the reset stay in reach in a long table
  &__panel {
    display: flex;
    flex-direction: column;
    min-height: 0;
    width: rem(456);
    max-width: 100%;

    @include below-compact {
      width: auto;
    }
  }

  &__head {
    display: flex;
    align-items: flex-start;
    gap: rem(10);
    padding: rem(12) rem(12) rem(10) rem(16);
    border-bottom: 1px solid var(--color-border-subtle);
  }

  &__title {
    @include stack(2);

    flex: 1;
    min-width: 0;
    padding-top: rem(4);
  }

  &__heading {
    font-size: var(--font-size-lg);
    font-weight: 600;
  }

  &__hint,
  &__summary,
  &__pinned-note {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  &__state {
    @include stack(12);

    align-items: flex-start;
    padding: rem(16);
    font-size: var(--font-size-md);
    color: var(--color-text-secondary);
  }

  &__list {
    @include stack(2);

    flex: 1 1 auto;
    min-height: 0;
    padding: rem(6) rem(8);
    overflow-y: auto;
  }

  &__row {
    display: flex;
    align-items: center;
    gap: rem(4);

    &--pinned {
      gap: rem(10);
      min-height: var(--control-height);
      padding: 0 rem(8);
    }
  }

  &__lock {
    flex: none;
    font-size: rem(18);
    color: var(--color-text-subtle);
  }

  &__pinned-name {
    flex: 1;
    min-width: 0;
    font-size: var(--font-size-md);
    color: var(--color-text-secondary);
  }

  &__shown {
    flex: 1;
    min-width: 0;
    padding: 0 rem(8);
  }

  &__width {
    flex: none;
    width: rem(132);

    @include below-compact {
      width: rem(112);
    }
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: rem(8);
    min-height: rem(56);
    padding: rem(10) rem(12) rem(10) rem(16);
    border-top: 1px solid var(--color-border-subtle);
  }

  &__summary {
    flex: 1;
  }
}
</style>
