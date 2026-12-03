import { describe, expect, it } from 'vitest'
import { notFilterable } from '#server/db/field-types/fragments'
import { FIELD_SQL_BY_TYPE, MULTI_SQL } from '#server/db/field-types/registry'
import { CALENDAR_BY_TYPE, FILTER_VALUE_BY_TYPE, FIELD_TYPES } from '#shared/field-types/registry'

describe('the SQL field-type registry', () => {
  it('filters and indexes for a filter exactly the types whose shared module claims one', () => {
    for (const type of FIELD_TYPES) {
      const isFiltered = FILTER_VALUE_BY_TYPE[type] !== null

      for (const rules of [FIELD_SQL_BY_TYPE[type], MULTI_SQL[type]]) {
        if (!rules) continue
        expect({ type, isFiltered: rules.filter !== notFilterable }).toEqual({ type, isFiltered })
        if (!isFiltered)
          expect({ type, filterIndex: rules.filterIndex }).toEqual({ type, filterIndex: null })
      }
    }
  })

  it('reads a day exactly from the types whose shared module may date records, never from a list', () => {
    for (const type of FIELD_TYPES) {
      expect({ type, hasDay: FIELD_SQL_BY_TYPE[type].dayExpr !== null }).toEqual({
        type,
        hasDay: CALENDAR_BY_TYPE[type] !== null,
      })
      expect({ type, multiDay: MULTI_SQL[type]?.dayExpr ?? null }).toEqual({ type, multiDay: null })
    }
  })
})
