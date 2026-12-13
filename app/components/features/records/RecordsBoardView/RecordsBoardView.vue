<template>
  <BaseCard v-if="groupFields.length === 0" class="records-board-view">
    <BaseEmptyState
      class="records-board-view__empty"
      title="No single-select field to group by"
      icon="material-symbols:view-kanban-outline-rounded"
    >
      A board turns each option of a single-select field into a column.
      {{
        settingsTo ? 'Add one in table settings.' : 'Someone who manages this table can add one.'
      }}
      <template v-if="settingsTo" #action>
        <BaseButton variant="secondary" :to="settingsTo">Open table settings</BaseButton>
      </template>
    </BaseEmptyState>
  </BaseCard>

  <RecordsViewFrame
    v-else
    :id="FIELD_SELECT_ID"
    class="records-board-view"
    field-label="Group by"
    :fields="groupFields"
    :field="groupField"
    icon="material-symbols:view-kanban-outline-rounded"
    prompt-title="Choose a field to group by"
    prompt-message="Each option of a single-select field becomes a column."
    @update:field-key="viewSettingsStore.setBoardField"
  >
    <template #toolbar="{ field }">
      <span v-if="isBoardReady" class="records-board-view__summary">
        {{ formatCount(recordCount, 'record')
        }}<span class="records-board-view__summary-columns">
          · {{ formatCount(shownViews.length, 'column') }}</span
        >
      </span>
      <RecordsBoardHiddenColumns
        v-if="isBoardReady && hiddenCount > 0"
        :id="HIDDEN_COLUMNS_ID"
        class="records-board-view__hidden"
        :columns="columnViews"
        @toggle="viewSettingsStore.toggleBoardColumn"
        @show-all="showAllColumns"
      />
      <BaseButton
        :id="CARD_PANEL_ID"
        class="records-board-view__card"
        :class="{ 'records-board-view__card--first': !(isBoardReady && hiddenCount > 0) }"
        variant="ghost"
        prepend-icon="material-symbols:id-card-outline-rounded"
        :selected="!isCardAutomatic"
        icon-only-below-compact
        @click="isCardPanelOpen = true"
      >
        Card
      </BaseButton>
      <LazyRecordsBoardCardPanel
        v-if="isCardPanelOpen"
        :fields="fieldsStore.fields"
        :group-field="field"
        :chosen-title-field="viewSettingsStore.boardTitleField"
        :title-field="cardLayout.titleField"
        :automatic-title-field="cardLayout.automaticTitleField"
        :card-fields="cardLayout.fields"
        :stored-card-field-keys="viewSettingsStore.settings.board.cardFieldKeys"
        :is-automatic="isCardAutomatic"
        @update:title-field-key="viewSettingsStore.setBoardTitleField"
        @update:card-field-keys="viewSettingsStore.setBoardCardFields"
        @reset="viewSettingsStore.resetBoardCard"
        @close="isCardPanelOpen = false"
      />
    </template>

    <template #default="{ field }">
      <div class="records-board-view__body">
        <div v-if="boardStore.status === 'failed'" class="records-board-view__state">
          <BaseErrorBanner>
            Couldn’t load the board. Check your connection and try again.
            <BaseButton variant="link" @click="retry(field)">Try again</BaseButton>
          </BaseErrorBanner>
        </div>

        <!-- Nothing until the skeleton's delay passes: "no records" would be a claim about unseen data -->
        <template v-else-if="isBoardLoading || isSkeletonShown">
          <div v-if="isSkeletonShown" class="records-board-view__skeleton" aria-busy="true">
            <span class="g-visually-hidden" role="status">Loading the board…</span>
            <div
              v-for="(cardCount, column) in SKELETON_CARD_COUNTS"
              :key="column"
              class="records-board-view__skeleton-column"
            >
              <BaseSkeleton class="records-board-view__skeleton-name" />
              <div v-for="card in cardCount" :key="card" class="records-board-view__skeleton-card">
                <BaseSkeleton class="records-board-view__skeleton-line" />
                <BaseSkeleton class="records-board-view__skeleton-line--short" />
              </div>
            </div>
          </div>
        </template>

        <BaseEmptyState
          v-else-if="recordCount === 0"
          class="records-board-view__empty"
          role="status"
          :title="emptyTitle"
          :icon="emptyIcon"
        >
          {{ isNarrowed || canCreate ? emptyMessage : 'Records added to this table appear here.' }}
          <template v-if="isNarrowed || canCreate" #action>
            <BaseButton v-if="isNarrowed" @click="emit('clearNarrowing')">
              Show all records
            </BaseButton>
            <BaseButton v-else @click="emit('create')">Add record</BaseButton>
          </template>
        </BaseEmptyState>

        <BaseEmptyState
          v-else-if="shownViews.length === 0"
          class="records-board-view__empty"
          title="Every column is hidden"
          icon="material-symbols:visibility-off-outline-rounded"
        >
          Only you see which columns are hidden.
          <template #action>
            <BaseButton variant="secondary" @click="showAllColumns">Show all columns</BaseButton>
          </template>
        </BaseEmptyState>

        <template v-else>
          <BaseErrorBanner
            v-if="boardStore.moveFailure"
            class="records-board-view__move-failed"
            :message="`Couldn’t move #${boardStore.moveFailure.recordNumber}: ${boardStore.moveFailure.message}`"
          />

          <div
            ref="columnsRef"
            class="records-board-view__columns"
            :class="{ 'records-board-view__columns--dragging': drag !== null }"
          >
            <section
              v-for="view in shownViews"
              :key="view.key"
              class="records-board-view__column"
              :class="{ 'records-board-view__column--drop-target': targetKey === view.key }"
              :aria-labelledby="headingId(view)"
              v-bind="{ [COLUMN_KEY_ATTRIBUTE]: view.key }"
            >
              <RecordBoardColumn
                :column="columnOf(view)"
                :view="view"
                :heading-id="headingId(view)"
                :table-number="tableNumber"
                :title-field="cardLayout.titleField"
                :card-fields="cardLayout.fields"
                :can-add="canAddTo(view)"
                :can-edit="canEdit"
                :can-delete="canDelete"
                :can-move="canMove"
                :move-targets="moveTargetsFrom(view)"
                :drag-card-id="drag?.cardId ?? null"
                :is-drop-target="targetKey === view.key"
                @load-more="loadMore(field, view.value)"
                @hide="hideColumn(view.value)"
                @add="addToColumn(field, view)"
                @edit="emit('edit', $event)"
                @delete="emit('delete', $event)"
                @move="(record, value) => moveCard(field, record.id, value)"
              />
            </section>
          </div>

          <footer class="records-board-view__foot">
            <span class="g-eyebrow">Grouped by {{ field.name }}</span>
            <span v-if="announcement === '' && canMoveAny" class="records-board-view__hint">
              Drag a card, or use its menu’s Move to…, to set its {{ field.name }}.
            </span>
            <span class="records-board-view__note" aria-live="polite">{{ announcement }}</span>
          </footer>

          <Teleport to="body">
            <div
              v-if="drag"
              class="records-board-view__ghost"
              :style="{ left: `${drag.x + 12}px`, top: `${drag.y + 8}px` }"
              aria-hidden="true"
            >
              <span class="records-board-view__ghost-title">{{ ghost?.label }}</span>
              <span class="records-board-view__ghost-number">#{{ ghost?.number }}</span>
            </div>
          </Teleport>

          <BaseTabStrip
            v-if="selectedView"
            id="board-tabs"
            v-model="selectedKey"
            class="records-board-view__tabs"
            label="Columns"
            :tabs="tabs"
          >
            <div class="records-board-view__tab-column">
              <RecordBoardColumn
                :column="columnOf(selectedView)"
                :view="selectedView"
                :heading-id="TAB_HEADING_ID"
                name-hidden
                :table-number="tableNumber"
                :title-field="cardLayout.titleField"
                :card-fields="cardLayout.fields"
                :can-add="canAddTo(selectedView)"
                :can-edit="canEdit"
                :can-delete="canDelete"
                :can-move="canMove"
                :move-targets="moveTargetsFrom(selectedView)"
                :drag-card-id="null"
                :is-drop-target="false"
                @load-more="loadMore(field, selectedView.value)"
                @hide="hideColumn(selectedView.value)"
                @add="addToColumn(field, selectedView)"
                @edit="emit('edit', $event)"
                @delete="emit('delete', $event)"
                @move="(record, value) => moveCard(field, record.id, value)"
              />
            </div>
          </BaseTabStrip>
        </template>
      </div>
    </template>
  </RecordsViewFrame>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  CARD_ID_ATTRIBUTE,
  COLUMN_KEY_ATTRIBUTE,
  useCardDrag,
} from '~/components/features/records/RecordsBoardView/useCardDrag'
import { useDelayedFlag } from '~/composables/useDelayedFlag'
import { useFieldsStore } from '~/stores/fields'
import { useRecordBoardStore, type IBoardColumnState } from '~/stores/record-board'
import { useViewSettingsStore } from '~/stores/view-settings'
import type { IBoardColumnView } from '~/types/board-column'
import type { ITabStripTab } from '~/types/select'
import type { ILayoutColumn } from '~/utils/column-layout'
import { formatCount } from '~/utils/format'
import {
  buildBoardCardLayout,
  findDefaultBoardColumn,
  toBoardColumnKey,
  toBoardColumnValue,
  toBoardColumnViews,
  type IBoardCardLayout,
} from '~/utils/record-board'
import { canGroupRecords } from '#shared/field-types/table-view'
import type { IField } from '#shared/types/field'
import type { IRecord, IRecordQueryState, TRecordData } from '#shared/types/record'
import { buildRecordLabel } from '#shared/utils/record-label'

