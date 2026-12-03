import type { IBoardColumnState } from '~/stores/record-board'
import type { IBoardColumnView } from '~/types/board-column'
import type { ILayoutColumn } from '~/utils/column-layout'
import { badgeColorFor } from '#shared/field-types/select'
import type { IField } from '#shared/types/field'
import { canLabelRecords } from '#shared/utils/record-label'

/** Fields a card shows below its title, at most. */
export const BOARD_CARD_FIELD_LIMIT = 3

/** A column's value as a key no choice can take: a choice is never empty. */
export function toBoardColumnKey(value: string | null): string {
  return value ?? ''
}

/** The column a key names: `toBoardColumnKey` reversed. */
export function toBoardColumnValue(key: string): string | null {
  return key === '' ? null : key
}

/** Each column named and coloured for `groupField`, and whether the member hid it. */
export function toBoardColumnViews(
  columns: readonly IBoardColumnState[],
  groupField: IField,
  hiddenColumns: readonly (string | null)[],
): IBoardColumnView[] {
  return columns.map(({ value, count }) => ({
    value,
    key: toBoardColumnKey(value),
    name: value ?? `No ${groupField.name}`,
    color: value === null ? null : badgeColorFor(groupField, value),
    count,
    isHidden: hiddenColumns.includes(value),
  }))
}

export interface IBoardCardLayout {
  titleField: IField | undefined
  fields: IField[]
}

/**
 * What a card shows, from the member's column layout, leaving out the grouping field the column
 * already says: the first shown field that can name a record is its title — one that cannot (a
 * relation, a file) would put a link inside the title's link — and the next shown columns follow.
 */
export function buildBoardCardLayout(
  layoutColumns: readonly ILayoutColumn[],
  fields: readonly IField[],
  groupField: IField,
): IBoardCardLayout {
  const fieldKeys = new Set(fields.map((field) => field.key))
  const shown = layoutColumns
    .filter((column) => !column.hidden && column.field.key !== groupField.key)
    .map((column) => column.field)
  const titleField = shown.find((field) => fieldKeys.has(field.key) && canLabelRecords(field))

  return {
    titleField,
    fields: shown.filter((field) => field !== titleField).slice(0, BOARD_CARD_FIELD_LIMIT),
  }
}

/** The tab a phone opens on: the first shown column holding records, else the first shown. */
export function findDefaultBoardColumn(
  views: readonly IBoardColumnView[],
): IBoardColumnView | undefined {
  return views.find((view) => view.count > 0) ?? views[0]
}
