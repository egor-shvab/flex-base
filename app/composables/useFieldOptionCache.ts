import { shallowRef } from 'vue'
import type { TLoadStatus } from '~/types/load-status'

/**
 * A picker's options per field, each loaded once — by the first picker to mount — and failing
 * soft: a failed load is tried again by the next picker. For use inside a setup store.
 */
export function useFieldOptionCache<TOption>() {
  const optionsByField = shallowRef<Record<string, TOption[]>>({})
  const optionStatusByField = shallowRef<Record<string, TLoadStatus>>({})

  function setOptionStatus(fieldId: string, status: TLoadStatus) {
    optionStatusByField.value = { ...optionStatusByField.value, [fieldId]: status }
  }

  /** The options just loaded, or `undefined` when held, loading or failed. */
  async function ensureOptions(
    fieldId: string,
    load: () => Promise<TOption[]>,
  ): Promise<TOption[] | undefined> {
    const status = optionStatusByField.value[fieldId]
    if (status === 'loading' || status === 'ready') return undefined

    setOptionStatus(fieldId, 'loading')

    try {
      const options = await load()
      optionsByField.value = { ...optionsByField.value, [fieldId]: options }
      setOptionStatus(fieldId, 'ready')
      return options
    } catch {
      setOptionStatus(fieldId, 'failed')
      return undefined
    }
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
    optionsFor,
    findOptionStatus,
    clearOptions,
  }
}
