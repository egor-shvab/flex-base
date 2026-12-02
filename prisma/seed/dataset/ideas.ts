import type { ISeedField, ISeedTable } from '~~/prisma/seed/dataset/types'

const FIELDS: ISeedField[] = [
  { name: 'Title', type: 'TEXT', required: true },
  {
    name: 'Area',
    type: 'SELECT',
    choices: [
      { value: 'Service', color: 'blue' },
      { value: 'Tooling', color: 'teal' },
      { value: 'Marketing', color: 'orange' },
      { value: 'Hiring', color: 'purple' },
    ],
  },
  {
    name: 'Effort',
    type: 'SELECT',
    choices: [
      { value: 'An afternoon', color: 'green' },
      { value: 'A week', color: 'yellow' },
      { value: 'A quarter', color: 'red' },
    ],
  },
  { name: 'Sketched', type: 'DATE', datePrecision: 'month' },
  { name: 'Worth doing', type: 'BOOLEAN', canBeUnset: true },
  { name: 'Champion', type: 'MEMBER' },
  { name: 'Proposed by', type: 'AUTHOR' },
  { name: 'Reference', type: 'URL' },
  { name: 'Sketch', type: 'IMAGE' },
]

export const IDEAS: ISeedTable = {
  key: 'ideas',
  name: 'Ideas',
  fields: FIELDS,
  records: [],
}
