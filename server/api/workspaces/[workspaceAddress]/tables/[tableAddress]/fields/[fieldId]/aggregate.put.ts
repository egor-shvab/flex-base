import { readValidatedBody } from 'h3'
import { defineTableHandler } from '#server/utils/handler'
import { routeParam } from '#server/utils/route'
import { FieldService } from '#server/services/fields'
import { fieldAggregateInputSchema } from '#shared/validation/field'
import type { IFieldResponse } from '#shared/types/api'

export default defineTableHandler(
  'TABLES_MANAGE',
  async ({ event, table }): Promise<IFieldResponse> => {
    const fieldId = routeParam(event, 'fieldId')
    const { aggregate } = await readValidatedBody(event, fieldAggregateInputSchema.parse)
    const field = await FieldService.setFieldAggregate(table.id, fieldId, aggregate)
    return { field }
  },
)
