import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import { setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { useNuxtApp } from '#imports'
import AppSidebar from '~/components/app/AppSidebar.vue'
import { useTablesStore } from '~/stores/tables'
import { useWorkspacesStore } from '~/stores/workspaces'
import type { IWorkspaceMembership, TWorkspacePermission } from '#shared/types/workspace'
import { mountTracked, unmountAll } from '~~/test/mount'

const WS = 'k3f9x2m8qa'

mockNuxtImport('useRoute', () => () => ({
  path: `/w/${WS}`,
  params: { workspaceAddress: WS },
  query: {},
}))

registerEndpoint(`/api/workspaces/${WS}/tables`, () => ({ tables: [] }))

function joinAs(permissions: TWorkspacePermission[]) {
  const membership: IWorkspaceMembership = {
    memberId: 'mem_1',
    isOwner: false,
    permissions,
    role: { id: 'rol_1', name: 'Clerk' },
    workspace: { id: 'wsp_1', publicId: WS, name: 'Acme', createdAt: '2026-01-01T00:00:00Z' },
  }
  useWorkspacesStore().memberships = [membership]
}

async function isAddTableOffered(): Promise<boolean> {
  const wrapper = await mountTracked(AppSidebar, { props: { rail: false } })
  return wrapper.findAll('button').some((button) => button.text() === 'Add a table')
}

describe('AppSidebar', () => {
  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    useTablesStore().tables = []
  })

  afterEach(unmountAll)

  it('offers a new table to a member who manages tables', async () => {
    joinAs(['TABLES_MANAGE'])

    expect(await isAddTableOffered()).toBe(true)
  })

  it('offers none to a member who may only work with records', async () => {
    joinAs([])

    expect(await isAddTableOffered()).toBe(false)
  })

  it('names its rail toggle for what a press does, and asks the shell to fold', async () => {
    joinAs([])

    const docked = await mountTracked(AppSidebar, { props: { rail: false } })
    const collapse = docked.findAll('button').find((button) => button.text() === 'Collapse sidebar')
    await collapse?.trigger('click')
    expect(docked.emitted('toggleRail')).toHaveLength(1)

    const folded = await mountTracked(AppSidebar, { props: { rail: true } })
    expect(folded.findAll('button').some((button) => button.text() === 'Expand sidebar')).toBe(true)
  })

  it('names each table by its monogram in the rail, kept from the accessibility tree', async () => {
    joinAs([])
    useTablesStore().tables = [
      {
        id: 'tbl_1',
        number: 1,
        name: 'Sales leads',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        _count: { fields: 2, records: 3 },
      },
    ]

    const wrapper = await mountTracked(AppSidebar, { props: { rail: true } })

    const mark = wrapper.find('.base-nav-item__mark')
    expect(mark.text()).toBe('SL')
    expect(mark.attributes('aria-hidden')).toBe('true')
  })
})