/**
 * The records page's board: a column per choice of the single-select field it groups by, with a
 * tab per column instead below compact. The page loads it; this view reads more of a column and
 * moves cards, by pointer or by a card's menu, writing the record's grouping value.
 */
const props = defineProps<{
  workspaceAddress: string
  tableAddress: string
  tableNumber: number
  query: IRecordQueryState
  layoutColumns: ILayoutColumn[]
  canCreate: boolean
  canEdit: (record: IRecord) => boolean
  canDelete: (record: IRecord) => boolean
  isNarrowed: boolean
  emptyTitle: string
  emptyMessage: string
  emptyIcon: string
  /** Where the table's fields are managed; `null` for a member who may not manage them. */
  settingsTo: string | null
}>()

const emit = defineEmits<{
  /** `initialData` holds the value of the column whose `+` was pressed. */
  create: [initialData?: TRecordData]
  edit: [record: IRecord]
  delete: [record: IRecord]
  clearNarrowing: []
}>()

const FIELD_SELECT_ID = 'board-field'
const HIDDEN_COLUMNS_ID = 'board-hidden-columns'
const CARD_PANEL_ID = 'board-card'
const TAB_HEADING_ID = 'board-tab-heading'
/** `BaseTabStrip`'s panel for `board-tabs`. */
const TAB_PANEL_ID = 'board-tabs-panel'
/** Fixed, never the field's choices: mid-navigation those belong to the table being left. */
const SKELETON_CARD_COUNTS = [3, 2, 4, 1]

