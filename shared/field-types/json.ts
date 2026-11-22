import { buildTextSchema, TEXT_FILTER_VALUE, textFromQuery } from '#shared/field-types/text'
import type { IFieldTypeModule } from '#shared/field-types/types'

export const JSON_MAX_LENGTH = 10_000

export function isParseableJson(text: string): boolean {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

/** Stored as its text (`decisions.md` → _One value union…_): searched and filtered as text. */
export const JSON_FIELD_TYPE: IFieldTypeModule<'JSON'> = {
  label: 'JSON',
  canBeMultiValue: false,
  // A label would be a fragment of a document
  canLabelRecords: false,
  reference: null,
  upload: null,
  computed: null,
  filter: TEXT_FILTER_VALUE,
  value: {
    base: () => buildTextSchema(JSON_MAX_LENGTH).refine(isParseableJson, 'Enter valid JSON'),
    listBase: null,
    blank: () => null,
    fromQuery: textFromQuery,
  },
  options: null,
}
