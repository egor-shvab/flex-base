import type { Readable } from 'node:stream'
import { createError } from 'h3'
import { prisma } from '#server/db/prisma'
import {
  buildFileReferenceExists,
  buildReapFilesDelete,
  fileDownloadSelect,
  REAP_BATCH_SIZE,
  fileRefSelect,
  toFileRef,
} from '#server/db/files'
import type { IFileStorage } from '#server/utils/file-storage'
import { findImageType } from '#server/utils/image-type'
import { FILE_NAME_MAX_LENGTH } from '#shared/constants/file'
import { readFieldValue } from '#shared/field-types/computed'
import { isFileReference } from '#shared/field-types/reference'
import { UPLOAD_BY_TYPE } from '#shared/field-types/registry'
import type { IFileUploadRules } from '#shared/field-types/types'
import type { IField } from '#shared/types/field'
import type { IFileRef } from '#shared/types/file'
import type { IRecord, TRecordData } from '#shared/types/record'
import type { TRecordScope } from '#shared/types/workspace'
import { isStoredReference, toReferenceIds } from '#shared/utils/reference-ids'

/** Unattached files wait this long for the record they were uploaded for. */
export const FILE_PENDING_TTL_MS = 24 * 60 * 60 * 1000

const fileErrors = { notFound: 'File not found' }

export interface IUploadedFile {
  name: string
  mimeType: string
  data: Uint8Array
}

/** The name as shown, never as a path: its last segment, no control characters, capped. */
function toDisplayName(name: string): string {
  const lastSegment = name.split(/[\\/]/).pop() ?? ''
  // eslint-disable-next-line no-control-regex
  const printable = lastSegment.replace(/[\u0000-\u001f\u007f]/g, '').trim()
  return (printable === '' ? 'file' : printable).slice(0, FILE_NAME_MAX_LENGTH)
}

function requireUploadRules(field: IField): IFileUploadRules {
  const rules = UPLOAD_BY_TYPE[field.type]
  if (!rules) throw createError({ statusCode: 404, statusMessage: 'Field not found' })
  return rules
}

/**
 * The field of `fieldId` among those the caller may write, with its upload rules — read before the
 * body, whose length they cap; a field that stores no file is a 404.
 */
function requireUploadField(
  editableFields: IField[],
  fieldId: string,
): { field: IField; rules: IFileUploadRules } {
  const field = editableFields.find((candidate) => candidate.id === fieldId)
  if (!field) throw createError({ statusCode: 404, statusMessage: 'Field not found' })
  return { field, rules: requireUploadRules(field) }
}

/**
 * Stores the file, then its row: a crash between leaves bytes no row names, a smaller harm than a
 * row naming no bytes. An image is typed by its own bytes; anything else keeps the client's word,
 * which only ever reaches an attachment download.
 */
async function uploadFile(
  storage: IFileStorage,
  target: { tableId: string; field: IField; userId: string },
  file: IUploadedFile,
): Promise<IFileRef> {
  const rules = requireUploadRules(target.field)

  if (file.data.byteLength === 0) {
    throw createError({ statusCode: 400, statusMessage: 'The file is empty' })
  }
  if (file.data.byteLength > rules.maxBytes) {
    throw createError({ statusCode: 413, statusMessage: 'File too large' })
  }

  const imageType = findImageType(file.data)
  if (rules.isImageOnly && !imageType) {
    throw createError({ statusCode: 400, statusMessage: 'Upload a PNG, JPEG, GIF or WebP image' })
  }

  const storageKey = await storage.put(file.data)
  const row = await prisma.fileAsset.create({
    data: {
      tableId: target.tableId,
      fieldId: target.field.id,
      name: toDisplayName(file.name),
      mimeType: imageType ?? (file.mimeType || 'application/octet-stream'),
      size: file.data.byteLength,
      storageKey,
      createdById: target.userId,
    },
    select: fileRefSelect,
  })

  return toFileRef(row)
}

export interface IFileDownload extends IFileRef {
  isInline: boolean
  stream: Readable
}

/**
 * A file of this table under a field the caller sees, and either held by a record they read or
 * not yet attached and their own upload. Anything else is a 404, as if it did not exist.
 */
