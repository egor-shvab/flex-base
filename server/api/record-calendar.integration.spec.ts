import { beforeEach, describe, expect, it } from 'vitest'
import calendarGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/records/calendar.get'
import { prisma } from '#server/db/prisma'
import { RECORD_COUNT_CAP } from '#shared/constants/record'
import type { IRecordCalendar, TRecordData } from '#shared/types/record'
import { testEvent } from '~~/test/integration/event'
import {
  addMember,
  createField,
  createRecord,
  createTable,
  createUser,
  setTableAccess,
  type TSeededUser,
} from '~~/test/integration/seed'
import { buildTableAccess } from '~~/test/membership'

let ada: TSeededUser
let bo: TSeededUser
let table: Awaited<ReturnType<typeof createTable>>

type TQuery = Record<string, string | string[]>

/** September 2026's grid: Monday 31 August to Sunday 11 October. */
const SEPTEMBER = { calendarFrom: '2026-08-31', calendarTo: '2026-10-11' }

const readCalendar = (user: TSeededUser, query: TQuery = {}) =>
  calendarGet(
    testEvent({
      user,
      params: { workspaceAddress: ada.workspace.publicId, tableAddress: String(table.number) },
      query: { calendarField: 'meeting_at', ...SEPTEMBER, ...query },
    }),
  )

const summarise = (calendar: IRecordCalendar) =>
  calendar.days.map((day) => [
    day.date,
    day.count,
    day.records.map((record) => record.data.company),
  ])

async function createMeeting(company: string, data: TRecordData, author: TSeededUser = ada) {
  const record = await createRecord(table.id, { company, ...data })
  await prisma.record.update({ where: { id: record.id }, data: { createdById: author.id } })
  return record
}

beforeEach(async () => {
  ada = await createUser()
  bo = await createUser()
  table = await createTable(ada.workspace.id, 'Meetings')
  await createField(table.id, { key: 'company', type: 'TEXT' })
  await createField(table.id, { key: 'meeting_at', type: 'DATETIME', order: 1 })
  await createField(table.id, { key: 'signed_on', type: 'DATE', order: 2 })
})

