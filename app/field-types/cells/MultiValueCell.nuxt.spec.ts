import { afterEach, describe, expect, it } from 'vitest'
import MultiValueCell from '~/field-types/cells/MultiValueCell.vue'
import type { TCellLayout } from '~/field-types/types'
import { asMultiple, selectField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

const TAGS = asMultiple(selectField(['Urgent', 'Chore'], { key: 'tags' }))

function list(layout?: TCellLayout) {
  return mountTracked(MultiValueCell, {
    props: { field: TAGS, value: ['Urgent', 'Chore'], ...(layout && { layout }) },
  })
}

describe('MultiValueCell', () => {
  afterEach(unmountAll)

  it('draws each value through its type’s cell', async () => {
    const wrapper = await list()

    expect(wrapper.findAll('.base-badge').map((badge) => badge.text())).toEqual(['Urgent', 'Chore'])
  })

  it('stays one inline line in a table row', async () => {
    expect((await list()).classes()).not.toContain('multi-value-cell--wrapped')
    expect((await list('row')).classes()).not.toContain('multi-value-cell--wrapped')
  })

  it('wraps on a card and in the record’s detail', async () => {
    expect((await list('card')).classes()).toContain('multi-value-cell--wrapped')
    expect((await list('detail')).classes()).toContain('multi-value-cell--wrapped')
  })
})
