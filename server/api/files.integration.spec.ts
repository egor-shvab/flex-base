import { readFile, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { getResponseHeader } from 'h3'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import filesPost from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/fields/[fieldId]/files.post'
import fileGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/files/[fileId].get'
import recordsGet from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/records/index.get'
import recordsPost from '#server/api/workspaces/[workspaceAddress]/tables/[tableAddress]/records/index.post'
import { prisma } from '#server/db/prisma'
import { FileService, FILE_PENDING_TTL_MS } from '#server/services/files'
import { createFileStorage, useFileStorage } from '#server/utils/file-storage'
import type { IFileRef } from '#shared/types/file'
import { buildTableAccess } from '~~/test/membership'
import { buildMultipartBody, testEvent } from '~~/test/integration/event'
import {
  addMember,
  createField,
  createTable,
  createUser,
  setTableAccess,
  type TSeededUser,
} from '~~/test/integration/seed'

const STORAGE_DIR = process.env.NUXT_FILE_STORAGE_DIR ?? ''
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])

let ada: TSeededUser
let bo: TSeededUser
let mallory: TSeededUser
let tableId: string
let attachmentsFieldId: string
let photoFieldId: string

const tableParams = () => ({ workspaceAddress: ada.workspace.publicId, tableAddress: tableId })

const upload = (
  user: TSeededUser,
  fieldId: string,
  file = { name: 'contract.pdf', type: 'application/pdf', data: Buffer.from('%PDF-1.7 hello') },
) =>
  filesPost(
    testEvent({
      user,
      params: { ...tableParams(), fieldId },
      method: 'POST',
      rawBody: buildMultipartBody('file', file),
    }),
  ) as Promise<{ file: IFileRef }>

const download = async (user: TSeededUser, fileId: string) => {
  const event = testEvent({ user, params: { ...tableParams(), fileId } })
  await fileGet(event)
  return event
}

const createRecord = (user: TSeededUser, body: Record<string, unknown>) =>
  recordsPost(testEvent({ user, params: tableParams(), method: 'POST', body }))

afterAll(async () => {
  await rm(STORAGE_DIR, { recursive: true, force: true })
})

beforeEach(async () => {
  ada = await createUser('ada@example.com')
  bo = await createUser('bo@example.com')
  mallory = await createUser('mallory@example.com')
  await addMember(ada.workspace.id, bo.id, 'Editor')

  tableId = (await createTable(ada.workspace.id, 'Deals')).id
  await createField(tableId, { key: 'company', type: 'TEXT', name: 'Company' })
  attachmentsFieldId = (
    await createField(tableId, {
      key: 'attachments',
      type: 'FILE',
      name: 'Attachments',
      order: 1,
      options: { multiple: true },
    })
  ).id
  photoFieldId = (
    await createField(tableId, { key: 'photo', type: 'IMAGE', name: 'Photo', order: 2 })
  ).id
})

