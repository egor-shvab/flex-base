import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { useColumnLayout } from '~/composables/useColumnLayout'
import { useColumnLayoutStore } from '~/stores/column-layout'
import { setColumnHidden } from '~/utils/column-layout'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { TColumnLayout } from '#shared/types/column-layout'
import type { IRecordSort } from '#shared/types/filter'
import { numberField, textField } from '~~/test/fixtures'

const WS = 'k3f9x2m8qa'
const FIELDS = [textField('company'), numberField('value')]

let stored: TColumnLayout = []

registerEndpoint(`/api/workspaces/${WS}/tables/1/column-layout`, {
  method: 'GET',
  handler: () => ({ columns: stored }),
})

async function layout(sort: IRecordSort = { key: 'company', direction: 'asc' }) {
  const store = useColumnLayoutStore()
  await store.fetchLayout(WS, '1')
  const scope = effectScope()
  const result = scope.run(() => useColumnLayout({ fields: () => FIELDS, sort: () => sort }))!
  return { store, ...result }
}

describe('useColumnLayout', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    // The store's write waits out a pause; nothing here is about the write
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    stored = []
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('lays out the table’s columns by the stored layout', async () => {
    stored = [
      { key: 'value', hidden: false, width: 200 },
      { key: 'company', hidden: false, width: null },
    ]

    const { layoutColumns, isLayoutDefault } = await layout()

    expect(layoutColumns.value.map((column) => column.field.key)).toEqual([
      'value',
      'company',
      CREATED_AT_KEY,
      UPDATED_AT_KEY,
    ])
    expect(isLayoutDefault.value).toBe(false)
  })

  it('is the default with nothing stored', async () => {
    const { isLayoutDefault } = await layout()

    expect(isLayoutDefault.value).toBe(true)
  })

  it('names the hidden column the view is sorted by, and nothing otherwise', async () => {
    stored = [{ key: 'company', hidden: true, width: null }]

    const sortedByHidden = await layout({ key: 'company', direction: 'asc' })
    expect(sortedByHidden.hiddenSortField.value?.key).toBe('company')

    const sortedByShown = await layout({ key: 'value', direction: 'asc' })
    expect(sortedByShown.hiddenSortField.value).toBeNull()
  })

  it('hands the store a change with the entries of columns it cannot see kept', async () => {
    stored = [{ key: 'secret', hidden: false, width: 320 }]
    const { store, layoutColumns, applyLayoutColumns } = await layout()
    const setLayout = vi.spyOn(store, 'setLayout')

    applyLayoutColumns(setColumnHidden(layoutColumns.value, 'company', true))

    const written = setLayout.mock.calls[0]?.[0]
    expect(written).toContainEqual({ key: 'company', hidden: true, width: null })
    expect(written).toContainEqual({ key: 'secret', hidden: false, width: 320 })
  })

  it('resizes and shows a column by key', async () => {
    stored = [{ key: 'company', hidden: true, width: null }]
    const { store, resizeColumn, showColumn } = await layout()

    resizeColumn('value', 240)
    showColumn('company')

    expect(store.layout).toContainEqual({ key: 'value', hidden: false, width: 240 })
    expect(store.layout).toContainEqual({ key: 'company', hidden: false, width: null })
  })
})
