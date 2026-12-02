import { beforeEach, describe, expect, it } from 'vitest'
import membersGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/fields/[fieldId]/members.get'
import recordsGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/records/index.get'
import recordsPost from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/records/index.post'
import recordPatch from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/records/[recordAddress].patch'
import { prisma } from '#server/db/prisma'
import { buildTableAccess } from '~~/test/membership'
import { testEvent } from '~~/test/integration/event'
import {
  addMember,
  createField,
  createTable,
  createUser,
  setTableAccess,
  type TSeededUser,
} from '~~/test/integration/seed'

let ada: TSeededUser
let bo: TSeededUser
let mallory: TSeededUser
let tableId: string
let leadFieldId: string
let addedByFieldId: string
let companyFieldId: string

const tableParams = () => ({ workspaceAddress: ada.workspace.publicId, tableAddress: tableId })

const as = (
  user: TSeededUser,
  input: Omit<NonNullable<Parameters<typeof testEvent>[0]>, 'user'> = {},
) => testEvent({ user, params: tableParams(), ...input })

const create = (user: TSeededUser, body: Record<string, unknown>) =>
  recordsPost(as(user, { method: 'POST', body: { company: 'Acme', ...body } }))

const members = (user: TSeededUser, fieldId: string, q?: string) =>
  membersGet(
    as(user, { params: { ...tableParams(), fieldId }, query: q === undefined ? {} : { q } }),
  )

beforeEach(async () => {
  ada = await createUser('ada@example.com')
  bo = await createUser('bo@example.com')
  mallory = await createUser('mallory@example.com')
  await addMember(ada.workspace.id, bo.id, 'Editor')

  const table = await createTable(ada.workspace.id, 'Deals')
  tableId = table.id
  companyFieldId = (await createField(tableId, { key: 'company', type: 'TEXT', name: 'Company' }))
    .id
  leadFieldId = (
    await createField(tableId, { key: 'lead', type: 'MEMBER', name: 'Lead', order: 1 })
  ).id
  addedByFieldId = (
    await createField(tableId, { key: 'added_by', type: 'AUTHOR', name: 'Added by', order: 2 })
  ).id
})

describe('GET /fields/:id/members', () => {
  it('offers the workspace’s members by name and nothing else of them', async () => {
    const { members: offered } = await members(ada, leadFieldId)

    expect(offered).toEqual([
      { id: ada.id, name: 'ada' },
      { id: bo.id, name: 'bo' },
    ])
  })

  it('narrows by a search of the name', async () => {
    expect((await members(ada, leadFieldId, 'B')).members).toEqual([{ id: bo.id, name: 'bo' }])
  })

  it('answers for an author field too, whose filter picks a member', async () => {
    expect((await members(ada, addedByFieldId)).members).toHaveLength(2)
  })

  it('404s for a field that names no user, and for an outsider', async () => {
    await expect(members(ada, companyFieldId)).rejects.toMatchObject({ statusCode: 404 })
    await expect(members(mallory, leadFieldId)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('404s for a field the caller’s role hides', async () => {
    const editor = await prisma.workspaceRole.findUniqueOrThrow({
      where: { workspaceId_name: { workspaceId: ada.workspace.id, name: 'Editor' } },
      select: { id: true },
    })
    await prisma.roleFieldAccess.create({
      data: {
        workspaceId: ada.workspace.id,
        roleId: editor.id,
        fieldId: leadFieldId,
        access: 'HIDDEN',
      },
    })

    await expect(members(bo, leadFieldId)).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('a member field on a record', () => {
  it('takes a current member, and the page names them', async () => {
    await create(ada, { lead: bo.id })

    const page = await recordsGet(as(ada))

    expect(page.records[0]?.data.lead).toBe(bo.id)
    expect(page.referencedUsers[bo.id]).toEqual({ id: bo.id, name: 'bo' })
  })

  it('refuses anyone outside the workspace with a 400', async () => {
    await expect(create(ada, { lead: mallory.id })).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: 'Lead: choose a member of this workspace',
    })
  })

  it('keeps a member who has left, so the record can still be saved', async () => {
    const { record } = await create(ada, { lead: bo.id })
    await prisma.workspaceMember.deleteMany({
      where: { workspaceId: ada.workspace.id, userId: bo.id },
    })

    const { record: saved } = await recordPatch(
      as(ada, {
        params: { ...tableParams(), recordAddress: String(record.number) },
        method: 'PATCH',
        body: { company: 'Renamed', lead: bo.id },
      }),
    )

    expect(saved.data).toMatchObject({ company: 'Renamed', lead: bo.id })
  })

  it('filters by the member, and resolves a filtered stranger to no name', async () => {
    await create(ada, { lead: bo.id })
    await create(ada, { company: 'Globex', lead: ada.id })

    const page = await recordsGet(as(ada, { query: { lead: bo.id } }))
    expect(page.records.map((record) => record.data.company)).toEqual(['Acme'])

    const stranger = await recordsGet(as(ada, { query: { lead: mallory.id } }))
    expect(stranger.referencedUsers[mallory.id]).toBeUndefined()
  })

  it('sorts by the member’s name', async () => {
    await prisma.user.update({ where: { id: bo.id }, data: { name: 'Aaron' } })
    await create(ada, { company: 'Zed', lead: bo.id })
    await create(ada, { company: 'Alpha', lead: ada.id })

    const page = await recordsGet(as(ada, { query: { sort: 'lead', dir: 'asc' } }))

    expect(page.records.map((record) => record.data.company)).toEqual(['Zed', 'Alpha'])
  })
})

describe('an author field', () => {
  it('shows who created the record, whatever the body sent for it', async () => {
    const { record } = await create(bo, { added_by: ada.id })

    const page = await recordsGet(as(ada))

    expect(page.records[0]?.createdById).toBe(bo.id)
    expect(page.referencedUsers[bo.id]?.name).toBe('bo')
    const stored = await prisma.record.findUniqueOrThrow({ where: { id: record.id } })
    expect(stored.data).not.toHaveProperty('added_by')
  })

  it('filters and sorts by the author', async () => {
    await prisma.user.update({ where: { id: bo.id }, data: { name: 'Aaron' } })
    await create(ada, { company: 'By Ada' })
    await create(bo, { company: 'By Bo' })

    const filtered = await recordsGet(as(ada, { query: { added_by: bo.id } }))
    expect(filtered.records.map((record) => record.data.company)).toEqual(['By Bo'])

    const sorted = await recordsGet(as(ada, { query: { sort: 'added_by', dir: 'asc' } }))
    expect(sorted.records.map((record) => record.data.company)).toEqual(['By Bo', 'By Ada'])
  })

  it('cannot widen an own-records scope: a filter on another author finds nothing', async () => {
    await create(ada, { company: 'By Ada' })
    await setTableAccess(
      ada.workspace.id,
      'Editor',
      tableId,
      buildTableAccess({ readScope: 'OWN' }),
    )

    const page = await recordsGet(as(bo, { query: { added_by: ada.id } }))

    expect(page.records).toEqual([])
  })
})
