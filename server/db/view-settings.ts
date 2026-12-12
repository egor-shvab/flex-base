import type { Prisma } from '#server/generated/prisma/client'
import type { ITableViewSettings } from '#shared/types/view-settings'
import { viewConfigSchema } from '#shared/validation/view-settings'

export const viewSettingsSelect = {
  view: true,
  config: true,
} satisfies Prisma.TableViewSettingsSelect

/** Parsed, not cast: a stored row that no longer fits the schema is a fault, never settings. */
export function toSharedViewSettings(
  row: Prisma.TableViewSettingsGetPayload<{ select: typeof viewSettingsSelect }>,
): ITableViewSettings {
  return { view: row.view, ...viewConfigSchema.parse(row.config) }
}

/** A copy, not a cast: an interface lacks the index signature Prisma's JSON input asks for. */
export function toJsonViewConfig({ calendar, board }: ITableViewSettings): Prisma.InputJsonObject {
  return {
    calendar: { ...calendar },
    board: {
      ...board,
      hiddenColumns: [...board.hiddenColumns],
      cardFieldKeys: board.cardFieldKeys === null ? null : [...board.cardFieldKeys],
    },
  }
}