const fieldsStore = useFieldsStore()
const boardStore = useRecordBoardStore()
const viewSettingsStore = useViewSettingsStore()

const groupFields = computed(() => fieldsStore.fields.filter(canGroupRecords))

const isBoardLoading = computed(
  () => boardStore.status === 'loading' && boardStore.columns.length === 0,
)
const isSkeletonShown = useDelayedFlag(isBoardLoading)

/** Counts a refetch is about to replace are not shown: they describe the view being left. */
const isBoardReady = computed(() => boardStore.status === 'ready')

const groupField = computed(() => viewSettingsStore.boardGroupField)

const columnViews = computed<IBoardColumnView[]>(() =>
  groupField.value
    ? toBoardColumnViews(
        boardStore.columns,
        groupField.value,
        viewSettingsStore.settings.board.hiddenColumns,
      )
    : [],
)
const shownViews = computed(() => columnViews.value.filter((view) => !view.isHidden))
const hiddenCount = computed(() => columnViews.value.length - shownViews.value.length)
const recordCount = computed(() =>
  boardStore.columns.reduce((total, column) => total + column.count, 0),
)

function columnOf(view: IBoardColumnView): IBoardColumnState {
  return boardStore.columns.find((column) => column.value === view.value)!
}

const cardLayout = computed<IBoardCardLayout>(() =>
  groupField.value
    ? buildBoardCardLayout(props.layoutColumns, fieldsStore.fields, groupField.value, {
        titleField: viewSettingsStore.boardTitleField,
        cardFieldKeys: viewSettingsStore.settings.board.cardFieldKeys,
      })
    : { titleField: undefined, automaticTitleField: undefined, fields: [] },
)

