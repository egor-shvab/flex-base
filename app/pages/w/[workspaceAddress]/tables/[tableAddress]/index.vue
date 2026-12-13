<template>
  <section class="records-page" :class="{ 'records-page--dense g-dense': isDenseView }">
    <div class="records-page__top">
      <BasePageHead :title="table?.name ?? ''" :crumbs="breadcrumbs" :dense="isDenseView">
        <template v-if="isDenseView && shellNav" #leading>
          <BaseButton
            class="records-page__nav-toggle"
            variant="secondary"
            prepend-icon="material-symbols:menu-rounded"
            label="Show tables"
            :aria-expanded="shellNav.isNavOpen.value"
            aria-controls="app-sidebar"
            @click="shellNav.toggleNav"
          />
        </template>
        <template #crumbs-actions>
          <BaseButton
            variant="ghost"
            prepend-icon="material-symbols:density-small-rounded"
            label="Compact view"
            :selected="isDenseView"
            :aria-pressed="isDenseView"
            @click="toggleDenseView"
          />
          <BaseButton
            variant="ghost"
            prepend-icon="material-symbols:settings-outline-rounded"
            :to="pagePath.tableSettings(workspaceAddress, tableAddress)"
            icon-only-below-compact
          >
            Settings
          </BaseButton>
        </template>
        <template v-if="canCreateRecords" #actions>
          <BaseButton
            prepend-icon="material-symbols:add-rounded"
            :disabled="!hasFields"
            icon-only-below-compact
            @click="openCreateRecord()"
          >
            Add record
          </BaseButton>
        </template>
        <template v-if="hasFields" #toolbar>
          <div class="records-page__toolbar">
            <RecordsViewSwitcher class="records-page__views" :icon-only="isDenseView" />
            <BaseInput
              id="records-search"
              class="records-page__search"
              :model-value="queryState.search"
              type="text"
              icon="material-symbols:search-rounded"
              aria-label="Search this table"
              placeholder="Search records"
              trim
              :debounce="QUERY_DEBOUNCE_MS"
              @update:model-value="applySearch"
            />
            <BaseButton
              variant="ghost"
              prepend-icon="material-symbols:filter-list-rounded"
              :selected="activeFilterCount > 0"
              @click="isFilterPanelOpen = true"
            >
              Filters
              <BaseCount v-if="activeFilterCount > 0">{{ activeFilterCount }}</BaseCount>
            </BaseButton>
            <BaseButton
              variant="ghost"
              prepend-icon="material-symbols:view-column-outline-rounded"
              :selected="!isLayoutDefault"
              icon-only-below-compact
              @click="isColumnsPanelOpen = true"
            >
              Columns
              <BaseCount v-if="hiddenColumnCount > 0" class="records-page__hidden-count">
                {{ hiddenColumnCount }} hidden
              </BaseCount>
            </BaseButton>
          </div>
        </template>
      </BasePageHead>
    </div>

    <RecordsHiddenSort
      v-if="hasFields && hiddenSortField"
      :field="hiddenSortField"
      :direction="queryState.sort.direction"
      @show="showColumn(hiddenSortField.key)"
    />

    <RecordsFilterSummary
      v-if="hasFields && isNarrowed"
      class="records-page__summary"
      :fields="fieldsStore.fields"
      :filters="filters"
      :search="queryState.search"
      :total="listTotal"
      :total-capped="recordsStore.totalCapped"
      :pending="isListPending"
      @update:filters="applyFilters"
      @update:search="applySearch"
      @clear="clearNarrowing"
    />

    <BaseErrorBanner v-if="viewSettingsStore.status === 'failed'" class="records-page__failed">
      Your saved view couldn’t be loaded, so the table is shown.
      <BaseButton variant="link" @click="retryViewSettings">Try again</BaseButton>
    </BaseErrorBanner>

    <BaseErrorBanner
      v-if="viewSettingsStore.saveError"
      class="records-page__failed"
      :message="`Your view change wasn’t saved: ${viewSettingsStore.saveError}`"
    />

    <BaseErrorBanner
      v-if="columnLayoutStore.saveError"
      class="records-page__failed"
      :message="`Your column change wasn’t saved: ${columnLayoutStore.saveError}`"
    />

    <div class="records-page__body">
      <BaseEmptyState
        v-if="!hasFields"
        class="records-page__empty"
        icon="material-symbols:view-column-outline-rounded"
      >
        <template v-if="canManageTables">
          This table has no fields yet —
          <NuxtLink :to="pagePath.tableSettings(workspaceAddress, tableAddress)" class="g-text-link"
            >define its fields</NuxtLink
          >
          before adding records.
        </template>
        <template v-else>This table has no fields yet.</template>
      </BaseEmptyState>

      <RecordsCalendarView
        v-else-if="activeView === 'CALENDAR'"
        :workspace-address="workspaceAddress"
        :table-address="tableAddress"
        :table-number="tableNumber"
        :query="queryState"
        :anchor-date="calendarAnchorDate"
        :today-date="todayDate"
        :layout-columns="layoutColumns"
        :can-create="canCreateRecords"
        @navigate="setCalendarDate"
        @create="openCreateRecord"
      />

      <RecordsBoardView
        v-else-if="activeView === 'BOARD'"
        :workspace-address="workspaceAddress"
        :table-address="tableAddress"
        :table-number="tableNumber"
        :query="queryState"
        :layout-columns="layoutColumns"
        :can-create="canCreateRecords"
        :can-edit="canEditRow"
        :can-delete="canDeleteRow"
        :is-narrowed="isNarrowed"
        :empty-title="emptyTitle"
        :empty-message="emptyMessage"
        :empty-icon="emptyIcon"
        :settings-to="
          canManageTables ? pagePath.tableSettings(workspaceAddress, tableAddress) : null
        "
        @create="openCreateRecord"
        @edit="openEditRecord"
        @delete="deleteTarget = $event"
        @clear-narrowing="clearNarrowing"
      />

      <RecordsTableView
        v-else
        :workspace-address="workspaceAddress"
        :table-address="tableAddress"
        :table-number="tableNumber"
        :sort="queryState.sort"
        :layout-columns="layoutColumns"
        :can-edit="canEditRow"
        :can-delete="canDeleteRow"
        :can-create="canCreateRecords"
        :can-set-aggregates="canManageTables"
        :is-narrowed="isNarrowed"
        :empty-title="emptyTitle"
        :empty-message="emptyMessage"
        :empty-icon="emptyIcon"
        @edit="openEditRecord"
        @delete="deleteTarget = $event"
        @sort="applySort"
        @resize="resizeColumn"
        @retry-aggregates="loadAggregates"
        @update:page="goToPage"
        @create="openCreateRecord"
        @clear-narrowing="clearNarrowing"
      />
    </div>

    <LazyRecordsFilterPanel
      v-if="isFilterPanelOpen"
      :fields="fieldsStore.fields"
      :filters="filters"
      :sort="queryState.sort"
      :total="listTotal"
      :total-capped="recordsStore.totalCapped"
      :pending="isListPending"
      @update:filters="applyFilters"
      @update:sort="setSort"
      @close="isFilterPanelOpen = false"
    />

    <LazyRecordsColumnsPanel
      v-if="isColumnsPanelOpen"
      :columns="layoutColumns"
      :is-default="isLayoutDefault"
      :status="columnLayoutStore.status"
      @update:columns="applyLayoutColumns"
      @reset="resetLayout"
      @retry="retryLayout"
      @close="isColumnsPanelOpen = false"
    />

    <LazyRecordFormModal
      v-if="isRecordModalOpen"
      :mode="editingRecord ? 'edit' : 'create'"
      :fields="fieldsStore.fields"
      :read-only-field-ids="fieldsStore.readOnlyFieldIds"
      :record="editingRecord"
      :initial-data="createInitialData"
      :submit-handler="submitRecord"
      @saved="closeRecordModal"
      @close="closeRecordModal"
    />

    <LazyRecordDetailModal
      v-if="detailChain.length > 0"
      :detail="detail"
      :pending="isDetailLoading"
      :error-message="detailError"
      :can-retry="detailCanRetry"
      :current-table-number="tableNumber"
      :back-to="detailBackTo"
      :can-edit="detail !== null && canEditRow(detail.record)"
      @retry="refreshDetail"
      @close="closeDetail"
      @edit="editFromDetail"
    />

    <LazyConfirmModal
      v-if="deleteTarget"
      title="Delete record"
      danger
      v-bind="deleteDialog"
      @confirm="confirmDeleteRecord"
      @close="cancelDelete"
    >
      Delete record #{{ deleteTarget.number }}? This cannot be undone.
    </LazyConfirmModal>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { definePageMeta, navigateTo, useAsyncData, useRoute, useSeoMeta } from '#imports'
