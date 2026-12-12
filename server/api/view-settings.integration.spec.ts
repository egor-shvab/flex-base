import { beforeEach, describe, expect, it } from 'vitest'
import settingsGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/view-settings.get'
import settingsPut from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/view-settings.put'
import { prisma } from '#server/db/prisma'
import { isForeignKeyViolation } from '#server/db/prisma-errors'
import { CREATED_AT_KEY } from '#shared/constants/filter'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import { NO_TABLE_ACCESS } from '#shared/constants/workspace'
import type { ITableViewSettings } from '#shared/types/view-settings'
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

const SETTINGS: ITableViewSettings = {
  view: 'BOARD',
  calendar: { fieldKey: 'signed_on', colourFieldKey: 'stage', titleFieldKey: null },
  board: {
    fieldKey: 'stage',
    hiddenColumns: ['Lost', null],
    titleFieldKey: null,
    cardFieldKeys: null,
  },
}

function params(user: TSeededUser) {
  return {
    user,
    params: { workspaceAddress: ada.workspace.publicId, tableAddress: String(table.number) },
  }
}

const read = (user: TSeededUser) => settingsGet(testEvent(params(user)))
const write = (user: TSeededUser, body: unknown) =>
  settingsPut(testEvent({ ...params(user), method: 'PUT', body }))

async function hideFromEditor(fieldId: string) {
  const { id: roleId } = await prisma.workspaceRole.findUniqueOrThrow({
    where: { workspaceId_name: { workspaceId: ada.workspace.id, name: 'Editor' } },
    select: { id: true },
  })
  await prisma.roleFieldAccess.create({
    data: { workspaceId: ada.workspace.id, roleId, fieldId, access: 'HIDDEN' },
  })
}

beforeEach(async () => {
  ada = await createUser()
  mallory = await createUser()
  table = await createTable(ada.workspace.id, 'Deals')
  await createField(table.id, { key: 'company', type: 'TEXT' })
  await createField(table.id, { key: 'signed_on', type: 'DATE', order: 1 })
  await createField(table.id, {
    key: 'stage',
    type: 'SELECT',
    order: 2,
    options: {
      choices: [
        { value: 'Won', color: 'green' },
        { value: 'Lost', color: 'red' },
      ],
    },
  })
})

describe('a member’s view settings', () => {
  it('are the defaults until they change them', async () => {
    await expect(read(ada)).resolves.toEqual({ settings: DEFAULT_TABLE_VIEW_SETTINGS })
  })

  it('survive to the next read as written, replaced whole', async () => {
    await expect(write(ada, SETTINGS)).resolves.toEqual({ settings: SETTINGS })
    await expect(read(ada)).resolves.toEqual({ settings: SETTINGS })

    const next = {
      ...SETTINGS,
      view: 'CALENDAR',
      calendar: { fieldKey: CREATED_AT_KEY, colourFieldKey: null, titleFieldKey: null },
    }
    await write(ada, next)
    await expect(read(ada)).resolves.toEqual({ settings: next })
  })

  it('are the member’s own: another member of the workspace sees none of them', async () => {
    await addMember(ada.workspace.id, mallory.id, 'Editor')
    await write(ada, SETTINGS)

    await expect(read(mallory)).resolves.toEqual({ settings: DEFAULT_TABLE_VIEW_SETTINGS })
  })

  it('are open to a member who may only read the records', async () => {
    await addMember(ada.workspace.id, mallory.id, 'Viewer')

    await expect(write(mallory, SETTINGS)).resolves.toEqual({ settings: SETTINGS })
  })

  it('read a field the role has since hidden as no field, and store it as none', async () => {
    const secret = await createField(table.id, { key: 'secret', type: 'DATE', order: 3 })
    await addMember(ada.workspace.id, mallory.id, 'Editor')
    const onSecret = {
      ...SETTINGS,
      calendar: { fieldKey: 'secret', colourFieldKey: null, titleFieldKey: null },
    }
    await write(mallory, onSecret)

    await hideFromEditor(secret.id)

    const { settings } = await read(mallory)
    expect(settings.calendar.fieldKey).toBeNull()
    const written = await write(mallory, onSecret)
    expect(written.settings.calendar.fieldKey).toBeNull()
    await expect(read(mallory)).resolves.toEqual(written)
  })

  it('keep chosen titles and card fields in order, dropping a card field the role hides', async () => {
    const secret = await createField(table.id, { key: 'secret', type: 'TEXT', order: 3 })
    await addMember(ada.workspace.id, mallory.id, 'Editor')
    const chosen = {
      ...SETTINGS,
      calendar: { ...SETTINGS.calendar, titleFieldKey: 'company' },
      board: {
        ...SETTINGS.board,
        titleFieldKey: 'company',
        cardFieldKeys: ['secret', 'signed_on', 'stage'],
      },
    }
    await expect(write(mallory, chosen)).resolves.toEqual({ settings: chosen })

    await hideFromEditor(secret.id)

    const { settings } = await read(mallory)
    expect(settings.calendar.titleFieldKey).toBe('company')
    expect(settings.board).toMatchObject({
      titleFieldKey: 'company',
      cardFieldKeys: ['signed_on', 'stage'],
    })
  })

  it('read a deleted field as no field, even when a field of another type takes its key', async () => {
    await write(ada, SETTINGS)
    await prisma.field.deleteMany({ where: { tableId: table.id, key: 'stage' } })
    await createField(table.id, { key: 'stage', type: 'TEXT', order: 2 })

    await expect(read(ada)).resolves.toEqual({
      settings: {
        view: 'BOARD',
        calendar: { fieldKey: 'signed_on', colourFieldKey: null, titleFieldKey: null },
        board: { fieldKey: null, hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null },
      },
    })
  })
})