describe('file storage on disk', () => {
  it('writes, reads back and removes bytes under a key it made', async () => {
    const storage = createFileStorage(STORAGE_DIR)
    const key = await storage.put(Buffer.from('bytes'))

    expect(await readFile(join(STORAGE_DIR, key), 'utf8')).toBe('bytes')

    await storage.remove(key)
    await expect(stat(join(STORAGE_DIR, key))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('refuses a key it did not make, so no path can climb out', async () => {
    await expect(createFileStorage(STORAGE_DIR).openRead('../../etc/passwd')).rejects.toThrow(
      'Malformed storage key',
    )
  })

  it('opens nothing, and says so, for a key whose bytes are gone', async () => {
    const storage = createFileStorage(STORAGE_DIR)
    const key = await storage.put(Buffer.from('bytes'))
    await storage.remove(key)

    expect(await storage.openRead(key)).toBeNull()
  })
})

describe('POST /fields/:id/files', () => {
  it('stores one file and answers with its name and size, never its key', async () => {
    const { file } = await upload(ada, attachmentsFieldId)

    expect(file).toEqual({
      id: expect.any(String),
      name: 'contract.pdf',
      size: 14,
      mimeType: 'application/pdf',
    })
    expect(file).not.toHaveProperty('storageKey')
  })

  it('takes into an image field only what its bytes prove an image', async () => {
    await expect(
      upload(ada, photoFieldId, {
        name: 'logo.svg',
        type: 'image/svg+xml',
        data: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      }),
    ).rejects.toMatchObject({ statusCode: 400 })

    const { file } = await upload(ada, photoFieldId, {
      name: 'p.jpg',
      type: 'image/jpeg',
      data: PNG,
    })
    expect(file.mimeType).toBe('image/png')
  })

  it('403s a role that may neither add nor edit records', async () => {
    await setTableAccess(ada.workspace.id, 'Editor', tableId, buildTableAccess())

    await expect(upload(bo, attachmentsFieldId)).rejects.toMatchObject({ statusCode: 403 })
  })

  it('404s an outsider, and a field that stores no file', async () => {
    await expect(upload(mallory, attachmentsFieldId)).rejects.toMatchObject({ statusCode: 404 })

    const company = await prisma.field.findFirstOrThrow({ where: { tableId, key: 'company' } })
    await expect(upload(ada, company.id)).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('attaching and downloading', () => {
  it('attaches the caller’s own upload, and the page names the file', async () => {
    const { file } = await upload(bo, attachmentsFieldId)
    await createRecord(bo, { company: 'Acme', attachments: [file.id] })

    const page = await recordsGet(testEvent({ user: ada, params: tableParams() }))

    expect(page.records[0]?.data.attachments).toEqual([file.id])
    expect(page.referencedFiles[file.id]?.name).toBe('contract.pdf')
  })

  it('refuses another member’s upload by its id', async () => {
    const { file } = await upload(ada, attachmentsFieldId)

    await expect(
      createRecord(bo, { company: 'Acme', attachments: [file.id] }),
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('serves an attached file to a reader as a download that will not be sniffed', async () => {
    const { file } = await upload(ada, attachmentsFieldId)
    await createRecord(ada, { company: 'Acme', attachments: [file.id] })

    const event = await download(bo, file.id)

    expect(getResponseHeader(event, 'content-type')).toBe('application/octet-stream')
    expect(getResponseHeader(event, 'x-content-type-options')).toBe('nosniff')
    expect(String(getResponseHeader(event, 'content-disposition'))).toBe(
      `attachment; filename="contract.pdf"; filename*=UTF-8''contract.pdf`,
    )
  })

  it('shows a checked image in place, with its own type', async () => {
    const { file } = await upload(ada, photoFieldId, {
      name: 'p.png',
      type: 'image/png',
      data: PNG,
    })
    await createRecord(ada, { company: 'Acme', photo: file.id })

    const event = await download(ada, file.id)

    expect(getResponseHeader(event, 'content-type')).toBe('image/png')
    expect(String(getResponseHeader(event, 'content-disposition'))).toMatch(/^inline; /)
  })

  it('404s a file whose bytes are gone, sending no headers for it', async () => {
    const { file } = await upload(ada, attachmentsFieldId)
    const { storageKey } = await prisma.fileAsset.findUniqueOrThrow({ where: { id: file.id } })
    await useFileStorage().remove(storageKey)

    await expect(download(ada, file.id)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('404s an unattached file to anyone but its uploader', async () => {
    const { file } = await upload(ada, attachmentsFieldId)

    await expect(download(ada, file.id)).resolves.toBeDefined()
    await expect(download(bo, file.id)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('404s a file held only by a record an own-records reader cannot read', async () => {
    const { file } = await upload(ada, attachmentsFieldId)
    await createRecord(ada, { company: 'Acme', attachments: [file.id] })
    await setTableAccess(
      ada.workspace.id,
      'Editor',
      tableId,
      buildTableAccess({ readScope: 'OWN', canCreate: true }),
    )

    await expect(download(bo, file.id)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('404s a file of a field the caller’s role hides, and an outsider', async () => {
    const { file } = await upload(ada, attachmentsFieldId)
    await createRecord(ada, { company: 'Acme', attachments: [file.id] })
    const editor = await prisma.workspaceRole.findUniqueOrThrow({
      where: { workspaceId_name: { workspaceId: ada.workspace.id, name: 'Editor' } },
      select: { id: true },
    })
    await prisma.roleFieldAccess.create({
      data: {
        workspaceId: ada.workspace.id,
        roleId: editor.id,
        fieldId: attachmentsFieldId,
        access: 'HIDDEN',
      },
    })

    await expect(download(bo, file.id)).rejects.toMatchObject({ statusCode: 404 })
    await expect(download(mallory, file.id)).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('the reaper', () => {
  const storage = () => useFileStorage()
  const later = () => new Date(Date.now() + FILE_PENDING_TTL_MS + 60_000)
  const exists = async (id: string) => (await prisma.fileAsset.count({ where: { id } })) === 1

  it('keeps an attached file, and an unattached one still within its window', async () => {
    const attached = (await upload(ada, attachmentsFieldId)).file
    await createRecord(ada, { company: 'Acme', attachments: [attached.id] })
    const pending = (await upload(ada, attachmentsFieldId)).file

    await FileService.reapFiles(storage())
    expect(await exists(pending.id)).toBe(true)

    await FileService.reapFiles(storage(), later())
    expect(await exists(attached.id)).toBe(true)
    expect(await exists(pending.id)).toBe(false)
  })

  it('removes what a deleted record, field or table left behind, bytes and row', async () => {
    const fromRecord = (await upload(ada, attachmentsFieldId)).file
    const { record } = await createRecord(ada, { company: 'Acme', attachments: [fromRecord.id] })
    await prisma.record.delete({ where: { id: record.id } })

    const fromField = (await upload(ada, photoFieldId, { name: 'p', type: 'image/png', data: PNG }))
      .file
    const fromFieldKey = (await prisma.fileAsset.findUniqueOrThrow({ where: { id: fromField.id } }))
      .storageKey
    await prisma.field.delete({ where: { id: photoFieldId } })

    const fromTable = (await upload(ada, attachmentsFieldId)).file
    await prisma.table.delete({ where: { id: tableId } })

    await FileService.reapFiles(storage(), later())

    for (const id of [fromRecord.id, fromField.id, fromTable.id]) {
      expect(await exists(id)).toBe(false)
    }
    await expect(stat(join(STORAGE_DIR, fromFieldKey))).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
