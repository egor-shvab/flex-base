import { sendStream, setResponseHeaders } from 'h3'
import { defineFieldsHandler } from '#server/utils/handler'
import { useFileStorage } from '#server/utils/file-storage'
import { routeParam } from '#server/utils/route'
import { FileService } from '#server/services/files'

/** RFC 6266 with RFC 5987's encoded name: any character survives, none can break the header. */
function buildContentDisposition(name: string, isInline: boolean): string {
  const asciiName = name.replace(/[^\x20-\x7e]|["\\]/g, '_')
  const encodedName = encodeURIComponent(name).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  )

  return `${isInline ? 'inline' : 'attachment'}; filename="${asciiName}"; filename*=UTF-8''${encodedName}`
}

/**
 * Only a checked image is shown in place; anything else downloads, and `nosniff` stops a browser
 * guessing it is something it may run.
 */
export default defineFieldsHandler('READ', async (context) => {
  const { event, tableId, fields, access, user } = context
  const download = await FileService.getFileDownload(tableId, fields, routeParam(event, 'fileId'), {
    readScope: access.readScope,
    userId: user.id,
  })

  setResponseHeaders(event, {
    'Content-Type': download.isInline ? download.mimeType : 'application/octet-stream',
    'Content-Length': String(download.size),
    'Content-Disposition': buildContentDisposition(download.name, download.isInline),
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, max-age=0, must-revalidate',
  })

  return sendStream(event, useFileStorage().openRead(download.storageKey))
})
