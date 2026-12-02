import { afterEach, describe, expect, it } from 'vitest'
import RecordsColumnResizer from '~/components/features/records/RecordsColumnResizer.vue'
import { COLUMN_WIDTH_MAX, COLUMN_WIDTH_MIN } from '#shared/constants/column-layout'
import { mountTracked, unmountAll } from '~~/test/mount'

async function resizer(width: number | null) {
  return mountTracked(RecordsColumnResizer, {
    attachTo: document.body,
    props: { name: 'Company', width },
  })
}

describe('RecordsColumnResizer', () => {
  afterEach(unmountAll)

  it('is a focusable separator named for its column, with its range', async () => {
    const wrapper = await resizer(240)
    const handle = wrapper.get('[role="separator"]')

    expect(handle.attributes()).toMatchObject({
      'aria-label': 'Resize Company',
      'aria-orientation': 'vertical',
      'aria-valuemin': String(COLUMN_WIDTH_MIN),
      'aria-valuemax': String(COLUMN_WIDTH_MAX),
      'aria-valuenow': '240',
      'aria-valuetext': '240 pixels',
      tabindex: '0',
    })
  })

  it('says a content-sized column is automatic, and still states a value', async () => {
    const wrapper = await resizer(null)
    const handle = wrapper.get('[role="separator"]')

    expect(handle.attributes('aria-valuetext')).toMatch(/^Auto, \d+ pixels$/)
    expect(handle.attributes('aria-valuenow')).toMatch(/^\d+$/)
  })

  it('steps the width with the arrow keys', async () => {
    const wrapper = await resizer(240)
    const handle = wrapper.get('[role="separator"]')

    await handle.trigger('keydown', { key: 'ArrowRight' })
    await handle.trigger('keydown', { key: 'ArrowLeft' })

    expect(wrapper.emitted('resize')).toEqual([[256], [224]])
  })

  it('never steps past the allowed range', async () => {
    const wrapper = await resizer(COLUMN_WIDTH_MAX)

    await wrapper.get('[role="separator"]').trigger('keydown', { key: 'ArrowRight' })

    expect(wrapper.emitted('resize')).toEqual([[COLUMN_WIDTH_MAX]])
  })

  it('returns the column to its automatic width on a double click', async () => {
    const wrapper = await resizer(240)

    await wrapper.get('[role="separator"]').trigger('dblclick')

    expect(wrapper.emitted('resize')).toEqual([[null]])
  })
})
