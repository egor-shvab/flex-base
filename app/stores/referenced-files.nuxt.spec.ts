import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import { useReferencedFilesStore } from '~/stores/referenced-files'

const WS = 'k3f9x2m8qa'
const uploads: string[] = []

registerEndpoint(`/api/workspaces/${WS}/tables/1/fields/fld_attachments/files`, {
  method: 'POST',
  handler: (event) => {
    uploads.push(event.method)
    return { file: { id: 'fil_new', name: 'notes.txt', size: 1, mimeType: 'text/plain' } }
  },
})

describe('useReferencedFilesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    uploads.length = 0
  })

  it('holds each file with the table it is read through, and builds its address from that', () => {
    const store = useReferencedFilesStore()

    store.cacheFiles(
      { fil_1: { id: 'fil_1', name: 'contract.pdf', size: 4, mimeType: 'application/pdf' } },
      { workspaceAddress: WS, tableAddress: '7' },
    )

    expect(store.findFile('fil_1')?.name).toBe('contract.pdf')
    expect(store.findFileHref('fil_1')).toBe(`/api/workspaces/${WS}/tables/7/files/fil_1`)
    expect(store.findFileHref('fil_unknown')).toBeUndefined()
  })

  it('posts one file to the field’s upload path, and remembers what came back', async () => {
    const store = useReferencedFilesStore()

    const file = await store.uploadFile(
      { workspaceAddress: WS, tableAddress: '1' },
      'fld_attachments',
      new File(['x'], 'notes.txt', { type: 'text/plain' }),
    )

    expect(uploads).toEqual(['POST'])
    expect(file.id).toBe('fil_new')
    expect(store.findFile('fil_new')?.name).toBe('notes.txt')
  })
})
