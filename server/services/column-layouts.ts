import { columnLayoutSelect, toJsonColumns, toSharedColumnLayout } from '#server/db/column-layouts'
import { prisma } from '#server/db/prisma'
import { isForeignKeyViolation } from '#server/db/prisma-errors'
import { buildTableNotFoundError } from '#server/utils/table-access'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { TColumnLayout } from '#shared/types/column-layout'

interface IColumnLayoutOwner {
  workspaceId: string
  memberId: string
  tableId: string
}

async function findColumnLayout(memberId: string, tableId: string): Promise<TColumnLayout | null> {
  const row = await prisma.tableColumnLayout.findUnique({
    where: { memberId_tableId: { memberId, tableId } },
    select: columnLayoutSelect,
  })

  return row ? toSharedColumnLayout(row) : null
}

/**
 * Keys of fields since deleted are dropped against every field of the table, not the caller's
 * visible ones: a field their role hides keeps its entry, and the stored list stays within the cap.
 */
async function setColumnLayout(
  { workspaceId, memberId, tableId }: IColumnLayoutOwner,
  columns: TColumnLayout,
): Promise<TColumnLayout> {
  const fields = await prisma.field.findMany({ where: { tableId }, select: { key: true } })
  const knownKeys = new Set([CREATED_AT_KEY, UPDATED_AT_KEY, ...fields.map((field) => field.key)])
  const kept = columns.filter((entry) => knownKeys.has(entry.key))

  const json = toJsonColumns(kept)

  try {
    await prisma.tableColumnLayout.upsert({
      where: { memberId_tableId: { memberId, tableId } },
      create: { workspaceId, memberId, tableId, columns: json },
      update: { columns: json },
      select: { tableId: true },
    })
  } catch (error) {
    // The table was deleted after the membership check proved it
    if (isForeignKeyViolation(error)) throw buildTableNotFoundError()
    throw error
  }

  return kept
}

async function deleteColumnLayout(memberId: string, tableId: string): Promise<void> {
  await prisma.tableColumnLayout.deleteMany({ where: { memberId, tableId } })
}

export const ColumnLayoutService = {
  findColumnLayout,
  setColumnLayout,
  deleteColumnLayout,
}
