import { shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { buildFileHref, useFilesApi } from '~/api/files'
import type { IFileRef } from '#shared/types/file'
import type { ITableSource } from '~/types/table-source'
import { mergeById } from '~/utils/by-id'

interface ICachedFile {
  file: IFileRef
  source: ITableSource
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
    source: ITableSource,
  ) {
    filesById.value = mergeById(filesById.value, incoming, (file) => ({ file, source }))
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

  async function uploadFile(source: ITableSource, fieldId: string, file: File): Promise<IFileRef> {
    const response = await api.upload(source.workspaceAddress, source.tableAddress, fieldId, file)
    cacheFiles([response.file], source)
    return response.file
  }

  return { filesById, cacheFiles, findFile, findFileHref, uploadFile }
})
