<template>
  <div class="records-table-view">
    <BaseErrorBanner v-if="recordsStore.status === 'failed'" class="records-table-view__failed">
      That view couldn’t be loaded. Check the web address, or
      <NuxtLink :to="pagePath.table(workspaceAddress, tableAddress)" class="g-text-link"
        >start again with all records</NuxtLink
      >.
    </BaseErrorBanner>

    <BaseErrorBanner
      v-if="aggregateError"
      class="records-table-view__failed"
      :message="aggregateError"
    />

    <!-- Nothing until the skeleton's delay passes: "no records" would be a claim about unseen data -->
    <template v-if="isRowsLoading || isSkeletonShown">
      <RecordsTableSkeleton v-if="isSkeletonShown" class="records-table-view__skeleton" />
    </template>

    <BaseEmptyState
      v-else-if="recordsStore.records.length === 0 && recordsStore.status !== 'failed'"
      class="records-table-view__empty"
      role="status"
      :title="emptyTitle"
      :icon="emptyIcon"
    >
      {{ isNarrowed || canCreate ? emptyMessage : 'Records added to this table appear here.' }}
      <template v-if="isNarrowed || canCreate" #action>
        <BaseButton v-if="isNarrowed" @click="emit('clearNarrowing')">Show all records</BaseButton>
        <BaseButton v-else @click="emit('create')">Add record</BaseButton>
      </template>
    </BaseEmptyState>

    <template v-else>
      <RecordsTable
        class="records-table-view__table"
        :table-number="tableNumber"
        :fields="fieldsStore.fields"
        :records="recordsStore.records"
        :sort="sort"
        :can-edit="canEdit"
        :can-delete="canDelete"
        :aggregates="aggregatesStore.aggregates"
        :aggregate-status="aggregatesStore.status"
        :can-set-aggregates="canSetAggregates"
        :layout-columns="layoutColumns"
        @edit="emit('edit', $event)"
        @delete="emit('delete', $event)"
        @sort="emit('sort', $event)"
        @set-aggregate="setAggregate"
        @retry-aggregates="emit('retryAggregates')"
        @resize="(key, width) => emit('resize', key, width)"
      />

      <BasePagination
        class="records-table-view__pagination"
        :page="recordsStore.page"
        :page-count="recordsStore.pageCount"
        :page-size="recordsStore.pageSize"
        :total="recordsStore.total"
        :total-capped="recordsStore.totalCapped"
        :has-next="recordsStore.hasNextPage"
        @update:page="emit('update:page', $event)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDelayedFlag } from '~/composables/useDelayedFlag'
import { useFieldsStore } from '~/stores/fields'
import { useRecordAggregatesStore } from '~/stores/record-aggregates'
import { useRecordsStore } from '~/stores/records'
import type { ILayoutColumn } from '~/utils/column-layout'
import { getApiErrorMessage } from '~/utils/api-error'
import { pagePath } from '~/utils/page-path'
import type { IField, TFieldAggregate } from '#shared/types/field'
import type { IRecordSort } from '#shared/types/filter'
import type { IRecord } from '#shared/types/record'

/** The records page's table view: one page of rows, its footer and its pager. */
const props = defineProps<{
  workspaceAddress: string
  tableAddress: string
  tableNumber: number
  sort: IRecordSort
  layoutColumns: ILayoutColumn[]
  canEdit: (record: IRecord) => boolean
  canDelete: (record: IRecord) => boolean
  canCreate: boolean
  canSetAggregates: boolean
  isNarrowed: boolean
  emptyTitle: string
  emptyMessage: string
  emptyIcon: string
}>()

const emit = defineEmits<{
  edit: [record: IRecord]
  delete: [record: IRecord]
  sort: [key: string]
  resize: [key: string, width: number | null]
  retryAggregates: []
  'update:page': [page: number]
  create: []
  clearNarrowing: []
}>()

const fieldsStore = useFieldsStore()
const recordsStore = useRecordsStore()
const aggregatesStore = useRecordAggregatesStore()

const isRowsLoading = computed(
  () => recordsStore.status === 'loading' && recordsStore.records.length === 0,
)
const isSkeletonShown = useDelayedFlag(isRowsLoading)

const aggregateError = ref<string | null>(null)

async function setAggregate(field: IField, aggregate: TFieldAggregate | null) {
  aggregateError.value = null
  try {
    await fieldsStore.setFieldAggregate(
      props.workspaceAddress,
      props.tableAddress,
      field.id,
      aggregate,
    )
  } catch (error) {
    aggregateError.value = getApiErrorMessage(error)
  }
}
</script>

<style lang="scss" scoped>
.records-table-view {
  display: flex;
  flex-direction: column;
  // `min-height: 0`, or the item's automatic minimum is the whole table and it never scrolls
  flex: 1;
  min-height: 0;

  &__failed {
    flex: none;
    margin-bottom: rem(16);
  }

  &__table {
    flex: 0 1 auto;
    min-height: 0;
  }

  &__skeleton {
    flex: none;
  }

  &__empty {
    margin-block: auto;
  }

  &__pagination {
    flex: none;
    margin-top: rem(12);

    @include in-dense {
      margin-top: rem(6);
    }
  }
}
</style>
