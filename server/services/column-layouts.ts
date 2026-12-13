import { columnLayoutSelect, toJsonColumns, toSharedColumnLayout } from '#server/db/column-layouts'
import { prisma } from '#server/db/prisma'
import { isForeignKeyViolation } from '#server/db/prisma-errors'
import { buildTableNotFoundError } from '#server/utils/table-access'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { TColumnLayout } from '#shared/types/column-layout'
import type { IField } from '#shared/types/field'

interface IColumnLayoutOwner {
  workspaceId: string
  memberId: string
  tableId: string
}

function toVisibleKeys(fields: readonly IField[]): Set<string> {
  return new Set([CREATED_AT_KEY, UPDATED_AT_KEY, ...fields.map((field) => field.key)])
}

async function findStoredLayout(
  memberId: string,
  tableId: string,
): Promise<TColumnLayout | undefined> {
  const row = await prisma.tableColumnLayout.findUnique({
    where: { memberId_tableId: { memberId, tableId } },
    select: columnLayoutSelect,
  })

  return row ? toSharedColumnLayout(row) : undefined
}

/**
 * Only the columns the caller sees: an entry for a field their role hides would tell them it
 * exists.
 */
async function findColumnLayout(
  memberId: string,
  tableId: string,
  fields: readonly IField[],
): Promise<TColumnLayout | undefined> {
  const stored = await findStoredLayout(memberId, tableId)
  if (!stored) return undefined

  const visibleKeys = toVisibleKeys(fields)
  return stored.filter((entry) => visibleKeys.has(entry.key))
}

/**
 * `columns` lays out the columns the caller sees, `fields`; an entry for any other is dropped, and
 * the answer is what was kept of them. The stored entries of fields their role hides stay, after
 * these, so the layout returns with the access — and keys of fields since deleted go, checked
 * against every field of the table.
 */
async function setColumnLayout(
  { workspaceId, memberId, tableId }: IColumnLayoutOwner,
  columns: TColumnLayout,
  fields: readonly IField[],
): Promise<TColumnLayout> {
  const [tableFields, stored] = await Promise.all([
    prisma.field.findMany({ where: { tableId }, select: { key: true } }),
    findStoredLayout(memberId, tableId),
  ])
  const visibleKeys = toVisibleKeys(fields)
  const tableKeys = new Set(tableFields.map((field) => field.key))
  const kept = columns.filter((entry) => visibleKeys.has(entry.key))
  const keptHidden = (stored ?? []).filter(
    (entry) => !visibleKeys.has(entry.key) && tableKeys.has(entry.key),
  )

  const json = toJsonColumns([...kept, ...keptHidden])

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