const isCardPanelOpen = ref(false)

const isCardAutomatic = computed(
  () =>
    viewSettingsStore.boardTitleField === undefined &&
    viewSettingsStore.settings.board.cardFieldKeys === null,
)

function headingId(view: IBoardColumnView): string {
  return `board-column-${columnViews.value.indexOf(view)}`
}

/** A phone's open tab. Local: it is where the member is looking, not a setting. */
const chosenKey = ref<string | null>(null)

const selectedView = computed(
  () =>
    shownViews.value.find((view) => view.key === chosenKey.value) ??
    findDefaultBoardColumn(shownViews.value),
)

const selectedKey = computed({
  get: () => selectedView.value?.key ?? '',
  set: (key: string) => {
    chosenKey.value = key
  },
})

const tabs = computed<ITabStripTab[]>(() =>
  shownViews.value.map((view) => ({
    key: view.key,
    label: view.name,
    count: view.count,
    color: view.color,
  })),
)

function toSource(field: IField) {
  return {
    workspaceAddress: props.workspaceAddress,
    tableAddress: props.tableAddress,
    groupFieldKey: field.key,
  }
}

function retry(field: IField) {
  return boardStore.fetchBoard(toSource(field), props.query)
}

function loadMore(field: IField, value: string | null) {
  return boardStore.loadMoreColumn(toSource(field), props.query, value)
}

function focusById(id: string) {
  document.getElementById(id)?.focus()
}

/** A member who may not write the grouping field moves nothing, whatever the record. */
const isGroupFieldWritable = computed(
  () => groupField.value !== undefined && !fieldsStore.readOnlyFieldIds.has(groupField.value.id),
)

/** «No {field}» holds no record of a required field, so nothing is moved or added to it. */
function canHold(view: IBoardColumnView): boolean {
  return view.value !== null || groupField.value?.required !== true
}

function canMove(record: IRecord): boolean {
  return isGroupFieldWritable.value && props.canEdit(record)
}

const canMoveAny = computed(() => boardStore.columns.some((column) => column.records.some(canMove)))

/** Every column but the card's own, those the member hid included: a filter already left out the rest. */
function moveTargetsFrom(view: IBoardColumnView): IBoardColumnView[] {
  return columnViews.value.filter((target) => target.value !== view.value && canHold(target))
}

function canAddTo(view: IBoardColumnView): boolean {
  return props.canCreate && isGroupFieldWritable.value && canHold(view)
}

