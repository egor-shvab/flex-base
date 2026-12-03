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
