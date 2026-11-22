import { useFieldOptionsApi } from '~/api/field-options'
import { apiPath } from '~/api/paths'
import type { IRelationOptionsResponse } from '#shared/types/api'

export function useRelationsApi() {
  return useFieldOptionsApi<IRelationOptionsResponse>(apiPath.fieldOptions)
}
