<template>
  <div class="record-board-card-menu">
    <BaseMenu :label="isChoosingColumn ? moveTitle : actionsLabel">
      <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
        <BaseButton
          :ref="setTriggerRef"
          v-bind="triggerAttrs"
          variant="icon"
          prepend-icon="material-symbols:more-horiz-rounded"
          :label="actionsLabel"
          @click="openActions(toggle)"
        />
      </template>

      <template #default="{ focusItem }">
        <template v-if="!isChoosingColumn">
          <BaseMenuItem icon="material-symbols:open-in-full-rounded" :to="openTo"
            >Open</BaseMenuItem
          >
          <BaseMenuItem
            v-if="canEdit"
            icon="material-symbols:edit-outline-rounded"
            @click="emit('edit')"
          >
            Edit
          </BaseMenuItem>
          <template v-if="moveTargets.length > 0">
            <BaseMenuItem
              class="record-board-card-menu__wide-only"
              icon="material-symbols:east-rounded"
              keep-open
              @click="chooseColumn(focusItem)"
            >
              Move to…
            </BaseMenuItem>
            <BaseMenuItem
              class="record-board-card-menu__compact-only"
              icon="material-symbols:east-rounded"
              @click="isSheetOpen = true"
            >
              Move to…
            </BaseMenuItem>
          </template>
          <template v-if="canDelete">
            <BaseMenuSeparator />
            <BaseMenuItem
              tone="danger"
              icon="material-symbols:delete-outline-rounded"
              @click="emit('delete')"
            >
              Delete
            </BaseMenuItem>
          </template>
        </template>

        <template v-else>
          <!-- The menu's own name says this; shown, not read twice -->
          <div class="record-board-card-menu__head" aria-hidden="true">
            <span class="record-board-card-menu__title">{{ moveTitle }}</span>
            <span class="record-board-card-menu__subtitle">{{ recordLabel }}</span>
          </div>
          <BaseMenuItem
            v-for="target in moveTargets"
            :key="target.key"
            class="record-board-card-menu__target"
            @click="emit('move', target.value)"
          >
            <BaseDot :color="target.color" />
            <span class="record-board-card-menu__name">{{ target.name }}</span>
            <span class="record-board-card-menu__count">{{ target.count }}</span>
          </BaseMenuItem>
        </template>
      </template>
    </BaseMenu>

    <LazyBaseModal
      v-if="isSheetOpen"
      :title="moveTitle"
      :subtitle="recordLabel"
      size="sm"
      @close="isSheetOpen = false"
    >
      <ul class="record-board-card-menu__sheet">
        <li v-for="(target, index) in moveTargets" :key="target.key">
          <button
            type="button"
            class="record-board-card-menu__sheet-target"
            :autofocus="index === 0"
            @click="moveFromSheet(target.value)"
          >
            <BaseDot :color="target.color" />
            <span class="record-board-card-menu__name">{{ target.name }}</span>
            <span class="record-board-card-menu__count">{{ target.count }}</span>
          </button>
        </li>
      </ul>
    </LazyBaseModal>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { IBoardColumnView } from '~/types/board-column'
import type { TUrlQuery } from '#shared/types/query'

/**
 * A card's `⋯`: Open, and whichever of Edit, Move to… and Delete the member may do to it. Move to…
 * turns the menu into the list of columns; below compact that list is a bottom sheet instead.
 */
const props = defineProps<{
  recordNumber: number
  /** How the card is titled, under the list's heading. */
  recordLabel: string
  openTo: { query: TUrlQuery }
  canEdit: boolean
  canDelete: boolean
  /** The columns the card may move to; none leaves Move to… out. */
  moveTargets: IBoardColumnView[]
}>()

const emit = defineEmits<{
  edit: []
  delete: []
  move: [value: string | null]
}>()

const isChoosingColumn = ref(false)
const isSheetOpen = ref(false)

const actionsLabel = computed(() => `Actions for #${props.recordNumber}`)
const moveTitle = computed(() => `Move #${props.recordNumber} to`)

/** Every opening starts at the actions, whatever the menu last showed. */
function openActions(toggle: () => void) {
  isChoosingColumn.value = false
  toggle()
}

async function chooseColumn(focusItem: (index: number) => void) {
  isChoosingColumn.value = true
  await nextTick()
  focusItem(0)
}

function moveFromSheet(value: string | null) {
  isSheetOpen.value = false
  emit('move', value)
}
</script>

<style lang="scss" scoped>
.record-board-card-menu {
  display: inline-flex;

  // `display: none` takes the other copy out of the accessibility tree and the menu's arrow keys
  &__wide-only {
    @include below-compact {
      display: none;
    }
  }

  &__compact-only {
    display: none;

    @include below-compact {
      display: flex;
    }
  }

  &__head {
    @include stack(2);

    max-width: rem(240);
    padding: rem(8) rem(10) rem(6);
  }

  &__title {
    font-size: var(--font-size-sm);
    font-weight: 600;
  }

  &__subtitle {
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);

    @include truncate;
  }

  &__name {
    flex: 1;
    min-width: 0;

    @include truncate;
  }

  &__count {
    flex: none;
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
  }

  &__sheet {
    @include stack(2);

    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__sheet-target {
    display: flex;
    align-items: center;
    gap: rem(10);
    width: 100%;
    min-height: rem(44);
    padding: 0 rem(12);
    border: none;
    border-radius: var(--radius-md);
    background: none;
    font: inherit;
    font-size: var(--font-size-md);
    color: var(--color-text);
    text-align: left;
    cursor: pointer;

    @include focus-ring;

    @include hover {
      background: var(--color-surface-hover);
    }
  }
}
</style>
