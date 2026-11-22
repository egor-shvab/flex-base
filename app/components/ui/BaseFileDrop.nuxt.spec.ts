import { afterEach, describe, expect, it } from 'vitest'
import BaseFileDrop from '~/components/ui/BaseFileDrop.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

function drop(props: Record<string, unknown> = {}) {
  return mountTracked(BaseFileDrop, {
    props: { buttonLabel: 'Add files', ...props } as never,
    attachTo: document.body,
  })
}

const fileList = (...names: string[]) => {
  const transfer = new DataTransfer()
  for (const name of names) transfer.items.add(new File(['x'], name))
  return transfer.files
}

describe('BaseFileDrop', () => {
  afterEach(unmountAll)

  it('names its action on a button, keeping the native input hidden', async () => {
    const wrapper = await drop()

    expect(wrapper.get('button').text()).toContain('Add files')
    expect(wrapper.get('input[type="file"]').attributes()).toHaveProperty('hidden')
  })

  it('hands on the files a drop brings, only the first unless multiple', async () => {
    const single = await drop()
    await single
      .get('.base-file-drop')
      .trigger('drop', { dataTransfer: { files: fileList('a', 'b') } })
    expect(single.emitted('select')?.[0]?.[0]).toHaveLength(1)

    const multiple = await drop({ multiple: true })
    await multiple
      .get('.base-file-drop')
      .trigger('drop', { dataTransfer: { files: fileList('a', 'b') } })
    expect(multiple.emitted('select')?.[0]?.[0]).toHaveLength(2)
  })

  it('hands nothing on while disabled', async () => {
    const wrapper = await drop({ disabled: true })
    await wrapper.get('.base-file-drop').trigger('drop', { dataTransfer: { files: fileList('a') } })

    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('moves focus to its button when asked', async () => {
    const wrapper = await drop()

    ;(wrapper.vm as unknown as { focus: () => void }).focus()

    expect(document.activeElement).toBe(wrapper.get('button').element)
  })
})
