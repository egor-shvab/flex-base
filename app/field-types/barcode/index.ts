import { markRaw } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import {
  BARCODE_FORMAT_LABELS,
  BARCODE_FORMATS,
  CODE128_MAX_LENGTH,
  readBarcodeFormat,
} from '#shared/field-types/barcode'
import type { TBarcodeFormat } from '#shared/types/field'
import { blankIsNull } from '~/field-types/adapters'
import BarcodeFieldCell from '~/field-types/barcode/BarcodeFieldCell.vue'
import { summariseContains } from '~/field-types/prose'
import { TEXT_FILTER } from '~/field-types/typed-text'
import type { IAppFieldType } from '~/field-types/types'

const VALUE_HINTS: Record<TBarcodeFormat, string | undefined> = {
  qr: undefined,
  code128: `Letters, digits and keyboard symbols, up to ${CODE128_MAX_LENGTH}.`,
  ean13: '13 digits, the last one a check digit.',
}

const toFormatOption = (format: TBarcodeFormat) => ({
  value: format,
  label: BARCODE_FORMAT_LABELS[format],
})

export const BARCODE_APP_FIELD_TYPE: IAppFieldType<'BARCODE'> = {
  input: {
    component: markRaw(BaseInput),
    props: (field) => ({
      label: field.name,
      trim: true,
      hint: VALUE_HINTS[readBarcodeFormat(field)],
    }),
    ...blankIsNull,
  },
  multiInput: null,
  filter: TEXT_FILTER,
  multiFilter: null,
  cell: markRaw(BarcodeFieldCell),
  summary: summariseContains,
  multiSummary: null,
  formatAggregate: null,
  icon: 'material-symbols:qr-code-rounded',
  align: 'start',
  configSummary: (field) => BARCODE_FORMAT_LABELS[readBarcodeFormat(field)],
  configControls: [
    {
      key: 'barcodeFormat',
      component: markRaw(BaseSegmented),
      // Once saved, the stored format or a QR code, which takes any value
      props: ({ field }) => ({
        label: 'Format',
        options:
          field === undefined
            ? BARCODE_FORMATS.map(toFormatOption)
            : [readBarcodeFormat(field), 'qr' as const].map(toFormatOption),
      }),
      // A saved QR code has nowhere left to go
      isVisible: ({ field }) => field === undefined || readBarcodeFormat(field) !== 'qr',
    },
  ],
  configEditor: null,
}