function addToColumn(field: IField, view: IBoardColumnView) {
  emit('create', { [field.key]: view.value })
}

function findCard(recordId: string): { record: IRecord; column: IBoardColumnState } | undefined {
  for (const column of boardStore.columns) {
    const record = column.records.find((candidate) => candidate.id === recordId)
    if (record) return { record, column }
  }
  return undefined
}

function findViewOf(value: string | null): IBoardColumnView | undefined {
  return columnViews.value.find((view) => view.value === value)
}

/** What a screen reader hears of the last move, and what the footer says of it. */
const announcement = ref('')

const columnsRef = ref<HTMLElement>()

function isDisplayed(element: HTMLElement | undefined): element is HTMLElement {
  return element !== undefined && getComputedStyle(element).display !== 'none'
}

function findCardMenuButton(recordId: string): HTMLElement | null {
  return (
    columnsRef.value?.querySelector<HTMLElement>(
      `[${CARD_ID_ATTRIBUTE}="${CSS.escape(recordId)}"] [aria-haspopup="menu"]`,
    ) ?? null
  )
}

/**
 * Focus follows the card to its new column. A card that went to a hidden column leaves it on the
 * heading of the column it left; one that went off a phone's tab, on the tab's panel.
 */
function focusMovedCard(recordId: string, fromValue: string | null) {
  if (!isDisplayed(columnsRef.value)) {
    focusById(TAB_PANEL_ID)
    return
  }

  const button = findCardMenuButton(recordId)
  if (button) button.focus()
  else {
    const fromView = findViewOf(fromValue)
    if (fromView) focusById(headingId(fromView))
  }
}

async function moveCard(field: IField, recordId: string, value: string | null) {
  const found = findCard(recordId)
  if (!found) return

  const { record, column } = found
  const toName = findViewOf(value)?.name ?? ''
  announcement.value = ''
  // The default tab is the first holding records: emptied by this move, it would jump to another
  chosenKey.value ??= selectedView.value?.key ?? null

  const isSaved = boardStore.moveRecord(toSource(field), props.query, recordId, value)
  await nextTick()
  focusMovedCard(recordId, column.value)

  if (await isSaved) announcement.value = `Moved #${record.number} to ${toName}`
}

const { drag, targetKey } = useCardDrag({
  boardRef: columnsRef,
  findDragSource: (cardId) => {
    const found = findCard(cardId)
    return found && canMove(found.record) ? toBoardColumnKey(found.column.value) : undefined
  },
  canDrop: (cardId, columnKey) => {
    const found = findCard(cardId)
    const view = findViewOf(toBoardColumnValue(columnKey))
    return (
      found !== undefined &&
      view !== undefined &&
      found.column.value !== view.value &&
      canHold(view)
    )
  },
  // Escape reaches the board's listener only from focus inside it
  onDragStart: (cardId) => {
    findCardMenuButton(cardId)?.focus({ preventScroll: true })
    const found = findCard(cardId)
    if (found && groupField.value) {
      announcement.value = `Moving #${found.record.number} — release over a column to set its ${groupField.value.name}.`
    }
  },
  onDrop: (cardId, columnKey) => {
    if (groupField.value) void moveCard(groupField.value, cardId, toBoardColumnValue(columnKey))
  },
  onCancel: () => {
    announcement.value = ''
  },
})

const ghost = computed(() => {
  const found = drag.value && findCard(drag.value.cardId)
  if (!found || !groupField.value) return undefined

  const titleField = cardLayout.value.titleField
  return {
    label: buildRecordLabel(found.record, titleField?.key) ?? 'Untitled',
    number: found.record.number,
  }
})

/** Its menu went with the column, so focus moves to the button that brings it back. */
async function hideColumn(value: string | null) {
  void viewSettingsStore.toggleBoardColumn(value)
  await nextTick()
  focusById(HIDDEN_COLUMNS_ID)
}

