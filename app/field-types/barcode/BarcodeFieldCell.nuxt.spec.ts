import { afterEach, describe, expect, it, vi } from 'vitest'
import BarcodeFieldCell from '~/field-types/barcode/BarcodeFieldCell.vue'
import type { TCellLayout } from '~/field-types/types'
import { barcodeField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

const cell = (value: string | null, layout?: TCellLayout, field = barcodeField()) =>
  mountTracked(BarcodeFieldCell, { props: { field, value, layout } })

describe('BarcodeFieldCell', () => {
  afterEach(unmountAll)

  it('shows the value on one line in a row, drawing no symbol', async () => {
    const wrapper = await cell('FB-PLT-0042')

    expect(wrapper.text()).toBe('FB-PLT-0042')
    expect(wrapper.find('svg[viewBox]').exists()).toBe(false)
  })

  it('draws the symbol in the detail, named by its format and value, the value beside it', async () => {
    const wrapper = await cell('FB-PLT-0042', 'detail')

    await vi.waitFor(() =>
      expect(wrapper.find('[role="img"]').attributes('aria-label')).toBe('QR code for FB-PLT-0042'),
    )
    expect(wrapper.find('[role="img"] svg').attributes('aria-hidden')).toBe('true')
    expect(wrapper.text()).toContain('FB-PLT-0042')
  })

  it('draws the symbol once a detail that showed no value is given one', async () => {
    const wrapper = await cell(null, 'detail')

    await wrapper.setProps({ value: 'FB-PLT-0042' })

    await vi.waitFor(() =>
      expect(wrapper.find('[role="img"]').attributes('aria-label')).toBe('QR code for FB-PLT-0042'),
    )
  })

  it('draws nothing, and claims no image, for a value its encoder refuses', async () => {
    const field = barcodeField('asset_tag', { options: { barcodeFormat: 'ean13' } })
    const wrapper = await cell('not digits', 'detail', field)

    await vi.waitFor(() => expect(wrapper.find('.barcode-cell__symbol').element.innerHTML).toBe(''))
    expect(wrapper.find('[role="img"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('not digits')
  })
})
