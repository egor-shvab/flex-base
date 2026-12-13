<template>
  <BaseModal title="Columns" variant="drawer" @close="emit('close')">
    <div class="records-columns">
      <p class="g-note">Only you see this layout. Drag a header’s edge for an exact width.</p>

      <div v-if="status === 'failed'" class="records-columns__state">
        <BaseErrorBanner message="Your column layout couldn’t be loaded." />
        <BaseButton variant="secondary" @click="emit('retry')">Try again</BaseButton>
      </div>

      <p v-else-if="status !== 'ready'" class="records-columns__state" role="status">
        Loading your columns…
      </p>

      <BaseReorderList
        v-else
        ref="listRef"
        class="records-columns__list"
        id-prefix="columns-shown"
        :items="items"
        @toggle="setHidden"
        @move="move"
      >
        <template #before>
          <li class="records-columns__pinned">
            <Icon
              name="material-symbols:lock-outline-rounded"
              class="records-columns__lock"
              aria-hidden="true"
            />
            <span class="records-columns__pinned-name">Record #</span>
            <span class="records-columns__pinned-note">Always shown</span>
          </li>
        </template>
        <template #controls="{ item }">
          <BaseSelect
            :id="`columns-width-${item.key}`"
            class="records-columns__width"
            :aria-label="`Width of ${item.label}`"
            :model-value="toWidthValue(item.column.width)"
            :options="widthOptionsFor(item.column.width)"
            @update:model-value="setWidth(item.column, $event)"
          />
        </template>
      </BaseReorderList>
    </div>

    <template #footer>
      <span v-if="status === 'ready'" class="g-note records-columns__summary">
        {{ shownCount }} of {{ columns.length }} columns shown
      </span>
      <BaseButton v-if="status === 'ready' && !isDefault" variant="secondary" @click="resetColumns">
        Reset to default
      </BaseButton>
      <BaseButton @click="emit('close')">Done</BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { TLoadStatus } from '~/types/load-status'
import type { IReorderItem } from '~/types/reorder-list'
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
  close: []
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

interface IColumnItem extends IReorderItem {
  column: ILayoutColumn
}

/** `BaseReorderList`'s exposed API; a generic component has no `InstanceType`. */
const listRef = ref<{ focusFirst: () => void }>()

const items = computed<IColumnItem[]>(() =>
  props.columns.map((column) => ({
    key: column.field.key,
    label: column.field.name,
    isChecked: !column.hidden,
    isCheckable: true,
    isMovable: true,
    column,
  })),
)

const shownCount = computed(() => props.columns.filter((column) => !column.hidden).length)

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

function setHidden(item: IColumnItem, isShown: boolean) {
  emit('update:columns', setColumnHidden(props.columns, item.key, !isShown))
}

function setWidth(column: ILayoutColumn, value: string) {
  if (value === CUSTOM_WIDTH) return
  const width = value === AUTO_WIDTH ? null : Number(value)
  emit('update:columns', setColumnWidth(props.columns, column.field.key, width))
}

/** The reset button leaves with the custom layout, so focus moves to the list it reset. */
function resetColumns() {
  emit('reset')
  void nextTick(() => listRef.value?.focusFirst())
}

function move(item: IColumnItem, index: number) {
  emit('update:columns', setColumnIndex(props.columns, item.key, index))
}
</script>

<style lang="scss" scoped>
.records-columns {
  @include stack(12);

  &__pinned-note {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  &__state {
    @include stack(12);

    align-items: flex-start;
    font-size: var(--font-size-md);
    color: var(--color-text-secondary);
  }

  // The checkboxes' own padding lines their labels up with the note's
  &__list {
    margin-inline: rem(-8);
  }

  &__pinned {
    display: flex;
    align-items: center;
    gap: rem(10);
    min-height: var(--control-height);
    padding: 0 rem(8);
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

  &__width {
    flex: none;
    width: rem(132);

    @include below-compact {
      width: rem(112);
    }
  }

  &__summary {
    flex: 1;
    min-width: 0;
  }
}
</style>
