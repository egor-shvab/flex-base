import { shallowRef } from 'vue'
import type { TLoadStatus } from '~/types/load-status'
import type { ITableSource } from '~/types/table-source'

/**
 * A picker's options per field, each loaded once — by the first picker to mount — and failing
 * soft: a failed load is tried again by the next picker. Every request is asked of the table
 * `readSource` names; with none, nothing is asked. For use inside a setup store.
 */
export function useFieldOptionCache<TOption>(readSource: () => ITableSource | null) {
  const optionsByField = shallowRef<Record<string, TOption[]>>({})
  const optionStatusByField = shallowRef<Record<string, TLoadStatus>>({})

  function setOptionStatus(fieldId: string, status: TLoadStatus) {
    optionStatusByField.value = { ...optionStatusByField.value, [fieldId]: status }
  }

  /** The options just loaded, or `undefined` when held, loading, failed or with no table. */
  async function ensureOptions(
    fieldId: string,
    load: (source: ITableSource) => Promise<TOption[]>,
  ): Promise<TOption[] | undefined> {
    const source = readSource()
    const status = optionStatusByField.value[fieldId]
    if (source === null || status === 'loading' || status === 'ready') return undefined

    setOptionStatus(fieldId, 'loading')

    try {
      const options = await load(source)
      optionsByField.value = { ...optionsByField.value, [fieldId]: options }
      setOptionStatus(fieldId, 'ready')
      return options
    } catch {
      setOptionStatus(fieldId, 'failed')
      return undefined
    }
  }

  /** A search's options, held by no field; none with no table. */
  async function searchOptions(
    search: (source: ITableSource) => Promise<TOption[]>,
  ): Promise<TOption[]> {
    const source = readSource()
    return source === null ? [] : search(source)
  }

  function optionsFor(fieldId: string): TOption[] {
    return optionsByField.value[fieldId] ?? []
  }

  function findOptionStatus(fieldId: string): TLoadStatus {
    return optionStatusByField.value[fieldId] ?? 'idle'
  }

  function clearOptions() {
    optionsByField.value = {}
    optionStatusByField.value = {}
  }

  return {
    optionsByField,
    optionStatusByField,
    ensureOptions,
    searchOptions,
    optionsFor,
    findOptionStatus,
    clearOptions,
  }
}
