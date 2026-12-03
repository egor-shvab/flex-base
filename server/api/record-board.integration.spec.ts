import { beforeEach, describe, expect, it } from 'vitest'
import boardGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/records/board.get'
import boardColumnGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/records/board-column.get'
import { prisma } from '#server/db/prisma'
import { BOARD_COLUMN_PAGE } from '#shared/constants/table-view'
import type { IRecordBoard } from '#shared/types/record'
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

function eventFor(user: TSeededUser, query: TQuery) {
  return testEvent({
    user,
    params: { workspaceAddress: ada.workspace.publicId, tableAddress: String(table.number) },
    query,
  })
}

const readBoard = (user: TSeededUser, query: TQuery = {}) =>
  boardGet(eventFor(user, { groupField: 'stage', ...query }))
const readColumn = (user: TSeededUser, query: TQuery) =>
  boardColumnGet(eventFor(user, { groupField: 'stage', ...query }))

const companiesOf = (records: { data: Record<string, unknown> }[]) =>
  records.map((record) => record.data.company)
const summarise = (board: IRecordBoard) =>
  board.columns.map((column) => [column.value, column.count, companiesOf(column.records)])

async function createDeal(company: string, stage: string | null, author: TSeededUser = ada) {
  const record = await createRecord(table.id, stage === null ? { company } : { company, stage })
  await prisma.record.update({ where: { id: record.id }, data: { createdById: author.id } })
  return record
}

beforeEach(async () => {
  ada = await createUser()
  bo = await createUser()
  table = await createTable(ada.workspace.id, 'Deals')
  await createField(table.id, { key: 'company', type: 'TEXT' })
  await createField(table.id, {
    key: 'stage',
    type: 'SELECT',
    order: 1,
    options: {
      choices: [
        { value: 'Lead', color: 'blue' },
        { value: 'Won', color: 'green' },
      ],
    },
  })
})

describe('the board', () => {
  it('groups records into a column per choice, an orphaned value with no value in «No»', async () => {
    await createDeal('Acme', 'Won')
    await createDeal('Globex', null)
    await createDeal('Initech', 'Dropped choice')

    const board = await readBoard(ada, { sort: 'company', dir: 'asc' })

    expect(summarise(board)).toEqual([
      [null, 2, ['Globex', 'Initech']],
      ['Lead', 0, []],
      ['Won', 1, ['Acme']],
    ])
  })

  it('holds the first page of each column in the view’s order, counting all it holds', async () => {
    for (let index = 0; index < BOARD_COLUMN_PAGE + 2; index += 1) {
      await createDeal(`Deal ${String(index).padStart(2, '0')}`, 'Won')
    }

    const board = await readBoard(ada, { sort: 'company', dir: 'asc' })
    const won = board.columns.find((column) => column.value === 'Won')!

    expect(won.count).toBe(BOARD_COLUMN_PAGE + 2)
    expect(won.records).toHaveLength(BOARD_COLUMN_PAGE)
    expect(won.records[0]!.data.company).toBe('Deal 00')
  })

  it('takes the filters, and a filter on the grouping field leaves only its columns', async () => {
    await createDeal('Acme', 'Won')
    await createDeal('Globex', 'Lead')
    await createDeal('Initech', null)

    const board = await readBoard(ada, { stage: 'Won' })

    expect(summarise(board)).toEqual([['Won', 1, ['Acme']]])
  })

  it('shows a member who reads only their own records only those, counted alone', async () => {
    await addMember(ada.workspace.id, bo.id, 'Editor')
    await setTableAccess(
      ada.workspace.id,
      'Editor',
      table.id,
      buildTableAccess({ readScope: 'OWN' }),
    )
    await createDeal('Acme', 'Won')
    await createDeal('Bo’s deal', 'Won', bo)

    const board = await readBoard(bo)

    expect(summarise(board)).toEqual([
      [null, 0, []],
      ['Lead', 0, []],
      ['Won', 1, ['Bo’s deal']],
    ])
  })

  it('400s grouping by a field that cannot group, one the role hides, or none at all', async () => {
    await addMember(ada.workspace.id, bo.id, 'Editor')
    const { id: roleId } = await prisma.workspaceRole.findUniqueOrThrow({
      where: { workspaceId_name: { workspaceId: ada.workspace.id, name: 'Editor' } },
      select: { id: true },
    })
    const stage = await prisma.field.findFirstOrThrow({
      where: { tableId: table.id, key: 'stage' },
      select: { id: true },
    })
    await prisma.roleFieldAccess.create({
      data: { workspaceId: ada.workspace.id, roleId, fieldId: stage.id, access: 'HIDDEN' },
    })

    await expect(readBoard(ada, { groupField: 'company' })).rejects.toMatchObject({
      statusCode: 400,
    })
    await expect(readBoard(bo)).rejects.toMatchObject({ statusCode: 400 })
    await expect(boardGet(eventFor(ada, {}))).rejects.toMatchObject({ statusCode: 400 })
  })

  it('404s an outsider', async () => {
    await expect(readBoard(bo)).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('a column’s next cards', () => {
  it('continue from the offset in the view’s order, «No» asked for without a value', async () => {
    for (const company of ['Acme', 'Globex', 'Initech']) await createDeal(company, 'Won')
    await createDeal('Hooli', null)
    await createDeal('Umbrella', 'Gone')

    const won = await readColumn(ada, {
      groupValue: 'Won',
      offset: '1',
      sort: 'company',
      dir: 'asc',
    })
    const none = await readColumn(ada, { offset: '0', sort: 'company', dir: 'asc' })

    expect(companiesOf(won.records)).toEqual(['Globex', 'Initech'])
    expect(companiesOf(none.records)).toEqual(['Hooli', 'Umbrella'])
  })

  it('keep to the member’s own records under an own scope', async () => {
    await addMember(ada.workspace.id, bo.id, 'Editor')
    await setTableAccess(
      ada.workspace.id,
      'Editor',
      table.id,
      buildTableAccess({ readScope: 'OWN' }),
    )
    await createDeal('Acme', 'Won')
    await createDeal('Bo’s deal', 'Won', bo)

    const won = await readColumn(bo, { groupValue: 'Won', offset: '0' })

    expect(companiesOf(won.records)).toEqual(['Bo’s deal'])
  })

  it('400s without an offset', async () => {
    await expect(readColumn(ada, { groupValue: 'Won' })).rejects.toMatchObject({ statusCode: 400 })
  })
})
