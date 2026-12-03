import { computed } from 'vue'
import { navigateTo, useRoute } from '#imports'
import { SEARCH_MIN_LENGTH } from '#shared/constants/filter'
import type { IField } from '#shared/types/field'
import type { IRecordSort, TRecordFilterValues } from '#shared/types/filter'
import type { IRecordQueryState } from '#shared/types/record'
import {
  parseRecordQueryState,
  toRecordQueryKey,
  toRecordQueryParams,
} from '#shared/utils/record-query'
import { CALENDAR_DATE_PARAM, parseCalendarDate } from '~/utils/calendar'

interface IRecordListQueryInput {
  fields: () => IField[]
}

/**
 * The records list query, read from and written to the URL — the source of truth. One owner per
 * page; the page keeps the fetching.
 */
export function useRecordListQuery({ fields }: IRecordListQueryInput) {
  const route = useRoute()

  const queryState = computed<IRecordQueryState>(() => parseRecordQueryState(fields(), route.query))

  /** The day the calendar is opened at; `null` for today. Not part of the list's query or its key. */
  const calendarDate = computed(() => parseCalendarDate(route.query[CALENDAR_DATE_PARAM]))

  const filters = computed(() => queryState.value.filters)

  const activeFilterCount = computed(() => Object.keys(filters.value).length)

  const isNarrowed = computed(() => activeFilterCount.value > 0 || queryState.value.search !== '')

  const emptyTitle = computed(() => {
    if (!isNarrowed.value) return 'No records yet'
    if (queryState.value.search && activeFilterCount.value === 0) {
      return `Nothing matches “${queryState.value.search}”`
    }
    return activeFilterCount.value === 1 && !queryState.value.search
      ? 'No records match this filter'
      : 'No records match what you are looking for'
  })

  const emptyMessage = computed(() => {
    if (!isNarrowed.value) return 'Add your first record to see it here.'
    if (queryState.value.search && activeFilterCount.value === 0) {
      return 'Check the spelling, or try a shorter word.'
    }
    return queryState.value.search
      ? 'This table has records, but none match both your search and your filters.'
      : 'This table has records, but none match all of these filters at once.'
  })

  const emptyIcon = computed(() => {
    if (!isNarrowed.value) return 'material-symbols:table-outline-rounded'
    return activeFilterCount.value === 0
      ? 'material-symbols:search-rounded'
      : 'material-symbols:filter-list-rounded'
  })

  /** The list's params, keeping the calendar where it is: narrowing the view moves no month. */
  function buildQuery(params: IRecordQueryState, date: string | null) {
    const query = toRecordQueryParams(params)
    return date === null ? query : { ...query, [CALENDAR_DATE_PARAM]: date }
  }

  function applyQuery(params: IRecordQueryState, shouldReplace = false) {
    return navigateTo({ query: buildQuery(params, calendarDate.value) }, { replace: shouldReplace })
  }

  /** A month's step is no history entry; `null` goes back to today's. */
  function setCalendarDate(date: string | null) {
    return navigateTo({ query: buildQuery(queryState.value, date) }, { replace: true })
  }

  function goToPage(nextPage: number, shouldReplace = false) {
    return applyQuery({ ...queryState.value, page: nextPage }, shouldReplace)
  }

  function setSort(sort: IRecordSort) {
    return applyQuery({ ...queryState.value, page: 1, sort })
  }

  /** A header's click: the same column flips its direction, another starts ascending. */
  function applySort(key: string) {
    const { sort } = queryState.value
    return setSort({
      key,
      direction: sort.key === key && sort.direction === 'asc' ? 'desc' : 'asc',
    })
  }

  function applyFilters(next: TRecordFilterValues) {
    return applyQuery({ ...queryState.value, page: 1, filters: next }, true)
  }

  function applySearch(next: string) {
    const search = next.trim().length >= SEARCH_MIN_LENGTH ? next.trim() : ''
    if (search === queryState.value.search) return

    return applyQuery({ ...queryState.value, page: 1, search }, true)
  }

  function clearNarrowing() {
    return applyQuery({ ...queryState.value, page: 1, filters: {}, search: '' }, true)
  }

  return {
    queryState,
    calendarDate,
    filters,
    activeFilterCount,
    isNarrowed,
    emptyTitle,
    emptyMessage,
    emptyIcon,
    queryKey: computed(() => toRecordQueryKey(queryState.value)),
    goToPage,
    applySort,
    setSort,
    applyFilters,
    applySearch,
    clearNarrowing,
    setCalendarDate,
  }
}
