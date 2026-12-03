import type { TBadgeColor } from '#shared/types/color'

export interface ISelectOption<TValue extends string = string> {
  value: TValue
  label: string
  color?: TBadgeColor
  disabled?: boolean
}

/** A segment may lead with an icon; its label still names it. */
export interface ISegmentedOption<TValue extends string = string> extends ISelectOption<TValue> {
  icon?: string
}

export type TLoadSelectOptions<TValue extends string = string> = (
  term: string,
  signal: AbortSignal,
) => Promise<ISelectOption<TValue>[]>

/** A tab of `BaseTabStrip`; `key` is its value and must be unique among the strip's tabs. */
export interface ITabStripTab {
  key: string
  label: string
  /** Shown after the label in the mono face, and read with it. */
  count?: number
  /** Draws a dot in that hue before the label; `null` a neutral dot, absent none. */
  color?: TBadgeColor | null
}
