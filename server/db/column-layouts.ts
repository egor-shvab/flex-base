import type { Prisma } from '#server/generated/prisma/client'
import type { TColumnLayout } from '#shared/types/column-layout'
import { columnLayoutInputSchema } from '#shared/validation/column-layout'

export const columnLayoutSelect = { columns: true } satisfies Prisma.TableColumnLayoutSelect

/** Parsed, not cast: a stored row that no longer fits the schema is a fault, never a layout. */
export function toSharedColumnLayout(
  row: Prisma.TableColumnLayoutGetPayload<{ select: typeof columnLayoutSelect }>,
): TColumnLayout {
  return columnLayoutInputSchema.shape.columns.parse(row.columns)
}

/** A copy, not a cast: an interface lacks the index signature Prisma's JSON input asks for. */
export function toJsonColumns(columns: TColumnLayout): Prisma.InputJsonArray {
  return columns.map((entry) => ({ ...entry }))
}
