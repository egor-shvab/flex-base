import { useApi } from '~/api/client'
import { apiPath } from '~/api/paths'
import { FILE_FORM_FIELD } from '#shared/constants/file'
import type { IFileUploadResponse } from '#shared/types/api'

export function useFilesApi() {
  const api = useApi()

  return {
    upload: (workspaceAddress: string, tableAddress: string, fieldId: string, file: File) => {
      const body = new FormData()
      body.append(FILE_FORM_FIELD, file)

      return api<IFileUploadResponse>(apiPath.fieldFiles(workspaceAddress, tableAddress, fieldId), {
        method: 'POST',
        body,
      })
    },
  }
}

/** Where a file is read from: an `href` or an `src`, sent with the session cookie. */
export function buildFileHref(workspaceAddress: string, tableAddress: string, fileId: string) {
  return apiPath.fileDownload(workspaceAddress, tableAddress, fileId)
}
