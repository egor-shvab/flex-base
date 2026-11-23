import { describe, expect, it } from 'vitest'
import { isStoredReference, toReferenceIds } from '#shared/utils/reference-ids'

describe('toReferenceIds', () => {
  it('reads one id or a list of them', () => {
    expect(toReferenceIds('rec_1')).toEqual(['rec_1'])
    expect(toReferenceIds(['rec_1', 'rec_2'])).toEqual(['rec_1', 'rec_2'])
  })

  it('reads a blank, a null or a non-string entry as no id', () => {
    expect(toReferenceIds(null)).toEqual([])
    expect(toReferenceIds('')).toEqual([])
    expect(toReferenceIds(['rec_1', '', 4, null])).toEqual(['rec_1'])
  })
})

describe('isStoredReference', () => {
  it('finds an id the stored value holds, alone or in a list', () => {
    expect(isStoredReference({ lead: 'usr_1' }, { key: 'lead' }, 'usr_1')).toBe(true)
    expect(isStoredReference({ files: ['fil_1', 'fil_2'] }, { key: 'files' }, 'fil_2')).toBe(true)
  })

  it('finds nothing in another key, another id, or no stored data', () => {
    expect(isStoredReference({ lead: 'usr_1' }, { key: 'owner' }, 'usr_1')).toBe(false)
    expect(isStoredReference({ lead: 'usr_1' }, { key: 'lead' }, 'usr_2')).toBe(false)
    expect(isStoredReference(null, { key: 'lead' }, 'usr_1')).toBe(false)
  })
})
