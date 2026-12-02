export const MAX_TABLE_FIELDS = 200

/** Every record request loads its table's fields, so a field's metadata is multiplied by traffic. */
export const FIELD_CHOICES_MAX = 200

export const FIELD_CHOICE_MAX_LENGTH = 100

/** ISO 4217 codes a currency NUMBER field may show; the first is the form's default. */
export const CURRENCY_CODES = [
  'USD',
  'EUR',
  'GBP',
  'RUB',
  'CNY',
  'JPY',
  'KZT',
  'UAH',
  'BYN',
  'CHF',
  'TRY',
  'INR',
] as const