import { useAccessResync } from '~/composables/useAccessResync'
import { useActiveWorkspace } from '~/composables/useActiveWorkspace'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'
import { useDeleteConfirm } from '~/composables/useDeleteConfirm'
import { useDenseView } from '~/composables/useDenseView'
import { useEntityFormModal } from '~/composables/useEntityFormModal'
import { useRecordAggregates } from '~/composables/useRecordAggregates'
import { useRecordDetail } from '~/composables/useRecordDetail'
import { useRecordListQuery } from '~/composables/useRecordListQuery'
import { useShellNav } from '~/composables/useShellNav'
import { useTableLoader } from '~/composables/useTableLoader'
import { useColumnLayout } from '~/composables/useColumnLayout'
import { useAuthStore } from '~/stores/auth'
import { useFieldsStore } from '~/stores/fields'
import { useColumnLayoutStore } from '~/stores/column-layout'
import { useRecordBoardStore } from '~/stores/record-board'
import { useRecordCalendarStore } from '~/stores/record-calendar'
import { useRecordsStore } from '~/stores/records'
import { useRelationsStore } from '~/stores/relations'
import { useViewSettingsStore } from '~/stores/view-settings'
import { buildMonthGrid, toLocalDay } from '~/utils/calendar'
import { parseTableAddress } from '#shared/utils/address'
import { pagePath } from '~/utils/page-path'
import type { IBreadcrumb } from '~/types/breadcrumb'
import type { IRecord, TRecordData } from '#shared/types/record'
import { hasRecordAction } from '#shared/utils/permissions'
import { canDeleteRecord, canUpdateRecord } from '#shared/utils/table-access'