async function showAllColumns() {
  void viewSettingsStore.showAllBoardColumns()
  await nextTick()
  focusById(FIELD_SELECT_ID)
}

/** The last hidden column shown from the list takes the list's button with it. */
watch(hiddenCount, async (count, previous) => {
  if (count > 0 || previous === 0) return
  await nextTick()
  if (document.activeElement === document.body) focusById(FIELD_SELECT_ID)
})
</script>

<style lang="scss" scoped>
.records-board-view {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;

  &__empty {
    margin-block: auto;
  }

  // The summary gives way before a button squeezes its label onto two lines; below compact the
  // tabs count the columns, and the select gives way instead
  &__summary {
    min-width: 0;
    font-family: var(--font-mono);
    font-size: var(--font-size-2xs);
    color: var(--color-text-secondary);
    white-space: nowrap;

    @include truncate;

    @include below-compact {
      flex: none;
      align-self: center;
      margin-top: rem(14);
    }
  }

  &__summary-columns {
    @include below-compact {
      display: none;
    }
  }

  &__hidden,
  &__card {
    flex: none;
  }

  &__hidden,
  &__card--first {
    margin-left: auto;
  }

  &__body {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    border-radius: 0 0 var(--radius-lg) var(--radius-lg);
    background: var(--color-canvas);
  }

  &__state {
    padding: rem(16);
  }

  &__columns,
  &__skeleton {
    display: flex;
    flex: 1;
    align-items: flex-start;
    gap: rem(12);
    min-height: 0;
    padding: rem(14);
    overflow: auto;

    @include in-dense {
      gap: rem(8);
      padding: rem(8);
    }
  }

  // `relative`, or the visually hidden text in the cards escapes the scroller and scrolls the page
  &__columns {
    position: relative;

    &--dragging {
      cursor: grabbing;
      user-select: none;
    }
  }

  &__move-failed {
    margin: rem(14) rem(14) 0;
  }

  &__column--drop-target {
    border-color: var(--color-accent);
    box-shadow: inset 0 0 0 1px var(--color-accent);
  }

  &__foot {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    gap: rem(10);
    padding: rem(10) rem(12);
    border-top: 1px solid var(--color-border);
    border-radius: 0 0 var(--radius-lg) var(--radius-lg);

    @include in-dense {
      padding-block: rem(6);
    }
  }

  &__hint,
  &__note {
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
  }

  &__ghost {
    @include stack(6);

    position: fixed;
    z-index: var(--z-popover);
    width: rem(250);
    padding: rem(10) rem(11);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-md);
    pointer-events: none;

    @media (prefers-reduced-motion: no-preference) {
      transform: rotate(1.5deg);
    }
  }

  &__ghost-title {
    font-size: var(--font-size-md);

    @include truncate;
  }

  &__ghost-number {
    font-family: var(--font-mono);
    font-size: var(--font-size-2xs);
    color: var(--color-text-secondary);
  }

  &__skeleton {
    overflow: hidden;
  }

  &__column,
  &__skeleton-column {
    @include stack(8);

    flex: 0 0 rem(272);
    padding: rem(4) rem(10) rem(10);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-lg);
    background: var(--color-surface-raised);

    @include in-dense {
      padding: rem(2) rem(8) rem(8);
    }
  }

  &__skeleton-name {
    width: rem(90);
    margin-block: rem(12);
  }

  &__skeleton-card {
    @include stack(10);

    height: rem(96);
    padding: rem(12) rem(11);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
  }

  &__skeleton-line {
    width: 70%;

    &--short {
      width: 40%;
    }
  }

  &__tabs {
    display: none;
  }

  &__tab-column {
    padding: rem(8) rem(12) rem(12);
  }

  @include below-compact {
    &__columns {
      display: none;
    }

    // The phone's board has no footer; its announcements are still heard
    &__foot {
      @include visually-hidden;
    }

    &__tabs {
      display: flex;
      flex: 1;
    }
  }
}
</style>
