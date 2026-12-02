import { getValidatedQuery, type H3Event } from 'h3'
import type { IField } from '#shared/types/field'
import type { IRecordQuery } from '#shared/types/record'
import { parseRecordQueryState } from '#shared/utils/record-query'
import { buildRecordQuerySchema } from '#shared/validation/record'

/** The view a records request names — filters, search, sort, page — or a 400 with zod's details. */
export async function parseRecordQuery(event: H3Event, fields: IField[]): Promise<IRecordQuery> {
  const params = await getValidatedQuery(event, buildRecordQuerySchema(fields).parse)

  return { ...parseRecordQueryState(fields, params), pageSize: params.pageSize }
}
