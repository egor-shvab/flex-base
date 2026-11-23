import { describe, expect, it } from 'vitest'
import {
  FIELD_OPTION_RULES,
  FIELD_TYPES,
  REFERENCE_BY_TYPE,
  UPLOAD_BY_TYPE,
} from '#shared/field-types/registry'

describe('the shared field-type registry', () => {
  it('lets no two types declare the same option key, which the flat body would merge away', () => {
    const owners = new Map<string, string[]>()
    for (const type of FIELD_TYPES) {
      const rules = FIELD_OPTION_RULES[type]
      if (!rules) continue
      for (const key of new Set([...Object.keys(rules.input), ...Object.keys(rules.stored)])) {
        owners.set(key, [...(owners.get(key) ?? []), type])
      }
    }

    const shared = [...owners].filter(([, types]) => types.length > 1)
    expect(shared).toEqual([])
  })

  it('gives upload rules to exactly the types that store files', () => {
    for (const type of FIELD_TYPES) {
      expect({ type, hasUpload: UPLOAD_BY_TYPE[type] !== null }).toEqual({
        type,
        hasUpload: REFERENCE_BY_TYPE[type] === 'file',
      })
    }
  })
})
