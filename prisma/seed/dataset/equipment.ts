import { rowsFrom } from '~~/prisma/seed/dataset/types'
import type { ISeedField, ISeedTable } from '~~/prisma/seed/dataset/types'

const FIELDS: ISeedField[] = [
  { name: 'Item', type: 'TEXT', required: true },
  {
    name: 'Category',
    type: 'SELECT',
    choices: [
      { value: 'Laptop', color: 'blue' },
      { value: 'Display', color: 'teal' },
      { value: 'Phone', color: 'purple' },
      { value: 'Furniture', color: 'orange' },
      { value: 'Other', color: 'gray' },
    ],
  },
  { name: 'Purchased', type: 'DATE' },
  { name: 'Cost', type: 'NUMBER', numberFormat: 'currency', currency: 'EUR' },
  { name: 'Assigned to', type: 'RELATION', target: 'people', labelField: 'Full name' },
  { name: 'Warranty until', type: 'DATE', datePrecision: 'month' },
  { name: 'In service', type: 'BOOLEAN', canBeUnset: true },
  { name: 'Last serviced', type: 'DATETIME' },
  { name: 'Return by', type: 'TIME' },
  { name: 'Asset tag', type: 'BARCODE', barcodeFormat: 'code128' },
  { name: 'Specs', type: 'JSON' },
  { name: 'Manuals', type: 'FILE', multiple: true },
  { name: 'Photo', type: 'IMAGE' },
]

const SPECS = JSON.stringify(
  { model: 'DesignJet T850', widthMm: 914, inks: ['C', 'M', 'Y', 'K'], network: true },
  null,
  2,
)

// prettier-ignore
export const EQUIPMENT: ISeedTable = {
  key: 'equipment',
  name: 'Office equipment',
  fields: FIELDS,
  records: rowsFrom(FIELDS, [
    // ref, item, category, purchased, cost, assigned to, warranty until, in service, last serviced, return by, asset tag, specs, manuals, photo
    ['equipment:studio-plotter', 'Large-format plotter', 'Other', '2024-10-02', 3480.75, 'people:oscar', '2026-10-01', null, '2026-09-14T10:30', '17:00', 'FB-PLT-0042', SPECS, [], null],
  ]),
}