describe('what they do not keep', () => {
  it('store a field the table does not have as none', async () => {
    const { settings } = await write(ada, {
      ...SETTINGS,
      board: {
        fieldKey: 'nope',
        hiddenColumns: ['Lost'],
        titleFieldKey: null,
        cardFieldKeys: null,
      },
    })

    expect(settings.board).toEqual({
      fieldKey: null,
      hiddenColumns: [],
      titleFieldKey: null,
      cardFieldKeys: null,
    })
  })

  it('store a field that cannot serve the mode as none', async () => {
    const { settings } = await write(ada, {
      ...SETTINGS,
      calendar: { fieldKey: 'company', colourFieldKey: null, titleFieldKey: null },
    })

    expect(settings.calendar.fieldKey).toBeNull()
  })

  it('400s on a body that is not whole settings', async () => {
    await expect(write(ada, { view: 'BOARD' })).rejects.toMatchObject({ statusCode: 400 })
  })

  it('404s a table the member’s role may not read, for every verb', async () => {
    await addMember(ada.workspace.id, mallory.id, 'Viewer')
    await setTableAccess(ada.workspace.id, 'Viewer', table.id, NO_TABLE_ACCESS)

    await expect(read(mallory)).rejects.toMatchObject({ statusCode: 404 })
    await expect(write(mallory, SETTINGS)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('404s a workspace the caller is not a member of', async () => {
    await expect(read(mallory)).rejects.toMatchObject({ statusCode: 404 })
    await expect(write(mallory, SETTINGS)).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('what removes them', () => {
  it('go with the table', async () => {
    await write(ada, SETTINGS)

    await prisma.table.delete({ where: { id: table.id } })

    expect(await prisma.tableViewSettings.count()).toBe(0)
  })

  it('go with the membership, and leave other members’ settings', async () => {
    const membership = await addMember(ada.workspace.id, mallory.id, 'Editor')
    await write(ada, SETTINGS)
    await write(mallory, SETTINGS)

    await prisma.workspaceMember.delete({ where: { id: membership.id } })

    expect(await prisma.tableViewSettings.count({ where: { tableId: table.id } })).toBe(1)
  })

  it('cannot pair a member with a table of another workspace', async () => {
    const theirs = await createTable(mallory.workspace.id, 'Theirs')
    const { id: memberId } = await prisma.workspaceMember.findUniqueOrThrow({
      where: { workspaceId_userId: { workspaceId: ada.workspace.id, userId: ada.id } },
      select: { id: true },
    })

    const error = await prisma.tableViewSettings
      .create({
        data: { workspaceId: ada.workspace.id, memberId, tableId: theirs.id, config: {} },
      })
      .catch((caught: unknown) => caught)

    expect(isForeignKeyViolation(error)).toBe(true)
  })
})
