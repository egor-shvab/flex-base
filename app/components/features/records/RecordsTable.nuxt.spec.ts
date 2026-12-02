import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { useNuxtApp } from '#imports'
import { setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { CREATED_AT_KEY, RECORD_NUMBER_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { IField } from '#shared/types/field'
import type { IRecordSort } from '#shared/types/filter'
import type { IRecord, IRecordAggregates } from '#shared/types/record'
import type { TLoadStatus } from '~/types/load-status'
import RecordsTable from '~/components/features/records/RecordsTable.vue'
import {
  buildLayoutColumns,
  setColumnHidden,
  setColumnIndex,
  setColumnWidth,
  type ILayoutColumn,
} from '~/utils/column-layout'
import { buildQueryColumns } from '#shared/utils/filter'
import { booleanField, numberField, record, selectField, textField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

const TABLE_NUMBER = 4

const FIELDS: IField[] = [textField('company', { name: 'Company' }), numberField('total')]

const RECORDS: IRecord[] = [
  record({ id: 'rec_1', number: 1, data: { company: 'Acme', total: 1000 } }),
  record({ id: 'rec_2', number: 2, data: { company: 'Globex', total: 2000 } }),
]

interface ITableProps {
  fields?: IField[]
  records?: IRecord[]
  sort?: IRecordSort | null
  canEdit?: (record: IRecord) => boolean
  canDelete?: (record: IRecord) => boolean
  aggregates?: IRecordAggregates | null
  aggregateStatus?: TLoadStatus
  canSetAggregates?: boolean
  layoutColumns?: ILayoutColumn[]
}

function table(props: ITableProps = {}) {
  return mountTracked(RecordsTable, {
    props: {
      tableNumber: TABLE_NUMBER,
      fields: props.fields ?? FIELDS,
      records: props.records ?? RECORDS,
      sort: props.sort ?? null,
      canEdit: props.canEdit ?? (() => true),
      canDelete: props.canDelete ?? (() => true),
      aggregates: props.aggregates ?? null,
      aggregateStatus: props.aggregateStatus ?? 'idle',
      canSetAggregates: props.canSetAggregates ?? false,
      layoutColumns: props.layoutColumns,
    },
  })
}

type TTable = Awaited<ReturnType<typeof table>>

const headers = (wrapper: TTable) => wrapper.findAll('thead th')
const headerNames = (wrapper: TTable) =>
  headers(wrapper).map((th) => {
    const button = th.find('button')
    return (button.exists() && button.attributes('aria-label')) || th.text().trim()
  })
const rows = (wrapper: TTable) => wrapper.findAll('tbody tr')

describe('RecordsTable', () => {
  afterEach(unmountAll)

  beforeEach(() => setActivePinia(useNuxtApp().$pinia as Pinia))

  describe('columns', () => {
    it('brackets the table’s fields with the record’s own columns', async () => {
      const wrapper = await table()

      expect(headerNames(wrapper)).toEqual([
        'Record #',
        'Company',
        'total',
        'Created at',
        'Updated at',
        'Actions',
      ])
    })

    it('gives every row a cell per column', async () => {
      const wrapper = await table()

      expect(rows(wrapper)[0]!.findAll('td')).toHaveLength(headers(wrapper).length)
    })

    it('still renders the record’s own columns for a table with no fields of its own', async () => {
      const wrapper = await table({ fields: [] })

      expect(headerNames(wrapper)).toEqual(['Record #', 'Created at', 'Updated at', 'Actions'])
    })

    it('names every column but Actions with a scope', async () => {
      const wrapper = await table()

      expect(headers(wrapper).every((th) => th.attributes('scope') === 'col')).toBe(true)
    })
  })

  describe('the caller’s layout', () => {
    const defaultLayout = () => buildLayoutColumns(buildQueryColumns(FIELDS), [])

    it('leaves out hidden columns and follows the caller’s order, the record number first', async () => {
      const layoutColumns = setColumnIndex(
        setColumnHidden(defaultLayout(), CREATED_AT_KEY, true),
        'total',
        0,
      )

      const wrapper = await table({ layoutColumns })

      expect(headerNames(wrapper)).toEqual([
        'Record #',
        'total',
        'Company',
        'Updated at',
        'Actions',
      ])
      expect(rows(wrapper)[0]!.findAll('td')).toHaveLength(headers(wrapper).length)
    })

    it('gives every column but the record number a resize handle', async () => {
      const wrapper = await table()

      expect(
        wrapper.findAll('[role="separator"]').map((handle) => handle.attributes('aria-label')),
      ).toEqual(['Resize Company', 'Resize total', 'Resize Created at', 'Resize Updated at'])
    })

    it('sizes a column the caller sized, header and cells alike', async () => {
      const wrapper = await table({
        layoutColumns: setColumnWidth(defaultLayout(), 'company', 240),
      })

      const head = headers(wrapper)[1]!
      expect(head.attributes('style')).toContain('--column-width: 240px')
      expect(rows(wrapper)[0]!.findAll('td')[1]!.find('div').attributes('style')).toContain(
        '--column-width: 240px',
      )
      expect(headers(wrapper)[2]!.attributes('style')).toBeUndefined()
    })

    it('reports a resize with the column it belongs to', async () => {
      const wrapper = await table()

      await wrapper.get('[aria-label="Resize Company"]').trigger('dblclick')

      expect(wrapper.emitted('resize')).toEqual([['company', null]])
    })
  })

  describe('rows', () => {
    it('renders one per record', async () => {
      const wrapper = await table()

      expect(rows(wrapper)).toHaveLength(2)
    })

    it('renders the header and no rows for an empty page', async () => {
      const wrapper = await table({ records: [] })

      expect(rows(wrapper)).toHaveLength(0)
      expect(headers(wrapper).length).toBeGreaterThan(0)
    })

    it('draws each cell through the field-type registry', async () => {
      const wrapper = await table()

      const cells = rows(wrapper)[0]!
        .findAll('td')
        .map((td) => td.text().trim())
      expect(cells[0]).toContain('1')
      expect(cells[1]).toBe('Acme')
      expect(cells[2]!.replace(/\s/g, ' ')).toBe('1,000')
    })

    it('says so for a column the record has no value for', async () => {
      const wrapper = await table({
        fields: [...FIELDS, selectField(['Won', 'Lost'])],
        records: [record({ data: { company: 'Acme' } })],
      })

      const cells = rows(wrapper)[0]!
        .findAll('td')
        .map((td) => td.text().trim())
      expect(cells[2]).toContain('Not set')
      expect(cells[3]).toContain('Not set')
    })
  })

  describe('header', () => {
    it('draws the record number as `#`, keeping its name', async () => {
      const wrapper = await table()
      const button = headers(wrapper)[0]!.get('button')

      expect(button.text()).toBe('#')
      expect(button.attributes('aria-label')).toBe('Record #')
    })

    it('puts a type glyph before every field name but the record number', async () => {
      const wrapper = await table()
      const glyphs = headers(wrapper).map((th) => th.find('.records-table__type-icon').exists())

      expect(glyphs).toEqual([false, true, true, true, true, false])
    })
  })

  describe('alignment', () => {
    const END = 'records-table__cell-end'

    it('right-aligns a NUMBER column, header included', async () => {
      const wrapper = await table()

      expect(headers(wrapper)[2]!.classes()).toContain(END)
      expect(rows(wrapper)[0]!.findAll('td')[2]!.classes()).toContain(END)
    })

    it('leaves every other column at the start', async () => {
      const wrapper = await table()

      expect(headers(wrapper)[1]!.classes()).not.toContain(END)
      expect(rows(wrapper)[0]!.findAll('td')[1]!.classes()).not.toContain(END)
    })
  })

  describe('sorting', () => {
    it('reports no sort on every column when the view is unsorted', async () => {
      const wrapper = await table()

      expect(headers(wrapper).map((th) => th.attributes('aria-sort'))).toEqual([
        'none',
        'none',
        'none',
        'none',
        'none',
        undefined,
      ])
    })

    it('reports the direction on the sorted column alone', async () => {
      const wrapper = await table({ sort: { key: 'company', direction: 'asc' } })

      expect(headers(wrapper).map((th) => th.attributes('aria-sort'))).toEqual([
        'none',
        'ascending',
        'none',
        'none',
        'none',
        undefined,
      ])
    })

    it('reports descending too', async () => {
      const wrapper = await table({ sort: { key: 'company', direction: 'desc' } })

      expect(headers(wrapper)[1]!.attributes('aria-sort')).toBe('descending')
    })

    it('marks only the sorted column’s icon active', async () => {
      const wrapper = await table({ sort: { key: 'company', direction: 'asc' } })

      const active = wrapper.findAll('.records-table__sort-icon--active')
      expect(active).toHaveLength(1)
      expect(headers(wrapper)[1]!.find('.records-table__sort-icon--active').exists()).toBe(true)
    })

    it('makes every column header a sort button, the record’s own included', async () => {
      const wrapper = await table()

      expect(wrapper.findAll('.records-table__sort')).toHaveLength(headers(wrapper).length - 1)
    })

    it.each([
      [RECORD_NUMBER_KEY, 0],
      ['company', 1],
      [CREATED_AT_KEY, 3],
      [UPDATED_AT_KEY, 4],
    ])('emits sort with the %s key', async (key, index) => {
      const wrapper = await table()

      await wrapper.findAll('.records-table__sort')[index]!.trigger('click')

      expect(wrapper.emitted('sort')).toEqual([[key]])
    })
  })

  describe('row actions', () => {
    it('renders View as a link addressing the record', async () => {
      const wrapper = await table()

      const view = rows(wrapper)[0]!.get('[aria-label="View record"]')
      expect(view.element.tagName).toBe('A')
      expect(view.attributes('href')).toContain(`detail=${TABLE_NUMBER}.1`)
    })

    it('makes the record number a link to the same detail, the row’s tap target', async () => {
      const wrapper = await table()

      const number = rows(wrapper)[1]!.get('.records-table__number-link')
      expect(number.element.tagName).toBe('A')
      expect(number.text()).toBe('#2')
      expect(number.attributes('href')).toContain(`detail=${TABLE_NUMBER}.2`)
    })

    it('addresses each row’s own record', async () => {
      const wrapper = await table()

      const hrefs = wrapper
        .findAll('[aria-label="View record"]')
        .map((link) => link.attributes('href'))

      expect(hrefs[0]).toContain(`${TABLE_NUMBER}.1`)
      expect(hrefs[1]).toContain(`${TABLE_NUMBER}.2`)
    })

    it('emits edit with the row’s record', async () => {
      const wrapper = await table()

      await rows(wrapper)[1]!.get('[aria-label="Edit record"]').trigger('click')

      expect(wrapper.emitted('edit')).toEqual([[RECORDS[1]]])
    })

    it('emits delete with the row’s record, from its menu', async () => {
      const wrapper = await table()

      await rows(wrapper)[0]!.get('[aria-label="More actions"]').trigger('click')
      await nextTick()
      ;[...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
        .find((item) => item.textContent?.trim() === 'Delete record')!
        .click()

      expect(wrapper.emitted('delete')).toEqual([[RECORDS[0]]])
    })

    it('gives every row all three actions', async () => {
      const wrapper = await table()

      for (const row of rows(wrapper)) {
        expect(row.findAll('.records-table__actions-group > *')).toHaveLength(3)
      }
    })

    it('offers only what the caller may do, and always the view', async () => {
      const wrapper = await table({ canEdit: () => false, canDelete: () => false })

      for (const row of rows(wrapper)) {
        expect(row.find('[aria-label="View record"]').exists()).toBe(true)
        expect(row.find('[aria-label="Edit record"]').exists()).toBe(false)
        expect(row.find('.record-row-menu--compact-only').exists()).toBe(true)
      }
    })

    it('keeps the delete menu for a caller who may delete but not edit', async () => {
      const wrapper = await table({ canEdit: () => false, canDelete: () => true })

      expect(rows(wrapper)[0]!.find('[aria-label="Edit record"]').exists()).toBe(false)
      expect(rows(wrapper)[0]!.find('[aria-label="More actions"]').exists()).toBe(true)
    })

    it('asks row by row, so only the records the caller may touch carry the controls', async () => {
      const isFirst = (candidate: IRecord) => candidate.id === 'rec_1'
      const wrapper = await table({ canEdit: isFirst, canDelete: isFirst })
      const [first, second] = rows(wrapper)

      expect(first!.find('[aria-label="Edit record"]').exists()).toBe(true)
      expect(first!.find('.record-row-menu--compact-only').exists()).toBe(false)
      expect(second!.find('[aria-label="Edit record"]').exists()).toBe(false)
      expect(second!.find('.record-row-menu--compact-only').exists()).toBe(true)
    })
  })

  describe('footer', () => {
    const SUMMED: IField[] = [
      textField('company', { name: 'Company' }),
      numberField('total', { name: 'Total', aggregate: 'SUM' }),
    ]
    const AGGREGATES: IRecordAggregates = {
      recordCount: 1234,
      results: { total: { aggregate: 'SUM', value: 3000 } },
    }

    /** Each cell's words, one space between elements: `text()` would run a label into its value. */
    const footerTexts = (wrapper: TTable) =>
      wrapper.findAll('tfoot td').map((td) => {
        const walker = document.createTreeWalker(td.element, NodeFilter.SHOW_TEXT)
        const words: string[] = []
        while (walker.nextNode()) words.push(walker.currentNode.textContent?.trim() ?? '')
        return words.filter(Boolean).join(' ')
      })

    it('is absent while no field shows an aggregate and the caller cannot add one', async () => {
      const wrapper = await table()

      expect(wrapper.find('tfoot').exists()).toBe(false)
    })

    it('counts the whole view and labels each result, offering a reader nothing to press', async () => {
      const wrapper = await table({
        fields: SUMMED,
        aggregates: AGGREGATES,
        aggregateStatus: 'ready',
      })

      expect(footerTexts(wrapper)).toEqual(['1,234 records', '', 'Sum 3,000', '', '', ''])
      expect(wrapper.find('tfoot button').exists()).toBe(false)
    })

    it('says it is still counting rather than showing a number it has not got', async () => {
      const wrapper = await table({ fields: SUMMED, aggregateStatus: 'loading' })

      expect(footerTexts(wrapper)[2]).toBe('Sum …')
    })

    it('offers a schema manager the field’s choices and emits the one picked', async () => {
      const wrapper = await table({ canSetAggregates: true })

      const trigger = wrapper
        .findAll('tfoot button')
        .find((button) => button.text().endsWith('for total'))!
      expect(trigger.text()).toBe('Calculate for total')
      await trigger.trigger('click')
      await nextTick()

      const items = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
      expect(items.map((item) => item.textContent?.trim())).toEqual([
        'Sum',
        'Average',
        'Min / Max',
        'Filled',
        'Empty',
        'Unique',
        'None',
      ])
      expect(items.at(-1)?.getAttribute('aria-checked')).toBe('true')

      items[0]?.click()
      expect(wrapper.emitted('setAggregate')?.[0]).toEqual([FIELDS[1], 'SUM'])
    })

    it('draws no button for a type with nothing to compute', async () => {
      const wrapper = await table({ fields: [booleanField('active')], canSetAggregates: true })

      expect(wrapper.find('tfoot button').exists()).toBe(false)
    })

    it('says a failed footer failed and offers a retry', async () => {
      const wrapper = await table({ fields: SUMMED, aggregateStatus: 'failed' })

      expect(footerTexts(wrapper)[0]).toBe('Not calculated Retry')
      expect(footerTexts(wrapper)[2]).toBe('Sum —')
      await wrapper.get('tfoot button').trigger('click')
      expect(wrapper.emitted('retryAggregates')).toHaveLength(1)
    })
  })
})
