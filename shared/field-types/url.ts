import { DISTINCT_AGGREGATES } from '#shared/constants/aggregate'
import { z } from 'zod'
import { buildTextSchema, parseTextQuery, TEXT_FILTER_VALUE } from '#shared/field-types/typed-text'
import type { IFieldTypeModule } from '#shared/field-types/types'

export const URL_MAX_LENGTH = 2048

/** A stored address becomes an `href`: any other scheme — `javascript:` above all — is refused. */
export const WEB_ADDRESS_PROTOCOL = /^https?$/

export const URL_FIELD_TYPE: IFieldTypeModule<'URL'> = {
  label: 'URL',
  canBeMultiValue: false,
  canLabelRecords: true,
  calendar: null,
  board: false,
  reference: null,
  upload: null,
  computed: null,
  aggregates: DISTINCT_AGGREGATES,
  filter: TEXT_FILTER_VALUE,
  value: {
    base: () =>
      buildTextSchema(URL_MAX_LENGTH).pipe(
        z.url({
          protocol: WEB_ADDRESS_PROTOCOL,
          error: 'Enter a web address starting with http:// or https://',
        }),
      ),
    listBase: null,
    blank: () => null,
    fromQuery: parseTextQuery,
  },
  options: null,
}
