import type { ISelectOption } from '~/types/select'
import type { IField } from '#shared/types/field'
import { canLabelRecords } from '#shared/utils/record-label'

/**
 * A «Title» select's value for the automatic choice: not `''`, which a select reads as nothing
 * chosen, and outside the field key pattern, so no field can claim it.
 */
export const AUTO_TITLE_KEY = '-'

/** Automatic first, naming the field it stands for now, then every field that can name records. */
export function buildTitleOptions(
  fields: readonly IField[],
  automaticField: IField | undefined,
): ISelectOption[] {
  return [
    { value: AUTO_TITLE_KEY, label: `Automatic (${automaticField?.name ?? 'none'})` },
    ...fields.filter(canLabelRecords).map((field) => ({ value: field.key, label: field.name })),
  ]
}

/** The select's value for a title choice: the field's key, or Automatic for none. */
export function toTitleSelectValue(chosenField: IField | undefined): string {
  return chosenField?.key ?? AUTO_TITLE_KEY
}

/** The stored title key for a select value: `null` for Automatic. */
export function toTitleFieldKey(value: string): string | null {
  return value === AUTO_TITLE_KEY ? null : value
}
