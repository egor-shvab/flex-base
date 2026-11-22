import { shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useMemberOptionsApi } from '~/api/member-options'
import { useFieldOptionCache } from '~/composables/useFieldOptionCache'
import { useRelationsStore } from '~/stores/relations'
import type { IUserRef } from '#shared/types/auth'

/** The names behind the user ids records show, and each member field's picker options. */
export const useReferencedUsersStore = defineStore('referenced-users', () => {
  const api = useMemberOptionsApi()
  const relations = useRelationsStore()

  const usersById = shallowRef<Record<string, IUserRef>>({})
  const optionCache = useFieldOptionCache<IUserRef>()
  const { optionsByField, optionStatusByField, optionsFor, findOptionStatus } = optionCache

  function cacheUsers(incoming: Record<string, IUserRef> | readonly IUserRef[]) {
    const users = Array.isArray(incoming) ? incoming : Object.values(incoming)
    if (users.length === 0) return

    usersById.value = {
      ...usersById.value,
      ...Object.fromEntries(users.map((user) => [user.id, user])),
    }
  }

  function findUser(userId: string): IUserRef | undefined {
    return usersById.value[userId]
  }

  /** Asked of the table whose page is open, as a link's options are. */
  async function ensureOptions(fieldId: string) {
    const source = relations.optionSource
    if (source === null) return

    const members = await optionCache.ensureOptions(fieldId, async () => {
      const response = await api.options(source.workspaceAddress, source.tableAddress, fieldId)
      return response.members
    })
    if (members) cacheUsers(members)
  }

  async function searchOptions(
    fieldId: string,
    term: string,
    signal: AbortSignal,
  ): Promise<IUserRef[]> {
    const source = relations.optionSource
    if (source === null) return []

    const response = await api.search(
      source.workspaceAddress,
      source.tableAddress,
      fieldId,
      term,
      signal,
    )
    cacheUsers(response.members)

    return response.members
  }

  /** On a table switch: a field's options belong to its table; names stay true across tables. */
  function clearState() {
    optionCache.clearOptions()
  }

  return {
    usersById,
    optionsByField,
    optionStatusByField,
    cacheUsers,
    findUser,
    ensureOptions,
    searchOptions,
    optionsFor,
    findOptionStatus,
    clearState,
  }
})
