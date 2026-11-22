import { describe, expect, it } from 'vitest'
import { toReferenceIds } from '#shared/utils/reference-ids'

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