definePageMeta({ denseShell: true })

const route = useRoute()
const loadTable = useTableLoader()
const authStore = useAuthStore()
const fieldsStore = useFieldsStore()
const recordsStore = useRecordsStore()
const boardStore = useRecordBoardStore()
const calendarStore = useRecordCalendarStore()
const relationsStore = useRelationsStore()
const viewSettingsStore = useViewSettingsStore()
const workspaceAddress = route.params.workspaceAddress as string
const tableAddress = route.params.tableAddress as string
const { hasPermission } = useActiveWorkspace()
const { isDenseView, toggleDenseView } = useDenseView()
const shellNav = useShellNav()

const canManageTables = computed(() => hasPermission('TABLES_MANAGE'))

const {
  queryState,
  calendarDate,
  filters,
  activeFilterCount,
  isNarrowed,
  emptyTitle,
  emptyMessage,
  emptyIcon,
  queryKey,
  goToPage,
  applySort,
  setSort,
  applyFilters,
  applySearch,
  clearNarrowing,
  setCalendarDate,
} = useRecordListQuery({ fields: () => fieldsStore.fields })

const { throwPageError } = useAccessResync()

const columnLayoutStore = useColumnLayoutStore()
const {
  layoutColumns,
  isLayoutDefault,
  hiddenSortField,
  applyLayoutColumns,
  resizeColumn,
  showColumn,
  resetLayout,
  retryLayout,
} = useColumnLayout({ fields: () => fieldsStore.fields, sort: () => queryState.value.sort })

/** The view the caller last chose; the table until their settings load, or if they never do. */
const activeView = computed(() => viewSettingsStore.settings.view)

const { loadAggregates } = useRecordAggregates({
  workspaceAddress,
  tableAddress,
  fields: () => fieldsStore.fields,
  queryState: () => queryState.value,
  isEnabled: () => activeView.value === 'TABLE',
})

/** None draws the prompt to choose one. */
const boardGroupFieldKey = computed(() => viewSettingsStore.boardGroupField?.key)

async function loadBoard() {
  const groupFieldKey = boardGroupFieldKey.value
  if (groupFieldKey === undefined) return
  await boardStore.fetchBoard({ workspaceAddress, tableAddress, groupFieldKey }, queryState.value)
}

/** None draws the prompt to choose one. */
const calendarFieldKey = computed(() => viewSettingsStore.calendarDateField?.key)

/**
 * What day it is, where the member is. Set only once mounted: the server cannot know, and a value
 * it guessed would mismatch hydration across a day's or a month's boundary.
 */
