import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Pinia } from 'pinia'
import { setActivePinia } from 'pinia'
import { useNuxtApp } from '#imports'
import MemberFieldCell from '~/field-types/member/MemberFieldCell.vue'
import { useReferencedUsersStore } from '~/stores/referenced-users'
import { memberField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

describe('MemberFieldCell', () => {
  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    useReferencedUsersStore().usersById = {}
  })
  afterEach(unmountAll)

  it('names the member, with initials beside the name hidden from assistive tech', async () => {
    useReferencedUsersStore().cacheUsers({ usr_anna: { id: 'usr_anna', name: 'Anna Petrova' } })

    const wrapper = await mountTracked(MemberFieldCell, {
      props: { field: memberField(), value: 'usr_anna' },
    })

    expect(wrapper.text()).toContain('Anna Petrova')
    expect(wrapper.get('.base-avatar').attributes('aria-hidden')).toBe('true')
  })

  it('says so for an id no page has named', async () => {
    const wrapper = await mountTracked(MemberFieldCell, {
      props: { field: memberField(), value: 'usr_nobody' },
    })

    expect(wrapper.text()).toBe('Unknown user')
  })
})
