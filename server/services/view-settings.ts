import { createError } from 'h3'
import { prisma } from '#server/db/prisma'
import { isForeignKeyViolation } from '#server/db/prisma-errors'
import {
  toJsonViewConfig,
  toSharedViewSettings,
  viewSettingsSelect,
} from '#server/db/view-settings'
import { buildTableNotFoundError } from '#server/utils/table-access'
import {
  CALENDAR_RECORD_COLUMN_KEYS,
  DEFAULT_TABLE_VIEW_SETTINGS,
} from '#shared/constants/table-view'
import { canColourRecords, canDateRecords, canGroupRecords } from '#shared/field-types/table-view'
import type { IField } from '#shared/types/field'
import type { ITableViewSettings } from '#shared/types/view-settings'

interface IViewSettingsOwner {
  workspaceId: string
  memberId: string
  tableId: string
}

const CALENDAR_RECORD_COLUMNS: readonly string[] = CALENDAR_RECORD_COLUMN_KEYS

function isFieldKeyEligible(
  key: string,
  fields: readonly IField[],
  isEligible: (field: IField) => boolean,
): boolean {
  const field = fields.find((candidate) => candidate.key === key)
  return field !== undefined && isEligible(field)
}

function isCalendarKeyEligible(key: string, fields: readonly IField[]): boolean {
  return CALENDAR_RECORD_COLUMNS.includes(key) || isFieldKeyEligible(key, fields, canDateRecords)
}

function toEligibleKey(key: string | null, isEligible: (key: string) => boolean): string | null {
  return key !== null && isEligible(key) ? key : null
}

/**
 * Judged on every read, against the fields the caller sees now: a key stored earlier may name a
 * field since deleted, hidden by their role, widened to a list, narrowed in precision, or a new
 * field of another type that took the freed key. Hidden board columns go with their field.
 */
function toEligibleViewSettings(
  settings: ITableViewSettings,
  fields: readonly IField[],
): ITableViewSettings {
  const boardFieldKey = toEligibleKey(settings.board.fieldKey, (key) =>
    isFieldKeyEligible(key, fields, canGroupRecords),
  )

  return {
    view: settings.view,
    calendar: {
      fieldKey: toEligibleKey(settings.calendar.fieldKey, (key) =>
        isCalendarKeyEligible(key, fields),
      ),
      colourFieldKey: toEligibleKey(settings.calendar.colourFieldKey, (key) =>
        isFieldKeyEligible(key, fields, canColourRecords),
      ),
    },
    board: {
      fieldKey: boardFieldKey,
      hiddenColumns: boardFieldKey === null ? [] : settings.board.hiddenColumns,
    },
  }
}

/**
 * A field the caller's role hides is refused like one that does not exist, so the answer reveals
 * nothing. Hidden columns are not checked against the choices: renaming a choice must not make the
 * next write fail.
 */
function assertEligibleViewSettings(settings: ITableViewSettings, fields: readonly IField[]) {
  const { calendar, board } = settings

  if (calendar.fieldKey !== null && !isCalendarKeyEligible(calendar.fieldKey, fields)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'The calendar cannot date records by that field',
    })
  }
  if (
    calendar.colourFieldKey !== null &&
    !isFieldKeyEligible(calendar.colourFieldKey, fields, canColourRecords)
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'The calendar cannot colour records by that field',
    })
  }
  if (board.fieldKey !== null && !isFieldKeyEligible(board.fieldKey, fields, canGroupRecords)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'The board cannot group records by that field',
    })
  }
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

async function putViewSettings(
  { workspaceId, memberId, tableId }: IViewSettingsOwner,
  settings: ITableViewSettings,
  fields: readonly IField[],
): Promise<ITableViewSettings> {
  assertEligibleViewSettings(settings, fields)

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
  putViewSettings,
}
