import { useFieldOptionsApi } from '~/api/field-options'
import { apiPath } from '~/api/paths'
import type { IMemberOptionsResponse } from '#shared/types/api'

export function useMemberOptionsApi() {
  return useFieldOptionsApi<IMemberOptionsResponse>(apiPath.fieldMembers)
}
