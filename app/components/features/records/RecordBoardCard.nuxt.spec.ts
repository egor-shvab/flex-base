import { afterEach, describe, expect, it } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import RecordBoardCard from '~/components/features/records/RecordBoardCard.vue'
import type { IField } from '#shared/types/field'
import { asMultiple, numberField, record, selectField, textField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

mockNuxtImport('useRoute', () => () => ({ params: {}, query: { sort: 'company' } }))

const COMPANY = textField('company', { name: 'Company' })
const VALUE = numberField()
const ACME = record({ id: 'rec_1', number: 42, data: { company: 'Acme', contract_value: 1200 } })

function card(titleField: IField | undefined, fields: IField[] = [VALUE], data = ACME) {
  return mountTracked(RecordBoardCard, {
    props: {
      record: data,
      tableNumber: 3,
      titleField,
      fields,
      canEdit: false,
      canDelete: false,
      moveTargets: [],
      isDraggable: false,
      isDragSource: false,
    },
  })
}

describe('RecordBoardCard', () => {
  afterEach(unmountAll)

  it('is named by its title, which opens the record over the current view', async () => {
    const wrapper = await card(COMPANY)

    const title = wrapper.get('a')
    expect(title.text()).toBe('Acme')
    expect(wrapper.get('article').attributes('aria-labelledby')).toBe(title.attributes('id'))
    const href = new URL(title.attributes('href')!, 'http://localhost')
    expect(href.searchParams.get('sort')).toBe('company')
    expect(href.searchParams.get('detail')).toContain('42')
  })

  it('reads «Untitled» with nothing to name it by', async () => {
    const blank = record({ id: 'rec_2', number: 7, data: { company: '' } })

    expect((await card(COMPANY, [], blank)).get('a').text()).toBe('Untitled')
    expect((await card(undefined, [], blank)).get('a').classes()).toContain(
      'record-board-card__title--untitled',
    )
  })

  it('lists its other fields under their names, and its number', async () => {
    const wrapper = await card(COMPANY)

    expect(wrapper.findAll('dt').map((term) => term.text())).toEqual([VALUE.name])
    expect(wrapper.get('dd').text()).not.toBe('')
    expect(wrapper.get('.record-board-card__number').text()).toBe('#42')
  })

  it('wraps a multi-value field, each value whole', async () => {
    const tags = asMultiple(selectField(['Urgent', 'Chore'], { key: 'tags', name: 'Tags' }))
    const tagged = record({ id: 'rec_3', number: 8, data: { tags: ['Urgent', 'Chore'] } })

    const wrapper = await card(COMPANY, [tags], tagged)

    const list = wrapper.get('dd .multi-value-cell')
    expect(list.classes()).toContain('multi-value-cell--wrapped')
    expect(list.findAll('.base-badge').map((badge) => badge.text())).toEqual(['Urgent', 'Chore'])
  })

  it('draws no field list when it has no fields to show', async () => {
    expect((await card(COMPANY, [])).find('dl').exists()).toBe(false)
  })
})
