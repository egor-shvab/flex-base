import { describe, expect, it } from 'vitest'
import { mergeById } from '~/utils/by-id'

const asIs = <T>(value: T) => value

describe('mergeById', () => {
  it('merges a list or a map in by id, a later value replacing an earlier one', () => {
    const held = { a: { id: 'a', name: 'Ada' } }

    expect(mergeById(held, [{ id: 'b', name: 'Bo' }], asIs)).toEqual({
      a: { id: 'a', name: 'Ada' },
      b: { id: 'b', name: 'Bo' },
    })
    expect(mergeById(held, { a: { id: 'a', name: 'Ada L.' } }, asIs)).toEqual({
      a: { id: 'a', name: 'Ada L.' },
    })
  })

  it('stores what the entry function makes of each value', () => {
    expect(mergeById({}, [{ id: 'a' }], (value) => ({ value, source: 't1' }))).toEqual({
      a: { value: { id: 'a' }, source: 't1' },
    })
  })

  it('answers a new object when something came in, and the held one when nothing did', () => {
    const held = { a: { id: 'a' } }

    expect(mergeById(held, [], asIs)).toBe(held)
    expect(mergeById(held, {}, asIs)).toBe(held)
    expect(mergeById(held, [{ id: 'a' }], asIs)).not.toBe(held)
  })
})
