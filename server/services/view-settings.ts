import { prisma } from '#server/db/prisma'
import { isForeignKeyViolation } from '#server/db/prisma-errors'
import {
  toJsonViewConfig,
  toSharedViewSettings,
  viewSettingsSelect,
} from '#server/db/view-settings'
import { buildTableNotFoundError } from '#server/utils/table-access'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'
import type { ITableViewSettings } from '#shared/types/view-settings'
import {
  findCalendarColumn,
  findColourField,
  findGroupField,
  findLabelField,
  toCardColumns,
} from '#shared/utils/table-view'

interface IViewSettingsOwner {
  workspaceId: string
  memberId: string
  tableId: string
}

/**
 * Judged against the fields the caller sees now, on every read and every write: a key may name a
 * field since deleted, hidden by their role, widened to a list, narrowed in precision, or a new
 * field of another type that took the freed key — any of them is no field, so the answer reveals
 * nothing. Hidden board columns go with their field, but are never checked against its choices:
 * renaming a choice must not drop the rest. Card fields keep their order and lose only the keys
 * that are no field; the grouping field stays, so grouping by another and back restores it.
 */
function toEligibleViewSettings(
  settings: ITableViewSettings,
  fields: readonly IField[],
): ITableViewSettings {
  const boardFieldKey = findGroupField(fields, settings.board.fieldKey)?.key ?? null

  return {
    view: settings.view,
    calendar: {
      fieldKey: findCalendarColumn(fields, settings.calendar.fieldKey)?.key ?? null,
      colourFieldKey: findColourField(fields, settings.calendar.colourFieldKey)?.key ?? null,
      titleFieldKey: findLabelField(fields, settings.calendar.titleFieldKey)?.key ?? null,
    },
    board: {
      fieldKey: boardFieldKey,
      hiddenColumns: boardFieldKey === null ? [] : settings.board.hiddenColumns,
      titleFieldKey: findLabelField(fields, settings.board.titleFieldKey)?.key ?? null,
      cardFieldKeys: toEligibleCardFieldKeys(settings.board.cardFieldKeys, fields),
    },
  }
}

function toEligibleCardFieldKeys(
  cardFieldKeys: string[] | null,
  fields: readonly IField[],
): string[] | null {
  if (cardFieldKeys === null) return null
  const columnKeys = new Set(toCardColumns(fields).map((column) => column.key))
  return cardFieldKeys.filter((key) => columnKeys.has(key))
}

/** The defaults for a member who never changed the view. */
async function getViewSettings(
  memberId: string,
  tableId: string,
  fields: readonly IField[],
): Promise<ITableViewSettings> {
  const row = await prisma.tableViewSettings.findUnique({
    where: { memberId_tableId: { memberId, tableId } },
    select: viewSettingsSelect,
  })

  return row
    ? toEligibleViewSettings(toSharedViewSettings(row), fields)
    : DEFAULT_TABLE_VIEW_SETTINGS
}

/** An ineligible field is stored as none, as a read would show it. */
async function setViewSettings(
  { workspaceId, memberId, tableId }: IViewSettingsOwner,
  input: ITableViewSettings,
  fields: readonly IField[],
): Promise<ITableViewSettings> {
  const settings = toEligibleViewSettings(input, fields)
  const config = toJsonViewConfig(settings)

  try {
    await prisma.tableViewSettings.upsert({
      where: { memberId_tableId: { memberId, tableId } },
      create: { workspaceId, memberId, tableId, view: settings.view, config },
      update: { view: settings.view, config },
      select: { tableId: true },
    })
  } catch (error) {
    // The table was deleted after the membership check proved it
    if (isForeignKeyViolation(error)) throw buildTableNotFoundError()
    throw error
  }

  return settings
}

export const ViewSettingsService = {
  getViewSettings,
  setViewSettings,
}
