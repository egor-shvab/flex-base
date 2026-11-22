import { createError, getValidatedQuery } from 'h3'
import { defineFieldsHandler } from '#server/utils/handler'
import { toRecordActor } from '#server/utils/table-access'
import { routeParam } from '#server/utils/route'
import { RelationService } from '#server/services/relations'
import { optionSearchQuerySchema } from '#shared/validation/option-search'
import type { IRelationOptionsResponse } from '#shared/types/api'

export default defineFieldsHandler('READ', async (context): Promise<IRelationOptionsResponse> => {
  const { event, fields } = context
  const fieldId = routeParam(event, 'fieldId')
  const { q } = await getValidatedQuery(event, optionSearchQuerySchema.parse)

  const field = fields.find((candidate) => candidate.id === fieldId)

  if (!field) {
    throw createError({ statusCode: 404, statusMessage: 'Field not found' })
  }

  return { options: await RelationService.listRelationOptions(field, toRecordActor(context), q) }
})