const todayDate = ref<string | null>(null)
onMounted(() => {
  todayDate.value = toLocalDay(new Date())
})

/** A day of the month the calendar shows; without `calendarDate`, unknown until mounted. */
const calendarAnchorDate = computed(() => calendarDate.value ?? todayDate.value)

/** The days the calendar reads: a step to another day of the same month asks nothing again. */
const calendarWindow = computed(() =>
  calendarAnchorDate.value === null ? null : buildMonthGrid(calendarAnchorDate.value).window,
)

async function loadCalendar() {
  const dateFieldKey = calendarFieldKey.value
  const window = calendarWindow.value
  if (dateFieldKey === undefined || window === null) return
  await calendarStore.fetchCalendar(
    { workspaceAddress, tableAddress, dateFieldKey },
    queryState.value,
    window,
  )
}

// Only where to ask: a picker loads its options when a form or the filter panel first shows it
relationsStore.setOptionSource(workspaceAddress, tableAddress)

const { data, error } = await useAsyncData(
  `table-records-${workspaceAddress}-${tableAddress}`,
  async () => {
    const [loaded] = await Promise.all([
      loadTable(workspaceAddress, tableAddress),
      columnLayoutStore.fetchLayout(workspaceAddress, tableAddress),
      viewSettingsStore.fetchSettings(workspaceAddress, tableAddress),
    ])
    await loadActiveView()
    return loaded
  },
)

/** Everything the view on screen shows; the table's list throws, so the first load can 404. */
async function loadActiveView() {
  if (activeView.value === 'TABLE') {
    await recordsStore.fetchRecords(workspaceAddress, tableAddress, queryState.value)
    await loadAggregates()
  } else if (activeView.value === 'BOARD') {
    await loadBoard()
  } else {
    await loadCalendar()
  }
}

// Swallowed deliberately: each store sets a `status` its view shows; out of a watcher a rejection
// would be unhandled
async function reloadQuietly(load: () => Promise<void>) {
  try {
    await load()
  } catch {
    // surfaced through the store's `status === 'failed'`
  }
}

watch(activeView, () => reloadQuietly(loadActiveView))

watch(queryKey, () =>
  reloadQuietly(async () => {
    if (activeView.value === 'TABLE') {
      await recordsStore.fetchRecords(workspaceAddress, tableAddress, queryState.value)
    } else if (activeView.value === 'BOARD') {
      await loadBoard()
    } else {
      await loadCalendar()
    }
  }),
)

watch(boardGroupFieldKey, () => {
  if (activeView.value === 'BOARD') void loadBoard()
})

watch([calendarFieldKey, () => calendarWindow.value?.from], () => {
  if (activeView.value === 'CALENDAR') void loadCalendar()
})

/** The list's query while the table is on screen; `null` tells a write there is no list to refresh. */
const listQuery = computed(() => (activeView.value === 'TABLE' ? queryState.value : null))

/** The filter summary's count is the list's; another view counts its records itself. */
const listTotal = computed(() => (activeView.value === 'TABLE' ? recordsStore.total : null))
const isListPending = computed(
  () => activeView.value === 'TABLE' && recordsStore.status === 'loading',
)

async function retryViewSettings() {
  await viewSettingsStore.fetchSettings(workspaceAddress, tableAddress)
}

if (error.value) {
  throwPageError(error.value)
}

const table = computed(() => data.value?.table)

/** False until the table is loaded: a control appears once it is allowed, never before. */
const canCreateRecords = computed(
  () => data.value !== undefined && hasRecordAction(data.value.access, 'create'),
)

function buildRowCheck(check: typeof canUpdateRecord) {
  return (record: IRecord): boolean => {
    const userId = authStore.user?.id
    return (
      data.value !== undefined && userId !== undefined && check(data.value.access, record, userId)
    )
  }
}

const canEditRow = buildRowCheck(canUpdateRecord)
const canDeleteRow = buildRowCheck(canDeleteRecord)

const tableNumber = computed(() => table.value?.number ?? parseTableAddress(tableAddress))
useSeoMeta({ title: () => table.value?.name ?? 'Records' })

const breadcrumbs = computed<IBreadcrumb[]>(() => [
  { label: 'Home', to: pagePath.workspace(workspaceAddress) },
  { label: table.value?.name ?? 'Table' },
])

