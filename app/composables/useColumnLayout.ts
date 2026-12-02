import { computed } from 'vue'
import { useColumnLayoutStore } from '~/stores/column-layout'
import {
  buildLayoutColumns,
  isColumnLayoutDefault,
  setColumnHidden,
  setColumnWidth,
  toColumnLayout,
  type ILayoutColumn,
} from '~/utils/column-layout'
import type { IField } from '#shared/types/field'
import type { IRecordSort } from '#shared/types/filter'
import { buildQueryColumns } from '#shared/utils/filter'

interface IColumnLayoutOptions {
  fields: () => IField[]
  sort: () => IRecordSort
}

/** The records page's columns as the caller laid them out. Scoped to that page. */
export function useColumnLayout({ fields, sort }: IColumnLayoutOptions) {
  const store = useColumnLayoutStore()

  const queryColumns = computed(() => buildQueryColumns(fields()))
  const layoutColumns = computed(() => buildLayoutColumns(queryColumns.value, store.layout))

  const isLayoutDefault = computed(() =>
    isColumnLayoutDefault(layoutColumns.value, queryColumns.value),
  )

  /** The view is ordered by a column the caller cannot see: the rows' order needs saying. */
  const hiddenSortField = computed(
    () =>
      layoutColumns.value.find((column) => column.hidden && column.field.key === sort().key)
        ?.field ?? null,
  )

  function applyLayoutColumns(next: ILayoutColumn[]) {
    store.setLayout(toColumnLayout(next, store.layout))
  }

  function resizeColumn(key: string, width: number | null) {
    applyLayoutColumns(setColumnWidth(layoutColumns.value, key, width))
  }

  function showColumn(key: string) {
    applyLayoutColumns(setColumnHidden(layoutColumns.value, key, false))
  }

  function retryLayout() {
    const target = store.target
    if (target) void store.fetchLayout(target.workspaceAddress, target.tableAddress)
  }

  return {
    layoutColumns,
    isLayoutDefault,
    hiddenSortField,
    applyLayoutColumns,
    resizeColumn,
    showColumn,
    resetLayout: store.resetLayout,
    retryLayout,
  }
}
