import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import type { Pinia } from 'pinia'
import { setActivePinia } from 'pinia'
import { useNuxtApp } from '#imports'
import BaseFileDrop from '~/components/ui/BaseFileDrop.vue'
import FileFieldInput from '~/field-types/file/FileFieldInput.vue'
import { useReferencedFilesStore } from '~/stores/referenced-files'
import { useRelationsStore } from '~/stores/relations'
import { mountTracked, unmountAll } from '~~/test/mount'

const WS = 'k3f9x2m8qa'
const SOURCE = { workspaceAddress: WS, tableAddress: '1' }
let uploadCount = 0

registerEndpoint(`/api/workspaces/${WS}/tables/1/fields/fld_attachments/files`, {
  method: 'POST',
  handler: () => {
    uploadCount += 1
    return {
      file: {
        id: `fil_${uploadCount}`,
        name: `upload-${uploadCount}.pdf`,
        size: 2048,
        mimeType: 'application/pdf',
      },
    }
  },
})

/** Bound as `v-model` is: an emitted value comes back as the prop. */
async function input(props: Record<string, unknown> = {}) {
  const wrapper = await mountTracked(FileFieldInput, {
    props: {
      'onUpdate:modelValue': (value: unknown) => wrapper.setProps({ modelValue: value } as never),
      id: 'attachments',
      label: 'Attachments',
      fieldId: 'fld_attachments',
      maxBytes: 1024 * 1024,
      multiple: true,
      modelValue: [],
      ...props,
    } as never,
    attachTo: document.body,
  })
  return wrapper
}

type TInput = Awaited<ReturnType<typeof input>>

const lastModel = (wrapper: TInput) => wrapper.emitted('update:modelValue')?.at(-1)?.[0]
const choose = (wrapper: TInput, ...files: File[]) =>
  wrapper.getComponent(BaseFileDrop).vm.$emit('select', files)

describe('FileFieldInput', () => {
  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    useRelationsStore().setOptionSource(WS, '1')
    uploadCount = 0
  })
  afterEach(unmountAll)

  it('uploads what is chosen, one request a file, and holds the ids it gets back', async () => {
    const wrapper = await input()

    await choose(wrapper, new File(['a'], 'a.pdf'), new File(['b'], 'b.pdf'))

    await vi.waitFor(() => expect(uploadCount).toBe(2))
    await flushPromises()
    expect(lastModel(wrapper)).toEqual(['fil_1', 'fil_2'])
  })

  it('adds a batch chosen while another uploads to it, losing neither', async () => {
    const wrapper = await input()

    await choose(wrapper, new File(['a'], 'a.pdf'), new File(['b'], 'b.pdf'))
    await choose(wrapper, new File(['c'], 'c.pdf'))

    await vi.waitFor(() => expect(uploadCount).toBe(3))
    await flushPromises()
    expect([...(lastModel(wrapper) as string[])].sort()).toEqual(['fil_1', 'fil_2', 'fil_3'])
    expect(wrapper.find('[role="status"]').text()).toBe('')
  })

  it('keeps a file removed while an upload runs removed once the upload lands', async () => {
    useReferencedFilesStore().cacheFiles(
      [{ id: 'fil_a', name: 'a.pdf', size: 10, mimeType: 'application/pdf' }],
      SOURCE,
    )
    const wrapper = await input({ modelValue: ['fil_a'] })

    await choose(wrapper, new File(['b'], 'b.pdf'))
    await wrapper.find('button[aria-label="Remove a.pdf"]').trigger('click')

    await vi.waitFor(() => expect(uploadCount).toBe(1))
    await flushPromises()
    expect(lastModel(wrapper)).toEqual(['fil_1'])
  })

  it('offers no upload while no table page names where files go', async () => {
    useRelationsStore().optionSource = null
    const wrapper = await input()

    expect(wrapper.findComponent(BaseFileDrop).exists()).toBe(false)
  })

  it('refuses a file past its cap before sending anything, naming it', async () => {
    const wrapper = await input({ maxBytes: 1 })

    await choose(wrapper, new File(['too big'], 'big.pdf'))
    await flushPromises()

    expect(uploadCount).toBe(0)
    expect(wrapper.text()).toContain('big.pdf: larger than 1 B')
  })

  it('lists each attached file with a named remove button, sending focus on once one goes', async () => {
    useReferencedFilesStore().cacheFiles(
      [
        { id: 'fil_a', name: 'a.pdf', size: 10, mimeType: 'application/pdf' },
        { id: 'fil_b', name: 'b.pdf', size: 10, mimeType: 'application/pdf' },
      ],
      SOURCE,
    )
    const wrapper = await input({ modelValue: ['fil_a', 'fil_b'] })

    const removeA = wrapper.find('button[aria-label="Remove a.pdf"]')
    expect(wrapper.find('button[aria-label="Remove b.pdf"]').exists()).toBe(true)

    await removeA.trigger('click')
    expect(lastModel(wrapper)).toEqual(['fil_b'])
    await flushPromises()

    expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove b.pdf')
  })

  it('returns focus to the add button once the last file goes', async () => {
    useReferencedFilesStore().cacheFiles(
      [{ id: 'fil_a', name: 'a.pdf', size: 10, mimeType: 'application/pdf' }],
      SOURCE,
    )
    const wrapper = await input({ modelValue: ['fil_a'], multiple: false })

    await wrapper.find('button[aria-label="Remove a.pdf"]').trigger('click')
    expect(lastModel(wrapper)).toBe('')
    await flushPromises()

    expect(document.activeElement?.textContent).toContain('Add file')
  })
})
