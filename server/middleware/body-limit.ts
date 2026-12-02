import { defineEventHandler } from 'h3'
import { FILE_MAX_BYTES } from '#shared/constants/file'
import {
  assertBodyWithin,
  isUploadPath,
  REQUEST_BODY_MAX_BYTES,
  UPLOAD_ENVELOPE_BYTES,
} from '#server/utils/request-body'

/** An upload must declare its length and stays under the largest file any field takes. */
export default defineEventHandler((event) => {
  if (!event.path.startsWith('/api/')) return

  if (event.method === 'POST' && isUploadPath(event.path)) {
    assertBodyWithin(event, FILE_MAX_BYTES + UPLOAD_ENVELOPE_BYTES, 'File too large', true)
    return
  }

  assertBodyWithin(event, REQUEST_BODY_MAX_BYTES, 'Request body too large')
})
