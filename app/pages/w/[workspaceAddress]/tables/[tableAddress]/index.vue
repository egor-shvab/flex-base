<template>
  <section class="records-page">
    <div class="records-page__top">
      <BasePageHead :title="table?.name ?? ''" :crumbs="breadcrumbs">
        <template #crumbs-actions>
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
            @click="openCreateRecord"
          >
            Add record
          </BaseButton>
        </template>
      </BasePageHead>

      <div v-if="hasFields" class="records-page__toolbar">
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
        <RecordsColumnsPanel
          :columns="layoutColumns"
          :is-default="isLayoutDefault"
          :status="columnLayoutStore.status"
          @update:columns="applyLayoutColumns"
          @reset="resetLayout"
          @retry="retryLayout"
        />
      </div>
    </div>

    <RecordsHiddenSort
      v-if="hasFields && hiddenSortField"
      :field="hiddenSortField"
      :direction="queryState.sort.direction"
      @show="showColumn(hiddenSortField.key)"
    />

    <RecordsFilterSummary
      v-if="hasFields && isNarrowed"
      :fields="fieldsStore.fields"
      :filters="filters"
      :search="queryState.search"
      :total="recordsStore.total"
      :total-capped="recordsStore.totalCapped"
      :pending="recordsStore.status === 'loading'"
      @update:filters="applyFilters"
      @update:search="applySearch"
      @clear="clearNarrowing"
    />

    <BaseErrorBanner v-if="recordsStore.status === 'failed'" class="records-page__failed">
      That view couldn’t be loaded. Check the web address, or
      <NuxtLink :to="pagePath.table(workspaceAddress, tableAddress)" class="g-text-link"
        >start again with all records</NuxtLink
      >.
    </BaseErrorBanner>

    <BaseErrorBanner v-if="aggregateError" class="records-page__failed" :message="aggregateError" />

    <BaseErrorBanner
      v-if="columnLayoutStore.saveError"
      class="records-page__failed"
      :message="`Your column change wasn’t saved: ${columnLayoutStore.saveError}`"
    />

    <div class="records-page__body">
      <!-- Nothing until the skeleton's delay passes: "no records" would be a claim about unseen data -->
      <template v-if="isRowsLoading || isSkeletonShown">
        <RecordsTableSkeleton v-if="isSkeletonShown" class="records-page__skeleton" />
      </template>

      <BaseEmptyState
        v-else-if="!hasFields"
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

      <template v-else>
        <BaseEmptyState
          v-if="recordsStore.records.length === 0 && recordsStore.status !== 'failed'"
          class="records-page__empty"
          role="status"
          :title="emptyTitle"
          :icon="emptyIcon"
        >
          {{
            isNarrowed || canCreateRecords
              ? emptyMessage
              : 'Records added to this table appear here.'
          }}
          <template v-if="isNarrowed || canCreateRecords" #action>
            <BaseButton v-if="isNarrowed" @click="clearNarrowing">Show all records</BaseButton>
            <BaseButton v-else @click="openCreateRecord">Add record</BaseButton>
          </template>
        </BaseEmptyState>

        <template v-else>
          <RecordsTable
            class="records-page__table"
            :table-number="tableNumber"
            :fields="fieldsStore.fields"
            :records="recordsStore.records"
            :sort="queryState.sort"
            :can-edit="canEditRow"
            :can-delete="canDeleteRow"
            :aggregates="aggregatesStore.aggregates"
            :aggregate-status="aggregatesStore.status"
            :can-set-aggregates="canManageTables"
            :layout-columns="layoutColumns"
            @edit="openEditRecord"
            @delete="deleteTarget = $event"
            @sort="applySort"
            @set-aggregate="setAggregate"
            @retry-aggregates="loadAggregates"
            @resize="resizeColumn"
          />

          <BasePagination
            class="records-page__pagination"
            :page="recordsStore.page"
            :page-count="recordsStore.pageCount"
            :page-size="recordsStore.pageSize"
            :total="recordsStore.total"
            :total-capped="recordsStore.totalCapped"
            :has-next="recordsStore.hasNextPage"
            @update:page="goToPage"
          />
        </template>
      </template>
    </div>

    <LazyRecordsFilterPanel
      v-if="isFilterPanelOpen"
      :fields="fieldsStore.fields"
      :filters="filters"
      :sort="queryState.sort"
      :total="recordsStore.total"
      :total-capped="recordsStore.totalCapped"
      :pending="recordsStore.status === 'loading'"
      @update:filters="applyFilters"
      @update:sort="setSort"
      @close="isFilterPanelOpen = false"
    />

    <LazyRecordFormModal
      v-if="isRecordModalOpen"
      :mode="editingRecord ? 'edit' : 'create'"
      :fields="fieldsStore.fields"
      :read-only-field-ids="fieldsStore.readOnlyFieldIds"
      :record="editingRecord"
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
import { computed, ref, watch } from 'vue'
import { navigateTo, useAsyncData, useRoute, useSeoMeta } from '#imports'
import { useAccessResync } from '~/composables/useAccessResync'
import { useActiveWorkspace } from '~/composables/useActiveWorkspace'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'
import { useDeleteConfirm } from '~/composables/useDeleteConfirm'
import { useDelayedFlag } from '~/composables/useDelayedFlag'
import { useEntityFormModal } from '~/composables/useEntityFormModal'
import { useRecordAggregates } from '~/composables/useRecordAggregates'
import { useRecordDetail } from '~/composables/useRecordDetail'
import { useRecordListQuery } from '~/composables/useRecordListQuery'
import { useTableLoader } from '~/composables/useTableLoader'
import { useColumnLayout } from '~/composables/useColumnLayout'
import { useAuthStore } from '~/stores/auth'
import { useFieldsStore } from '~/stores/fields'
import { useColumnLayoutStore } from '~/stores/column-layout'
import { useRecordAggregatesStore } from '~/stores/record-aggregates'
import { useRecordsStore } from '~/stores/records'
import { useRelationsStore } from '~/stores/relations'
import { parseTableAddress } from '#shared/utils/address'
import { pagePath } from '~/utils/page-path'
import type { IBreadcrumb } from '~/types/breadcrumb'
import type { IField, TFieldAggregate } from '#shared/types/field'
import type { IRecord, TRecordData } from '#shared/types/record'
import { getApiErrorMessage } from '~/utils/api-error'
import { hasRecordAction } from '#shared/utils/permissions'
import { canDeleteRecord, canUpdateRecord } from '#shared/utils/table-access'

