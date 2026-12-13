import { beforeEach, describe, expect, it } from 'vitest'
import layoutGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/column-layout.get'
import layoutPut from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/column-layout.put'
import layoutDelete from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/column-layout.delete'
import { prisma } from '#server/db/prisma'
import { isForeignKeyViolation } from '#server/db/prisma-errors'
import { NO_TABLE_ACCESS } from '#shared/constants/workspace'
import { CREATED_AT_KEY, RECORD_NUMBER_KEY } from '#shared/constants/filter'
import type { TColumnLayout } from '#shared/types/column-layout'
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
let mallory: TSeededUser
let table: Awaited<ReturnType<typeof createTable>>

const LAYOUT: TColumnLayout = [
  { key: 'company', hidden: false, width: 240 },
  { key: CREATED_AT_KEY, hidden: true, width: null },
]

function params(user: TSeededUser) {
  return {
    user,
    params: { workspaceAddress: ada.workspace.publicId, tableAddress: String(table.number) },
  }
}

const read = (user: TSeededUser) => layoutGet(testEvent(params(user)))
const write = (user: TSeededUser, columns: unknown) =>
  layoutPut(testEvent({ ...params(user), method: 'PUT', body: { columns } }))
const reset = (user: TSeededUser) => layoutDelete(testEvent({ ...params(user), method: 'DELETE' }))

beforeEach(async () => {
  ada = await createUser()
  mallory = await createUser()
  table = await createTable(ada.workspace.id, 'Deals')
  await createField(table.id, { key: 'company', type: 'TEXT' })
})

describe('a member’s column layout', () => {
  it('is empty until they change it', async () => {
    await expect(read(ada)).resolves.toEqual({ columns: [] })
  })

  it('survives to the next read as written', async () => {
    await expect(write(ada, LAYOUT)).resolves.toEqual({ columns: LAYOUT })
    await expect(read(ada)).resolves.toEqual({ columns: LAYOUT })
  })

  it('replaces the previous layout whole', async () => {
    await write(ada, LAYOUT)
    await write(ada, [{ key: 'company', hidden: true, width: null }])

    await expect(read(ada)).resolves.toEqual({
      columns: [{ key: 'company', hidden: true, width: null }],
    })
  })

  it('is the member’s own: another member of the workspace sees none of it', async () => {
    await addMember(ada.workspace.id, mallory.id, 'Editor')
    await write(ada, LAYOUT)

    await expect(read(mallory)).resolves.toEqual({ columns: [] })
    await write(mallory, [{ key: 'company', hidden: true, width: null }])
    await expect(read(ada)).resolves.toEqual({ columns: LAYOUT })
  })

  it('is open to a member who may only read the records', async () => {
    await addMember(ada.workspace.id, mallory.id, 'Viewer')

    await expect(write(mallory, LAYOUT)).resolves.toEqual({ columns: LAYOUT })
  })

  it('drops keys of fields the table does not have', async () => {
    const { columns } = await write(ada, [...LAYOUT, { key: 'nope', hidden: true, width: null }])

    expect(columns).toEqual(LAYOUT)
  })

  describe('a field the member’s role hides', () => {
    const SECRET_ENTRY = { key: 'secret', hidden: false, width: 320 }
    const COMPANY_ENTRY = { key: 'company', hidden: true, width: null }

    async function hideFromEditors(fieldId: string) {
      const { id: roleId } = await prisma.workspaceRole.findUniqueOrThrow({
        where: { workspaceId_name: { workspaceId: ada.workspace.id, name: 'Editor' } },
        select: { id: true },
      })
      await prisma.roleFieldAccess.create({
        data: { workspaceId: ada.workspace.id, roleId, fieldId, access: 'HIDDEN' },
      })
    }

    beforeEach(async () => {
      await addMember(ada.workspace.id, mallory.id, 'Editor')
    })

    it('is answered alike whether the field exists or not', async () => {
      const secret = await createField(table.id, { key: 'secret', type: 'TEXT', order: 1 })
      await hideFromEditors(secret.id)

      await expect(write(mallory, [SECRET_ENTRY])).resolves.toEqual({ columns: [] })
      await expect(write(mallory, [{ ...SECRET_ENTRY, key: 'nope' }])).resolves.toEqual({
        columns: [],
      })
      await expect(read(mallory)).resolves.toEqual({ columns: [] })
    })

    it('keeps its stored entry through writes, and returns it with the access', async () => {
      const secret = await createField(table.id, { key: 'secret', type: 'TEXT', order: 1 })
      await write(mallory, [SECRET_ENTRY, COMPANY_ENTRY])
      await hideFromEditors(secret.id)

      await expect(read(mallory)).resolves.toEqual({ columns: [COMPANY_ENTRY] })
      await write(mallory, [{ ...COMPANY_ENTRY, hidden: false }])
      await prisma.roleFieldAccess.deleteMany({ where: { fieldId: secret.id } })

      await expect(read(mallory)).resolves.toEqual({
        columns: [{ ...COMPANY_ENTRY, hidden: false }, SECRET_ENTRY],
      })
    })
  })

  it('is cleared by a reset, which also succeeds when nothing is stored', async () => {
    await expect(reset(ada)).resolves.toEqual({ ok: true })
    await write(ada, LAYOUT)

    await reset(ada)

    await expect(read(ada)).resolves.toEqual({ columns: [] })
  })
})