async function getFileDownload(
  storage: IFileStorage,
  tableId: string,
  fields: IField[],
  fileId: string,
  reader: { readScope: TRecordScope; userId: string },
): Promise<IFileDownload> {
  const row = await prisma.fileAsset.findFirst({
    where: { id: fileId, tableId },
    select: fileDownloadSelect,
  })
  const field = fields.find((candidate) => candidate.id === row?.fieldId)

  if (!row || !field || !isFileReference(field)) {
    throw createError({ statusCode: 404, statusMessage: fileErrors.notFound })
  }

  // An uploader always reads their own upload, so only someone else's file costs the record scan
  if (row.createdById !== reader.userId) {
    const [{ isReferenced } = { isReferenced: false }] = await prisma.$queryRaw<
      { isReferenced: boolean }[]
    >(buildFileReferenceExists(tableId, field.key, fileId, reader))

    if (!isReferenced) throw createError({ statusCode: 404, statusMessage: fileErrors.notFound })
  }

  const stream = await storage.openRead(row.storageKey)
  if (!stream) throw createError({ statusCode: 404, statusMessage: fileErrors.notFound })

  return {
    ...toFileRef(row),
    isInline: UPLOAD_BY_TYPE[field.type]?.isImageOnly === true,
    stream,
  }
}

/**
 * A file attached anew must be this table's, uploaded to this field by the caller themself:
 * another's file cannot be claimed by its id. One already stored stays, whoever uploaded it.
 */
async function assertFileReferences(
  tableId: string,
  fields: IField[],
  data: TRecordData,
  userId: string,
  findStoredData: () => Promise<TRecordData | null> = async () => null,
): Promise<void> {
  const attached = fields
    .filter(isFileReference)
    .map((field) => ({ field, ids: toReferenceIds(data[field.key]) }))
    .filter(({ ids }) => ids.length > 0)
  if (attached.length === 0) return

  const rows = await prisma.fileAsset.findMany({
    where: { id: { in: attached.flatMap(({ ids }) => ids) }, tableId },
    select: { id: true, fieldId: true, createdById: true },
  })
  const rowById = new Map(rows.map((row) => [row.id, row]))

  for (const { field, ids } of attached) {
    for (const id of ids) {
      const row = rowById.get(id)
      if (row && row.fieldId === field.id && row.createdById === userId) continue
      if (isStoredReference(await findStoredData(), field, id)) continue

      throw createError({
        statusCode: 400,
        statusMessage: `${field.name}: upload the file to this field first`,
      })
    }
  }
}

/** The files every visible file field on the page holds, in one query, scoped to the table. */
async function resolveReferencedFiles(
  tableId: string,
  fields: IField[],
  records: readonly IRecord[],
): Promise<Record<string, IFileRef>> {
  const ids = new Set(
    fields
      .filter(isFileReference)
      .flatMap((field) =>
        records.flatMap((record) => toReferenceIds(readFieldValue(record, field))),
      ),
  )
  if (ids.size === 0) return {}

  const rows = await prisma.fileAsset.findMany({
    where: { id: { in: [...ids] }, tableId },
    select: fileRefSelect,
  })

  return Object.fromEntries(rows.map((row) => [row.id, toFileRef(row)]))
}

/**
 * One batch: the rows first, then their bytes — a failed removal leaves bytes no row names, the
 * smaller harm, as an upload does. Every key is tried; the first failure is rethrown for the log.
 */
async function reapBatch(storage: IFileStorage, cutoff: Date): Promise<number> {
  const reaped = await prisma.$queryRaw<{ id: string; storageKey: string }[]>(
    buildReapFilesDelete(cutoff),
  )

  let failure: unknown
  for (const file of reaped) {
    await storage.remove(file.storageKey).catch((error: unknown) => {
      failure ??= error
    })
  }
  if (failure !== undefined) throw failure

  return reaped.length
}

/**
 * Removes what nothing will reach, batch after batch until one comes back short — a deleted
 * table's thousands of files go in one pass, not one batch an hour. Returns how many went.
 */
async function reapFiles(storage: IFileStorage, now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - FILE_PENDING_TTL_MS)
  let total = 0

  for (;;) {
    const count = await reapBatch(storage, cutoff)
    total += count
    if (count < REAP_BATCH_SIZE) return total
  }
}

export const FileService = {
  requireUploadField,
  uploadFile,
  getFileDownload,
  assertFileReferences,
  resolveReferencedFiles,
  reapFiles,
}
