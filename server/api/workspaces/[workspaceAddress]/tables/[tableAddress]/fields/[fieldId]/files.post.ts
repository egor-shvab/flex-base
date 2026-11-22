import { createError, readMultipartFormData } from 'h3'
import { defineRecordUploadHandler } from '#server/utils/handler'
import { useFileStorage } from '#server/utils/file-storage'
import { assertBodyWithin, UPLOAD_ENVELOPE_BYTES } from '#server/utils/request-body'
import { routeParam } from '#server/utils/route'
import { FileService } from '#server/services/files'
import { FILE_FORM_FIELD } from '#shared/constants/file'
import { UPLOAD_BY_TYPE } from '#shared/field-types/registry'
import type { IFileUploadResponse } from '#shared/types/api'

/**
 * One file per request, into a field the caller may write. The field's own cap is checked against
 * the declared length before the body is read, and against the bytes once it is.
 */
export default defineRecordUploadHandler(async (context): Promise<IFileUploadResponse> => {
  const { event, tableId, editableFields, user } = context
  const fieldId = routeParam(event, 'fieldId')
  const field = editableFields.find((candidate) => candidate.id === fieldId)
  const rules = field ? UPLOAD_BY_TYPE[field.type] : null

  if (!rules) throw createError({ statusCode: 404, statusMessage: 'Field not found' })

  assertBodyWithin(event, rules.maxBytes + UPLOAD_ENVELOPE_BYTES, 'File too large', true)

  const parts = (await readMultipartFormData(event)) ?? []
  const files = parts.filter((part) => part.name === FILE_FORM_FIELD && part.filename !== undefined)
  const [part] = files

  if (!part || files.length !== 1) {
    throw createError({ statusCode: 400, statusMessage: 'Send one file' })
  }

  const file = await FileService.uploadFile(
    useFileStorage(),
    { tableId, field, userId: user.id },
    { name: part.filename ?? '', mimeType: part.type ?? '', data: part.data },
  )

  return { file }
})
