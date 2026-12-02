import { afterEach, describe, expect, it } from 'vitest'
import RecordsHiddenSort from '~/components/features/records/RecordsHiddenSort.vue'
import { textField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

describe('RecordsHiddenSort', () => {
  afterEach(unmountAll)

  it('says which hidden column orders the rows, and which way', async () => {
    const wrapper = await mountTracked(RecordsHiddenSort, {
      props: { field: textField('country', { name: 'Country' }), direction: 'desc' },
    })

    expect(wrapper.get('[role="status"]').text()).toContain('Sorted by Country, descending')
  })

  it('asks for the column back', async () => {
    const wrapper = await mountTracked(RecordsHiddenSort, {
      props: { field: textField('country', { name: 'Country' }), direction: 'asc' },
    })

    await wrapper.get('button').trigger('click')

    expect(wrapper.emitted('show')).toHaveLength(1)
  })
})