describe('the calendar', () => {
  it('puts a date and time on its own day, earliest first, the day counted in full', async () => {
    await createMeeting('Late', { meeting_at: '2026-09-06T23:59' })
    await createMeeting('Early', { meeting_at: '2026-09-06T00:00' })
    await createMeeting('Noon', { meeting_at: '2026-09-06T12:00' })
    await createMeeting('Evening', { meeting_at: '2026-09-06T18:00' })
    await createMeeting('Next day', { meeting_at: '2026-09-07T00:00' })

    const calendar = await readCalendar(ada)

    expect(summarise(calendar)).toEqual([
      ['2026-09-06', 4, ['Early', 'Noon', 'Evening']],
      ['2026-09-07', 1, ['Next day']],
    ])
    expect(calendar.monthCount).toBe(5)
  })

  it('shows the grid’s neighbouring days but counts only the month’s, the rest outside or undated', async () => {
    await createMeeting('August', { meeting_at: '2026-08-31T10:00' })
    await createMeeting('September', { meeting_at: '2026-09-15T10:00' })
    await createMeeting('October', { meeting_at: '2026-10-11T10:00' })
    await createMeeting('Next year', { meeting_at: '2027-01-05T10:00' })
    await createMeeting('Undated', {})
    await createMeeting('Blank', { meeting_at: '' })

    const calendar = await readCalendar(ada)

    expect(calendar.days.map((day) => day.date)).toEqual(['2026-08-31', '2026-09-15', '2026-10-11'])
    expect(calendar).toMatchObject({
      monthCount: 1,
      outsideCount: 3,
      outsideCapped: false,
      undatedCount: 2,
      undatedCapped: false,
    })
  })

  it('dates by Created and Updated as UTC days', async () => {
    await createRecord(
      table.id,
      { company: 'Late night' },
      { createdAt: new Date('2026-09-06T23:30:00Z'), updatedAt: new Date('2026-09-07T00:30:00Z') },
    )

    const byCreated = await readCalendar(ada, { calendarField: 'createdAt' })
    const byUpdated = await readCalendar(ada, { calendarField: 'updatedAt' })

    expect(summarise(byCreated)).toEqual([['2026-09-06', 1, ['Late night']]])
    expect(summarise(byUpdated)).toEqual([['2026-09-07', 1, ['Late night']]])
  })

  it('takes the filters and the search', async () => {
    await createMeeting('Acme', { meeting_at: '2026-09-06T10:00', signed_on: '2026-01-01' })
    await createMeeting('Globex', { meeting_at: '2026-09-06T11:00' })

    const filtered = await readCalendar(ada, { signed_on_from: '2026-01-01' })
    const searched = await readCalendar(ada, { search: 'glob' })

    expect(summarise(filtered)).toEqual([['2026-09-06', 1, ['Acme']]])
    expect(summarise(searched)).toEqual([['2026-09-06', 1, ['Globex']]])
  })

  it('shows a member who reads only their own records only those, in every count', async () => {
    await addMember(ada.workspace.id, bo.id, 'Editor')
    await setTableAccess(
      ada.workspace.id,
      'Editor',
      table.id,
      buildTableAccess({ readScope: 'OWN' }),
    )
    await createMeeting('Acme', { meeting_at: '2026-09-06T10:00' })
    await createMeeting('Acme later', { meeting_at: '2026-12-01T10:00' })
    await createMeeting('Acme undated', {})
    await createMeeting('Bo’s meeting', { meeting_at: '2026-09-06T11:00' }, bo)

    const calendar = await readCalendar(bo)

    expect(summarise(calendar)).toEqual([['2026-09-06', 1, ['Bo’s meeting']]])
    expect(calendar).toMatchObject({ monthCount: 1, outsideCount: 0, undatedCount: 0 })
  })

  it('caps the outside and undated counts as a page caps its total', async () => {
    const { recordCounter } = await prisma.table.findUniqueOrThrow({
      where: { id: table.id },
      select: { recordCounter: true },
    })
    await prisma.record.createMany({
      data: Array.from({ length: RECORD_COUNT_CAP + 1 }, (_, index) => ({
        tableId: table.id,
        number: recordCounter + index + 1,
        data: index % 2 === 0 ? {} : { meeting_at: '2027-03-01T09:00' },
        createdById: ada.id,
      })),
    })
    await prisma.record.createMany({
      data: Array.from({ length: RECORD_COUNT_CAP + 1 }, (_, index) => ({
        tableId: table.id,
        number: recordCounter + RECORD_COUNT_CAP + index + 2,
        data: index % 2 === 0 ? { meeting_at: '2027-03-01T09:00' } : {},
        createdById: ada.id,
      })),
    })

    const calendar = await readCalendar(ada)

    expect(calendar).toMatchObject({
      outsideCount: RECORD_COUNT_CAP,
      outsideCapped: true,
      undatedCount: RECORD_COUNT_CAP,
      undatedCapped: true,
    })
  })

  it('400s a window over six weeks, a field that names no day, one the role hides, or none', async () => {
    await addMember(ada.workspace.id, bo.id, 'Editor')
    const { id: roleId } = await prisma.workspaceRole.findUniqueOrThrow({
      where: { workspaceId_name: { workspaceId: ada.workspace.id, name: 'Editor' } },
      select: { id: true },
    })
    const meetingAt = await prisma.field.findFirstOrThrow({
      where: { tableId: table.id, key: 'meeting_at' },
      select: { id: true },
    })
    await prisma.roleFieldAccess.create({
      data: { workspaceId: ada.workspace.id, roleId, fieldId: meetingAt.id, access: 'HIDDEN' },
    })

    await expect(readCalendar(ada, { calendarTo: '2026-10-12' })).rejects.toMatchObject({
      statusCode: 400,
    })
    await expect(readCalendar(ada, { calendarField: 'company' })).rejects.toMatchObject({
      statusCode: 400,
    })
    await expect(readCalendar(bo)).rejects.toMatchObject({ statusCode: 400 })
    await expect(readCalendar(ada, { calendarField: '' })).rejects.toMatchObject({
      statusCode: 400,
    })
  })

  it('404s an outsider', async () => {
    await expect(readCalendar(bo)).rejects.toMatchObject({ statusCode: 404 })
  })
})
