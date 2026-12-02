/** What a field's footer cell may compute, in the order its menu offers them. */
export const FIELD_AGGREGATES = ['SUM', 'AVERAGE', 'RANGE', 'FILLED', 'EMPTY', 'UNIQUE'] as const

/** Whether a value is there: the one question every value, single or a list, answers. */
export const PRESENCE_AGGREGATES = ['FILLED', 'EMPTY'] as const

/** A value that can be told apart from another — text, a choice, a person. */
export const DISTINCT_AGGREGATES = [...PRESENCE_AGGREGATES, 'UNIQUE'] as const

/** A value with an order but no arithmetic: a date, a time. */
export const MOMENT_AGGREGATES = ['RANGE', ...PRESENCE_AGGREGATES] as const

/** A number that adds up. */
export const AMOUNT_AGGREGATES = FIELD_AGGREGATES

/** A score: averaged and bounded, but a sum of scores means nothing. */
export const SCORE_AGGREGATES = ['AVERAGE', 'RANGE', ...PRESENCE_AGGREGATES] as const
