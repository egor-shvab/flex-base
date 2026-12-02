import { sendStream, setResponseHeaders } from 'h3'
import { buildContentDisposition } from '#server/utils/content-disposition'
import { defineFieldsHandler } from '#server/utils/handler'
import { useFileStorage } from '#server/utils/file-storage'
import { routeParam } from '#server/utils/route'
import { FileService } from '#server/services/files'

/**
 * Only a checked image is shown in place; anything else downloads, and `nosniff` stops a browser
 * guessing it is something it may run. A file opened at its own URL runs nothing either: `sandbox`.
 */
export default defineFieldsHandler('READ', async (context) => {
  const { event, tableId, fields, access, user } = context
  const download = await FileService.getFileDownload(
    useFileStorage(),
    tableId,
    fields,
    routeParam(event, 'fileId'),
    { readScope: access.readScope, userId: user.id },
  )

  setResponseHeaders(event, {
    'Content-Type': download.isInline ? download.mimeType : 'application/octet-stream',
    'Content-Length': String(download.size),
    'Content-Disposition': buildContentDisposition(download.name, download.isInline),
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, max-age=0, must-revalidate',
  })

  return sendStream(event, download.stream)
})
