import {
  COLUMN_WIDTH_MAX,
  COLUMN_WIDTH_MIN,
  PINNED_COLUMN_KEY,
} from '#shared/constants/column-layout'
import type { TColumnLayout } from '#shared/types/column-layout'
import type { IField } from '#shared/types/field'
import { canLabelRecords } from '#shared/utils/record-label'

export interface ILayoutColumn {
  field: IField
  hidden: boolean
  width: number | null
}

/**
 * Every column but the pinned one, in the member's order. A column the layout does not name — a
 * field added since — lands after the last placed of the columns that precede it by default, so the
 * record columns stay after every field however the fields were reordered. An entry naming no
 * column here is skipped, not dropped: see `toColumnLayout`.
 */
export function buildLayoutColumns(columns: IField[], layout: TColumnLayout): ILayoutColumn[] {
  const movable = columns.filter((column) => column.key !== PINNED_COLUMN_KEY)
  const unplaced = new Map(movable.map((column) => [column.key, column]))
  const layoutColumns: ILayoutColumn[] = []

  for (const entry of layout) {
    const field = unplaced.get(entry.key)
    if (!field) continue
    unplaced.delete(entry.key)
    layoutColumns.push({ field, hidden: entry.hidden, width: entry.width })
  }

  let insertAt = 0
  for (const field of movable) {
    const index = layoutColumns.findIndex((column) => column.field.key === field.key)
    if (index !== -1) {
      insertAt = Math.max(insertAt, index + 1)
      continue
    }
    layoutColumns.splice(insertAt, 0, { field, hidden: false, width: null })
    insertAt += 1
  }

  return layoutColumns
}

/**
 * Back to the stored form. Entries for columns not shown here — a field added since the fields were
 * read — are kept; those of fields the role hides never reach the client, and the server keeps them.
 */
export function toColumnLayout(
  layoutColumns: ILayoutColumn[],
  stored: TColumnLayout,
): TColumnLayout {
  const shownKeys = new Set(layoutColumns.map((column) => column.field.key))

  return [
    ...layoutColumns.map(({ field, hidden, width }) => ({ key: field.key, hidden, width })),
    ...stored.filter((entry) => !shownKeys.has(entry.key)),
  ]
}

export function toColumnWidth(pixels: number): number {
  return Math.min(COLUMN_WIDTH_MAX, Math.max(COLUMN_WIDTH_MIN, Math.round(pixels)))
}

function updateColumn(
  layoutColumns: ILayoutColumn[],
  key: string,
  patch: Partial<Omit<ILayoutColumn, 'field'>>,
): ILayoutColumn[] {
  return layoutColumns.map((column) =>
    column.field.key === key ? { ...column, ...patch } : column,
  )
}

export function setColumnHidden(
  layoutColumns: ILayoutColumn[],
  key: string,
  hidden: boolean,
): ILayoutColumn[] {
  return updateColumn(layoutColumns, key, { hidden })
}

/** `null` returns the column to its content-sized default. */
export function setColumnWidth(
  layoutColumns: ILayoutColumn[],
  key: string,
  width: number | null,
): ILayoutColumn[] {
  return updateColumn(layoutColumns, key, { width: width === null ? null : toColumnWidth(width) })
}

export function setColumnIndex(
  layoutColumns: ILayoutColumn[],
  key: string,
  index: number,
): ILayoutColumn[] {
  const moved = layoutColumns.find((column) => column.field.key === key)
  if (!moved) return layoutColumns

  const to = Math.min(layoutColumns.length - 1, Math.max(0, index))
  const reordered = layoutColumns.filter((column) => column !== moved)
  reordered.splice(to, 0, moved)
  return reordered
}

export function isColumnLayoutDefault(layoutColumns: ILayoutColumn[], columns: IField[]): boolean {
  const defaultKeys = buildLayoutColumns(columns, []).map((column) => column.field.key)

  return (
    layoutColumns.length === defaultKeys.length &&
    layoutColumns.every(
      (column, index) =>
        !column.hidden && column.width === null && column.field.key === defaultKeys[index],
    )
  )
}

/** The fields a view shows, in the member's order, less the one the view is drawn by. */
export function toShownFields(
  layoutColumns: readonly ILayoutColumn[],
  excludedKey: string,
): IField[] {
  return layoutColumns
    .filter((column) => !column.hidden && column.field.key !== excludedKey)
    .map((column) => column.field)
}

/**
 * What names a record in a card or a chip: the first shown field that can — one that cannot (a
 * relation, a file) would put a link inside the title's link. A record column is no field of
 * `fields` and names nothing.
 */
export function findTitleField(
  shownFields: readonly IField[],
  fields: readonly IField[],
): IField | undefined {
  const fieldKeys = new Set(fields.map((field) => field.key))
  return shownFields.find((field) => fieldKeys.has(field.key) && canLabelRecords(field))
}
