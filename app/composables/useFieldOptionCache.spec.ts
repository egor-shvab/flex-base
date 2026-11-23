import { describe, expect, it, vi } from 'vitest'
import { useFieldOptionCache } from '~/composables/useFieldOptionCache'

const SOURCE = { workspaceAddress: 'k3f9x2m8qa', tableAddress: '1' }

describe('useFieldOptionCache', () => {
  it('loads a field once and holds what came back', async () => {
    const cache = useFieldOptionCache<string>(() => SOURCE)
    const load = vi.fn(async () => ['a', 'b'])

    expect(await cache.ensureOptions('fld_1', load)).toEqual(['a', 'b'])
    expect(await cache.ensureOptions('fld_1', load)).toBeUndefined()

    expect(load).toHaveBeenCalledTimes(1)
    expect(cache.optionsFor('fld_1')).toEqual(['a', 'b'])
    expect(cache.findOptionStatus('fld_1')).toBe('ready')
  })

  it('marks a failed load, and lets the next one try again', async () => {
    const cache = useFieldOptionCache<string>(() => SOURCE)

    await cache.ensureOptions('fld_1', async () => Promise.reject(new Error('down')))
    expect(cache.findOptionStatus('fld_1')).toBe('failed')

    await cache.ensureOptions('fld_1', async () => ['a'])
    expect(cache.optionsFor('fld_1')).toEqual(['a'])
  })

  it('asks the table it names, and asks nothing with none named', async () => {
    const load = vi.fn(async () => ['a'])
    const search = vi.fn(async () => ['b'])

    const cache = useFieldOptionCache<string>(() => SOURCE)
    await cache.ensureOptions('fld_1', load)
    expect(await cache.searchOptions(search)).toEqual(['b'])
    expect(load).toHaveBeenCalledWith(SOURCE)
    expect(search).toHaveBeenCalledWith(SOURCE)

    load.mockClear()
    search.mockClear()
    const orphan = useFieldOptionCache<string>(() => null)
    expect(await orphan.ensureOptions('fld_1', load)).toBeUndefined()
    expect(await orphan.searchOptions(search)).toEqual([])
    expect(orphan.findOptionStatus('fld_1')).toBe('idle')
    expect(load).not.toHaveBeenCalled()
    expect(search).not.toHaveBeenCalled()
  })

  it('starts every field idle and empty, and clears back to that', async () => {
    const cache = useFieldOptionCache<string>(() => SOURCE)
    await cache.ensureOptions('fld_1', async () => ['a'])

    cache.clearOptions()

    expect(cache.findOptionStatus('fld_1')).toBe('idle')
    expect(cache.optionsFor('fld_1')).toEqual([])
  })
})
