import { createError, getValidatedQuery } from 'h3'
import { defineFieldsHandler } from '#server/utils/handler'
import { routeParam } from '#server/utils/route'
import { MemberService } from '#server/services/members'
import { isUserReference } from '#shared/field-types/reference'
import { optionSearchQuerySchema } from '#shared/validation/option-search'
import type { IMemberOptionsResponse } from '#shared/types/api'

/** A visible field that names users, never the member list: no role and no email leaves here. */
export default defineFieldsHandler('READ', async (context): Promise<IMemberOptionsResponse> => {
  const { event, fields, membership } = context
  const fieldId = routeParam(event, 'fieldId')
  const { q } = await getValidatedQuery(event, optionSearchQuerySchema.parse)

  const field = fields.find((candidate) => candidate.id === fieldId && isUserReference(candidate))

  if (!field) {
    throw createError({ statusCode: 404, statusMessage: 'Field not found' })
  }

  return { members: await MemberService.listMemberOptions(membership.workspace.id, q) }
})
