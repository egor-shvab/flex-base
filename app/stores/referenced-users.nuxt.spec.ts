import { beforeEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { getQuery } from 'h3'
import { createPinia, setActivePinia } from 'pinia'
import { useReferencedUsersStore } from '~/stores/referenced-users'
import { useRelationsStore } from '~/stores/relations'

const WS = 'k3f9x2m8qa'
const requests: (string | undefined)[] = []

registerEndpoint(`/api/workspaces/${WS}/tables/tbl_deals/fields/fld_lead/members`, (event) => {
  const { q } = getQuery(event)
  requests.push(typeof q === 'string' ? q : undefined)

  return {
    members:
      q === 'gr'
        ? [{ id: 'usr_grace', name: 'Grace Lin' }]
        : [{ id: 'usr_anna', name: 'Anna Petrova' }],
  }
})

describe('useReferencedUsersStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    requests.length = 0
  })

  it('holds the names a page carries, by id, merging later ones in', () => {
    const store = useReferencedUsersStore()

    store.cacheUsers({ usr_anna: { id: 'usr_anna', name: 'Anna' } })
    store.cacheUsers({ usr_bo: { id: 'usr_bo', name: 'Bo' } })

    expect(store.findUser('usr_anna')?.name).toBe('Anna')
    expect(store.findUser('usr_bo')?.name).toBe('Bo')
    expect(store.findUser('usr_nobody')).toBeUndefined()
  })

  it('asks for a member field’s options only once a table is open, then once only', async () => {
    const store = useReferencedUsersStore()

    await store.ensureOptions('fld_lead')
    expect(requests).toEqual([])

    useRelationsStore().setOptionSource(WS, 'tbl_deals')
    await store.ensureOptions('fld_lead')
    await store.ensureOptions('fld_lead')

    expect(requests).toEqual([undefined])
    expect(store.optionsFor('fld_lead')).toEqual([{ id: 'usr_anna', name: 'Anna Petrova' }])
    expect(store.findUser('usr_anna')?.name).toBe('Anna Petrova')
  })

  it('searches the members, and remembers the names it found', async () => {
    const store = useReferencedUsersStore()
    useRelationsStore().setOptionSource(WS, 'tbl_deals')

    const found = await store.searchOptions('fld_lead', 'gr', new AbortController().signal)

    expect(found).toEqual([{ id: 'usr_grace', name: 'Grace Lin' }])
    expect(requests).toEqual(['gr'])
    expect(store.findUser('usr_grace')?.name).toBe('Grace Lin')
  })

  it('forgets the options on a table switch, but not the names', async () => {
    const store = useReferencedUsersStore()
    useRelationsStore().setOptionSource(WS, 'tbl_deals')
    await store.ensureOptions('fld_lead')

    store.clearState()

    expect(store.findOptionStatus('fld_lead')).toBe('idle')
    expect(store.findUser('usr_anna')?.name).toBe('Anna Petrova')
  })
})