describe('what it refuses', () => {
  it('400s on the pinned record number', async () => {
    await expect(
      write(ada, [{ key: RECORD_NUMBER_KEY, hidden: true, width: null }]),
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('400s on a width out of range', async () => {
    await expect(write(ada, [{ key: 'company', hidden: false, width: 20 }])).rejects.toMatchObject({
      statusCode: 400,
    })
  })

  it('404s a table the member’s role may not read, for every verb', async () => {
    await addMember(ada.workspace.id, mallory.id, 'Viewer')
    await setTableAccess(ada.workspace.id, 'Viewer', table.id, NO_TABLE_ACCESS)

    await expect(read(mallory)).rejects.toMatchObject({ statusCode: 404 })
    await expect(write(mallory, LAYOUT)).rejects.toMatchObject({ statusCode: 404 })
    await expect(reset(mallory)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('404s a workspace the caller is not a member of', async () => {
    await expect(read(mallory)).rejects.toMatchObject({ statusCode: 404 })
    await expect(write(mallory, LAYOUT)).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('what removes it', () => {
  const storedCount = () => prisma.tableColumnLayout.count({ where: { tableId: table.id } })

  it('goes with the table', async () => {
    await write(ada, LAYOUT)

    await prisma.table.delete({ where: { id: table.id } })

    expect(await prisma.tableColumnLayout.count()).toBe(0)
  })

  it('goes with the membership, and leaves other members’ layouts', async () => {
    const membership = await addMember(ada.workspace.id, mallory.id, 'Editor')
    await write(ada, LAYOUT)
    await write(mallory, LAYOUT)

    await prisma.workspaceMember.delete({ where: { id: membership.id } })

    expect(await storedCount()).toBe(1)
  })

  it('cannot pair a member with a table of another workspace', async () => {
    const theirs = await createTable(mallory.workspace.id, 'Theirs')
    const { id: memberId } = await prisma.workspaceMember.findUniqueOrThrow({
      where: { workspaceId_userId: { workspaceId: ada.workspace.id, userId: ada.id } },
      select: { id: true },
    })

    const error = await prisma.tableColumnLayout
      .create({
        data: { workspaceId: ada.workspace.id, memberId, tableId: theirs.id, columns: [] },
      })
      .catch((caught: unknown) => caught)

    expect(isForeignKeyViolation(error)).toBe(true)
  })
})
