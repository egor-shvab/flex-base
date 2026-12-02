import { DEMO_MEMBERS } from '~~/prisma/seed/demo-team'
import { createRandom, pickFrom, pickInt, sampleFrom } from '~~/prisma/seed/random'
import { PEOPLE } from '~~/prisma/seed/dataset/people'
import { PROJECTS } from '~~/prisma/seed/dataset/projects'
import { rowsFrom } from '~~/prisma/seed/dataset/types'
import type { ISeedField, ISeedTable, TSeedRow } from '~~/prisma/seed/dataset/types'

const TASK_COUNT = 212

const FIELDS: ISeedField[] = [
  { name: 'Title', type: 'TEXT', required: true },
  { name: 'Project', type: 'RELATION', target: 'projects', labelField: 'Title' },
  { name: 'Assignee', type: 'RELATION', target: 'people', labelField: 'Full name' },
  { name: 'Blocked by', type: 'RELATION', target: 'tasks', labelField: 'Title', multiple: true },
  {
    name: 'Status',
    type: 'SELECT',
    indexed: true,
    choices: [
      { value: 'Backlog', color: 'gray' },
      { value: 'In progress', color: 'blue' },
      { value: 'In review', color: 'purple' },
      { value: 'Blocked', color: 'red' },
      { value: 'Done', color: 'green' },
    ],
  },
  {
    name: 'Priority',
    type: 'SELECT',
    choices: [
      { value: 'Low', color: 'gray' },
      { value: 'Normal', color: 'blue' },
      { value: 'High', color: 'orange' },
      { value: 'Urgent', color: 'red' },
    ],
  },
  {
    name: 'Labels',
    type: 'SELECT',
    multiple: true,
    choices: [
      { value: 'bug', color: 'red' },
      { value: 'chore', color: 'gray' },
      { value: 'design', color: 'pink' },
      { value: 'docs', color: 'blue' },
      { value: 'infra', color: 'indigo' },
      { value: 'research', color: 'purple' },
    ],
  },
  { name: 'Estimate', type: 'DURATION' },
  { name: 'Due', type: 'DATE' },
  { name: 'Done', type: 'BOOLEAN' },
  { name: 'Reviewer', type: 'MEMBER' },
  { name: 'Added by', type: 'AUTHOR' },
]

// prettier-ignore
const ACTIONS = [
  'Wire up', 'Design', 'Rebuild', 'Fix',
  'Review', 'Document', 'Migrate', 'Refactor',
  'Test', 'Spec out', 'Prototype', 'Audit',
  'Estimate', 'Chase', 'Rewrite', 'Instrument',
  'Cache', 'Localise', 'Optimise', 'Retire',
  'Draft', 'Sign off', 'Import', 'Export',
  'Debug', 'Schedule', 'Restore', 'Simplify',
]

// prettier-ignore
const SUBJECTS = [
  'the checkout flow', 'the availability calendar', 'the invoice PDF',
  'the search filters', 'the empty states', 'the onboarding emails',
  'the error pages', 'the admin table', 'the mobile navigation',
  'the date picker', 'the export job', 'the login form',
  'the password reset', 'the file uploader', 'the audit log',
  'the reporting query', 'the print stylesheet', 'the cookie banner',
  'the sitemap', 'the image pipeline', 'the staging deploy',
  'the smoke tests', 'the keyboard focus order', 'the colour tokens',
  'the changelog', 'the sample data', 'the rate limiter',
  'the webhook receiver', 'the timezone handling', 'the currency formatting',
  'the pagination controls', 'the breadcrumb trail', 'the notification badges',
  'the CSV import', 'the session cookie', 'the analytics events',
  'the contact form', 'the FAQ page', 'the pricing table',
  'the accessibility statement',
]

const STATUSES = ['Backlog', 'In progress', 'In review', 'Blocked', 'Done']
const PRIORITIES = ['Low', 'Normal', 'High', 'Urgent']
const LABELS = ['bug', 'chore', 'design', 'docs', 'infra', 'research']

// In seconds: half an hour up to three days of work
const ESTIMATES = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24].map(
  (hours) => hours * 3600,
)

const DUE_WINDOW_START = Date.UTC(2026, 5, 1)
const DUE_WINDOW_DAYS = 270
const DAY_MS = 24 * 60 * 60 * 1000

const PROJECT_REFS = PROJECTS.records.map((record) => record.ref)

/** By index, never drawn: a draw would shift every random pick after it. */
const REVIEWER_REFS = DEMO_MEMBERS.slice(0, 5).map((member) => `user:${member.email}`)

const ASSIGNEE_REFS = PEOPLE.records
  .filter((record) => record.values.Internal === true)
  .map((record) => record.ref)

function buildRows(): TSeedRow[] {
  const random = createRandom(0x5eed7a5c)
  const rows: TSeedRow[] = []
  const refs: string[] = []

  for (let index = 0; index < TASK_COUNT; index += 1) {
    const ref = `tasks:${index + 1}`
    const status = pickFrom(random, STATUSES)

    // Only an earlier task, so every link points at a record the writer has an id for
    const blockedBy =
      refs.length > 0 && random() < 0.12 ? sampleFrom(random, refs, pickInt(random, 1, 2)) : []

    const dueDay = random() < 0.55 ? pickInt(random, 0, DUE_WINDOW_DAYS) : null
    const due = dueDay === null ? null : new Date(DUE_WINDOW_START + dueDay * DAY_MS)

    rows.push([
      ref,
      `${pickFrom(random, ACTIONS)} ${pickFrom(random, SUBJECTS)}`,
      pickFrom(random, PROJECT_REFS),
      random() < 0.2 ? null : pickFrom(random, ASSIGNEE_REFS),
      blockedBy,
      status,
      pickFrom(random, PRIORITIES),
      random() < 0.35 ? [] : sampleFrom(random, LABELS, pickInt(random, 1, 3)),
      index === 42 ? 0 : random() < 0.1 ? null : pickFrom(random, ESTIMATES),
      due === null ? null : (due.toISOString().slice(0, 10) as string),
      status === 'Done',
      index % 3 === 2 ? null : (REVIEWER_REFS[index % REVIEWER_REFS.length] ?? null),
      null,
    ])

    refs.push(ref)
  }

  return rows
}

export const TASKS: ISeedTable = {
  key: 'tasks',
  name: 'Tasks',
  fields: FIELDS,
  records: rowsFrom(FIELDS, buildRows()),
}
