import { shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { buildFileHref, useFilesApi } from '~/api/files'
import type { IFileRef } from '#shared/types/file'

export interface IFileSource {
  workspaceAddress: string
  tableAddress: string
}

interface ICachedFile {
  file: IFileRef
  source: IFileSource
}

/**
 * The files records show, each with the table it is read through: a record opened from a link
 * belongs to another table than the page, and its file is served under that one.
 */
export const useReferencedFilesStore = defineStore('referenced-files', () => {
  const api = useFilesApi()

  const filesById = shallowRef<Record<string, ICachedFile>>({})

  function cacheFiles(
    incoming: Record<string, IFileRef> | readonly IFileRef[],
    source: IFileSource,
  ) {
    const files = Array.isArray(incoming) ? incoming : Object.values(incoming)
    if (files.length === 0) return

    filesById.value = {
      ...filesById.value,
      ...Object.fromEntries(files.map((file) => [file.id, { file, source }])),
    }
  }

  function findFile(fileId: string): IFileRef | undefined {
    return filesById.value[fileId]?.file
  }

  function findFileHref(fileId: string): string | undefined {
    const cached = filesById.value[fileId]
    return (
      cached && buildFileHref(cached.source.workspaceAddress, cached.source.tableAddress, fileId)
    )
  }

  async function uploadFile(source: IFileSource, fieldId: string, file: File): Promise<IFileRef> {
    const response = await api.upload(source.workspaceAddress, source.tableAddress, fieldId, file)
    cacheFiles([response.file], source)
    return response.file
  }

  return { filesById, cacheFiles, findFile, findFileHref, uploadFile }
})
