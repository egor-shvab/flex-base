import { Prisma } from '#server/generated/prisma/client'
import type { IFileRef } from '#shared/types/file'
import type { TRecordScope } from '#shared/types/workspace'

export const fileRefSelect = {
  id: true,
  name: true,
  size: true,
  mimeType: true,
} satisfies Prisma.FileAssetSelect

export const fileDownloadSelect = {
  ...fileRefSelect,
  fieldId: true,
  storageKey: true,
  createdById: true,
} satisfies Prisma.FileAssetSelect

export type TFileRefRow = Prisma.FileAssetGetPayload<{ select: typeof fileRefSelect }>

export function toFileRef(row: TFileRefRow): IFileRef {
  return { id: row.id, name: row.name, size: row.size, mimeType: row.mimeType }
}

/**
 * Whether a record of the table the caller reads holds the file under its field's key: `@>`
 * matches the id both as a scalar and as an element of a list.
 */
export function buildFileReferenceExists(
  tableId: string,
  fieldKey: string,
  fileId: string,
  scope: { readScope: TRecordScope; userId: string },
): Prisma.Sql {
  const scopeCondition =
    scope.readScope === 'ALL'
      ? Prisma.empty
      : scope.readScope === 'OWN'
        ? Prisma.sql`AND "createdById" = ${scope.userId}`
        : Prisma.sql`AND FALSE`

  return Prisma.sql`
    SELECT EXISTS (
      SELECT 1 FROM "Record"
      WHERE "tableId" = ${tableId} ${scopeCondition}
        AND data -> ${fieldKey}::text @> to_jsonb(${fileId}::text)
    ) AS "isReferenced"
  `
}

export const REAP_BATCH_SIZE = 500

/**
 * The files nothing will ever reach: their table or field gone, or past `cutoff` with no record of
 * their table holding them under their field's key. One statement, however many records.
 */
export function buildReapableFilesQuery(cutoff: Date): Prisma.Sql {
  return Prisma.sql`
    SELECT file.id, file."storageKey" FROM "FileAsset" AS file
    LEFT JOIN "Field" AS field ON field.id = file."fieldId"
    WHERE file."tableId" IS NULL OR file."fieldId" IS NULL
      OR (file."createdAt" < ${cutoff} AND NOT EXISTS (
        SELECT 1 FROM "Record" AS record
        WHERE record."tableId" = file."tableId"
          AND record.data -> field.key @> to_jsonb(file.id)
      ))
    LIMIT ${REAP_BATCH_SIZE}
  `
}
