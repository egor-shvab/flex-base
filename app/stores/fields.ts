import { shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useFieldsApi } from '~/api/fields'
import { useTablesStore } from '~/stores/tables'
import { isStaleWrite } from '~/utils/api-error'
import type { IFieldResponse } from '#shared/types/api'
import type { IField, TFieldAggregate } from '#shared/types/field'
import type { TFieldInput } from '#shared/validation/field'

export const useFieldsStore = defineStore('fields', () => {
  const api = useFieldsApi()
  const tables = useTablesStore()

  const fields = shallowRef<IField[]>([])
  /** Only a list fetch says; a field created or changed here is a schema manager's, who writes all. */
  const readOnlyFieldIds = shallowRef<ReadonlySet<string>>(new Set())

  async function fetchFields(workspaceAddress: string, tableAddress: string) {
    const response = await api.list(workspaceAddress, tableAddress)
    fields.value = response.fields
    readOnlyFieldIds.value = new Set(response.readOnlyFieldIds)
  }

  async function createField(workspaceAddress: string, tableAddress: string, input: TFieldInput) {
    const response = await api.create(workspaceAddress, tableAddress, input)
    fields.value = [...fields.value, response.field]
    tables.applyTableRow(response.table)
  }

  async function updateField(
    workspaceAddress: string,
    tableAddress: string,
    edited: Pick<IField, 'id' | 'updatedAt'>,
    input: TFieldInput,
  ) {
    let response: IFieldResponse
    try {
      response = await api.update(
        workspaceAddress,
        tableAddress,
        edited.id,
        input,
        edited.updatedAt,
      )
    } catch (error) {
      // Refreshed, so reopening the field shows the version that won
      if (isStaleWrite(error)) void fetchFields(workspaceAddress, tableAddress).catch(() => {})
      throw error
    }
    applyField(response.field)
  }

  async function setFieldAggregate(
    workspaceAddress: string,
    tableAddress: string,
    fieldId: string,
    aggregate: TFieldAggregate | null,
  ) {
    const response = await api.setAggregate(workspaceAddress, tableAddress, fieldId, aggregate)
    applyField(response.field)
  }

  function applyField(saved: IField) {
    fields.value = fields.value.map((field) => (field.id === saved.id ? saved : field))
  }

  async function deleteField(workspaceAddress: string, tableAddress: string, fieldId: string) {
    const response = await api.remove(workspaceAddress, tableAddress, fieldId)
    fields.value = fields.value.filter((field) => field.id !== fieldId)
    tables.applyTableRow(response.table)
  }

  return {
    fields,
    readOnlyFieldIds,
    fetchFields,
    createField,
    updateField,
    setFieldAggregate,
    deleteField,
  }
})