const route = useRoute()
const loadTable = useTableLoader()
const authStore = useAuthStore()
const fieldsStore = useFieldsStore()
const recordsStore = useRecordsStore()
const relationsStore = useRelationsStore()
const workspaceAddress = route.params.workspaceAddress as string
const tableAddress = route.params.tableAddress as string
const { hasPermission } = useActiveWorkspace()

const canManageTables = computed(() => hasPermission('TABLES_MANAGE'))

const {
  queryState,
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
} = useRecordListQuery({ fields: () => fieldsStore.fields })

const { throwPageError } = useAccessResync()

const aggregatesStore = useRecordAggregatesStore()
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
const { loadAggregates } = useRecordAggregates({
  workspaceAddress,
  tableAddress,
  fields: () => fieldsStore.fields,
  queryState: () => queryState.value,
})

// Only where to ask: a picker loads its options when a form or the filter panel first shows it
relationsStore.setOptionSource(workspaceAddress, tableAddress)

const { data, error } = await useAsyncData(
  `table-records-${workspaceAddress}-${tableAddress}`,
  async () => {
    const [loaded] = await Promise.all([
      loadTable(workspaceAddress, tableAddress),
      columnLayoutStore.fetchLayout(workspaceAddress, tableAddress),
    ])
    await recordsStore.fetchRecords(workspaceAddress, tableAddress, queryState.value)
    await loadAggregates()
    return loaded
  },
)

// Swallowed deliberately: the store sets `status`, which the template shows; out of a watcher a
// rejection would be unhandled
watch(queryKey, async () => {
  try {
    await recordsStore.fetchRecords(workspaceAddress, tableAddress, queryState.value)
  } catch {
    // surfaced through `recordsStore.status === 'failed'`
  }
})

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

const isRowsLoading = computed(
  () => recordsStore.status === 'loading' && recordsStore.records.length === 0,
)
const isSkeletonShown = useDelayedFlag(isRowsLoading)

const isFilterPanelOpen = ref(false)

const {
  isOpen: isRecordModalOpen,
  editing: editingRecord,
  openCreate: openCreateRecord,
  openEdit: openEditRecord,
  close: closeRecordModal,
} = useEntityFormModal<IRecord>()

async function submitRecord(data: TRecordData) {
  await saveRecord(data)
  void loadAggregates()
}

async function saveRecord(data: TRecordData) {
  if (editingRecord.value) {
    await recordsStore.updateRecord(
      workspaceAddress,
      tableAddress,
      editingRecord.value,
      data,
      queryState.value,
    )
    return
  }

  const nextPage = await recordsStore.createRecord(
    workspaceAddress,
    tableAddress,
    data,
    queryState.value,
  )
  if (nextPage !== queryState.value.page) {
    await goToPage(nextPage, true)
  }
}

const aggregateError = ref<string | null>(null)

async function setAggregate(field: IField, aggregate: TFieldAggregate | null) {
  aggregateError.value = null
  try {
    await fieldsStore.setFieldAggregate(workspaceAddress, tableAddress, field.id, aggregate)
  } catch (error) {
    aggregateError.value = getApiErrorMessage(error)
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
  await recordsStore.deleteRecord(workspaceAddress, tableAddress, record.id, queryState.value)
  void loadAggregates()
})
</script>

<style lang="scss" scoped>
.records-page {
  display: flex;
  flex-direction: column;
  height: 100%;

  &__top {
    @include stack(14);

    flex: none;
    margin-bottom: rem(20);

    // Every pixel here is taken from the rows, which are what the page is for
    @include below-compact {
      gap: rem(10);
      margin-bottom: rem(12);
    }
  }

  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: rem(10);
  }

  &__search {
    flex: 1 1 rem(160);
    min-width: 0;
    max-width: rem(300);
  }

  &__failed {
    margin-bottom: rem(16);
  }

  &__body {
    display: flex;
    flex-direction: column;
    // `min-height: 0`, or the item's automatic minimum is the whole table and it never scrolls
    flex: 1;
    min-height: 0;
  }

  &__table {
    flex: 0 1 auto;
    min-height: 0;
  }

  &__skeleton {
    flex: none;
  }

  &__body &__empty {
    margin-block: auto;
  }

  &__pagination {
    flex: none;
    margin-top: rem(12);
  }
}
</style>