const hasFields = computed(() => fieldsStore.fields.length > 0)

const isFilterPanelOpen = ref(false)
const isColumnsPanelOpen = ref(false)

const hiddenColumnCount = computed(
  () => layoutColumns.value.filter((column) => column.hidden).length,
)

const {
  isOpen: isRecordModalOpen,
  editing: editingRecord,
  openCreate,
  openEdit: openEditRecord,
  close: closeRecordModal,
} = useEntityFormModal<IRecord>()

/** What a new record starts with: a board column's value, or a calendar day's date. */
const createInitialData = ref<TRecordData>()

function openCreateRecord(initialData?: TRecordData) {
  createInitialData.value = initialData
  openCreate()
}

/**
 * After a create, an edit or a delete. The table's list is refreshed by the write itself, which
 * knows the page to land on, so what is left here is the rest of whichever view is on screen.
 */
function refreshActiveView() {
  if (activeView.value === 'TABLE') void loadAggregates()
  else if (activeView.value === 'BOARD') void loadBoard()
  else void loadCalendar()
}

async function submitRecord(data: TRecordData) {
  await saveRecord(data)
  refreshActiveView()
}

async function saveRecord(data: TRecordData) {
  if (editingRecord.value) {
    await recordsStore.updateRecord(
      workspaceAddress,
      tableAddress,
      editingRecord.value,
      data,
      listQuery.value,
    )
    return
  }

  const nextPage = await recordsStore.createRecord(
    workspaceAddress,
    tableAddress,
    data,
    listQuery.value,
  )
  if (nextPage !== null && nextPage !== queryState.value.page) {
    await goToPage(nextPage, true)
  }
}

const {
  chain: detailChain,
  detail,
  isLoading: isDetailLoading,
  errorMessage: detailError,
  canRetry: detailCanRetry,
  backTo: detailBackTo,
  refresh: refreshDetail,
  closeTo: detailCloseTo,
} = useRecordDetail()

function closeDetail() {
  return navigateTo(detailCloseTo.value)
}

/** Closed first, so the form returns focus to the row's opener rather than a vanished button. */
async function editFromDetail(record: IRecord) {
  await closeDetail()
  openEditRecord(record)
}

const {
  target: deleteTarget,
  dialogProps: deleteDialog,
  confirm: confirmDeleteRecord,
  cancel: cancelDelete,
} = useDeleteConfirm(async (record: IRecord) => {
  await recordsStore.deleteRecord(workspaceAddress, tableAddress, record.id, listQuery.value)
  refreshActiveView()
})
</script>

<style lang="scss" scoped>
.records-page {
  display: flex;
  flex-direction: column;
  height: 100%;

  &__top {
    flex: none;
    margin-bottom: rem(20);

    // Every pixel here is taken from the rows, which are what the page is for
    @include below-compact {
      margin-bottom: rem(12);
    }
  }

  &--dense &__top {
    margin-bottom: rem(6);
  }

  // Only where the shell's header, which holds its own, is gone. Two classes, to outrank
  // `BaseButton`'s own `display` whatever order the stylesheets load in
  &--dense &__nav-toggle {
    display: none;

    @include below-shell {
      display: inline-flex;
    }
  }

  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: rem(10);
  }

  &__views {
    @include below-compact {
      flex: 1 1 100%;
    }
  }

  &__hidden-count {
    @include below-compact {
      display: none;
    }
  }

  &__search {
    flex: 1 1 rem(160);
    min-width: 0;
    max-width: rem(300);
  }

  &--dense &__toolbar {
    gap: rem(6);
  }

  &--dense &__views {
    @include below-compact {
      flex: none;
    }
  }

  // Below compact the search takes a row of its own, under the views and their controls
  &--dense &__search {
    max-width: rem(240);

    @include below-compact {
      flex-basis: 100%;
      order: 1;
      max-width: none;
    }
  }

  &--dense &__summary {
    margin-bottom: rem(6);
  }

  &__failed {
    margin-bottom: rem(16);
  }

  &--dense &__failed {
    margin-bottom: rem(6);
  }

  &__body {
    display: flex;
    flex-direction: column;
    // `min-height: 0`, or the item's automatic minimum is the whole table and it never scrolls
    flex: 1;
    min-height: 0;
  }

  &__body &__empty {
    margin-block: auto;
  }
}
</style>
