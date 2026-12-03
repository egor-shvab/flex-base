import { PRESENCE_AGGREGATES } from '#shared/constants/aggregate'
import { buildTextSchema, parseTextQuery, TEXT_FILTER_VALUE } from '#shared/field-types/typed-text'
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
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: PRESENCE_AGGREGATES,
  filter: TEXT_FILTER_VALUE,
  value: {
    base: () => buildTextSchema(JSON_MAX_LENGTH).refine(isParseableJson, 'Enter valid JSON'),
    listBase: null,
    blank: () => null,
    fromQuery: parseTextQuery,
  },
  options: null,
}
