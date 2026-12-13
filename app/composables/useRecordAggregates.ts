import { computed, watch } from 'vue'
import { useRecordAggregatesStore } from '~/stores/record-aggregates'
import { DEFAULT_SORT_DIRECTION, DEFAULT_SORT_KEY } from '#shared/constants/filter'
import type { IField } from '#shared/types/field'
import type { IRecordQueryState } from '#shared/types/record'
import { toRecordQueryKey } from '#shared/utils/record-query'

interface IRecordAggregatesInput {
  workspaceAddress: string
  tableAddress: string
  fields: () => IField[]
  queryState: () => IRecordQueryState
  /** False while another view is on screen: the footer is the table's, so nothing refetches. */
  isEnabled: () => boolean
}

/**
 * What the held aggregates answer: the view's filters and search and each field's aggregate. A
 * page or a sort changes no aggregate; `''` while no field shows one.
 */
export function toAggregatesKey(fields: IField[], queryState: IRecordQueryState): string {
  const aggregated = fields.flatMap((field) =>
    field.aggregate === null ? [] : [`${field.key}:${field.aggregate}`],
  )
  if (aggregated.length === 0) return ''

  const view = toRecordQueryKey({
    ...queryState,
    page: 1,
    sort: { key: DEFAULT_SORT_KEY, direction: DEFAULT_SORT_DIRECTION },
  })
  return `${view}|${aggregated.join(',')}`
}

/**
 * The table page's footer. The page awaits `loadAggregates` whenever the table comes on screen and
 * calls it again after a write; while it is shown, a change of filters or of a field's aggregate
 * refetches by itself. Nothing is asked
 * of the server while no field shows an aggregate: the query reads every matching row.
 */
export function useRecordAggregates(input: IRecordAggregatesInput) {
  const store = useRecordAggregatesStore()

  const aggregatesKey = computed(() => toAggregatesKey(input.fields(), input.queryState()))

  async function loadAggregates() {
    if (aggregatesKey.value === '') {
      store.clearState()
      return
    }
    await store.fetchAggregates(input.workspaceAddress, input.tableAddress, input.queryState())
  }

  watch(aggregatesKey, async () => {
    if (input.isEnabled()) await loadAggregates()
  })

  return { loadAggregates }
}
