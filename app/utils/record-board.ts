import type { IBoardColumnState } from '~/stores/record-board'
import type { IBoardColumnView } from '~/types/board-column'
import { findTitleField, toShownFields, type ILayoutColumn } from '~/utils/column-layout'
import { badgeColorFor } from '#shared/field-types/select'
import type { IField } from '#shared/types/field'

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
 * already says: its title (`findTitleField`), then the next shown columns.
 */
export function buildBoardCardLayout(
  layoutColumns: readonly ILayoutColumn[],
  fields: readonly IField[],
  groupField: IField,
): IBoardCardLayout {
  const shown = toShownFields(layoutColumns, groupField.key)
  const titleField = findTitleField(shown, fields)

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
