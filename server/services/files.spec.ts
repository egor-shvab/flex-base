import { Readable } from 'node:stream'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FileService, FILE_PENDING_TTL_MS } from '#server/services/files'
import { REAP_BATCH_SIZE } from '#server/db/files'
import type { IFileStorage } from '#server/utils/file-storage'
import { FILE_MAX_BYTES, IMAGE_MAX_BYTES } from '#shared/constants/file'
import { asMultiple, fileField, imageField, record, textField } from '~~/test/fixtures'
import { prismaMock, resetPrismaMock } from '~~/test/prisma-mock'

vi.mock('#server/db/prisma', async () => ({
  prisma: (await import('~~/test/prisma-mock')).prismaMock,
}))

const TABLE_ID = 'tbl_deals'
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

function storageStub(): IFileStorage & {
  put: ReturnType<typeof vi.fn>
  openRead: ReturnType<typeof vi.fn>
  remove: ReturnType<typeof vi.fn>
} {
  return {
    put: vi.fn(async () => '00000000-0000-4000-8000-000000000000'),
    openRead: vi.fn(async () => Readable.from(['bytes'])),
    remove: vi.fn(async () => {}),
  }
}

const fileRow = (overrides: object = {}) => ({
  id: 'fil_1',
  name: 'contract.pdf',
  size: 4,
  mimeType: 'application/pdf',
  ...overrides,
})

describe('FileService.uploadFile', () => {
  beforeEach(resetPrismaMock)

  const upload = (
    field = fileField(),
    data: Uint8Array = new Uint8Array(4),
    name = 'contract.pdf',
  ) => {
    const storage = storageStub()
    prismaMock.fileAsset.create.mockResolvedValue(fileRow())
    return {
      storage,
      result: FileService.uploadFile(
        storage,
        { tableId: TABLE_ID, field, userId: 'usr_1' },
        { name, mimeType: 'application/pdf', data },
      ),
    }
  }

  it('stores the bytes, then a row naming the field, the table and the uploader', async () => {
    const { storage, result } = upload()

    await expect(result).resolves.toEqual(fileRow())
    expect(storage.put).toHaveBeenCalledTimes(1)
    expect(prismaMock.fileAsset.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tableId: TABLE_ID,
          fieldId: 'fld_attachments',
          createdById: 'usr_1',
          name: 'contract.pdf',
          size: 4,
          storageKey: '00000000-0000-4000-8000-000000000000',
        }),
      }),
    )
  })

  it('keeps only the last segment of a name, without control characters', async () => {
    const { result } = upload(fileField(), new Uint8Array(1), '..\\..\\etc/pass\u0000wd')
    await result

    expect(prismaMock.fileAsset.create.mock.calls[0]?.[0].data.name).toBe('passwd')
  })

  it('refuses an empty file with a 400, storing nothing', async () => {
    const { storage, result } = upload(fileField(), new Uint8Array(0))

    await expect(result).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: 'The file is empty',
    })
    expect(storage.put).not.toHaveBeenCalled()
  })

  it('refuses a file past its field’s cap with a 413, storing nothing', async () => {
    const { storage, result } = upload(imageField(), new Uint8Array(IMAGE_MAX_BYTES + 1))

    await expect(result).rejects.toMatchObject({ statusCode: 413 })
    expect(storage.put).not.toHaveBeenCalled()
    expect(IMAGE_MAX_BYTES).toBeLessThan(FILE_MAX_BYTES)
  })

  it('takes into an image field only an image its bytes prove, typed by them', async () => {
    const refused = upload(imageField(), new Uint8Array([0x3c, 0x73, 0x76, 0x67]), 'logo.svg')
    await expect(refused.result).rejects.toMatchObject({ statusCode: 400 })
    expect(refused.storage.put).not.toHaveBeenCalled()

    resetPrismaMock()
    const accepted = upload(imageField(), PNG, 'photo.jpg')
    await accepted.result
    expect(prismaMock.fileAsset.create.mock.calls[0]?.[0].data.mimeType).toBe('image/png')
  })

  it('404s for a field that stores no file', async () => {
    await expect(upload(textField()).result).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('FileService.requireUploadField', () => {
  it('finds a writable file field with its rules', () => {
    const field = imageField()

    expect(FileService.requireUploadField([textField(), field], field.id)).toEqual({
      field,
      rules: { maxBytes: IMAGE_MAX_BYTES, isImageOnly: true },
    })
  })

  it('404s for a field not among the writable ones, or one that stores no file', () => {
    const text = textField()

    expect(() => FileService.requireUploadField([fileField()], 'fld_other')).toThrow(
      expect.objectContaining({ statusCode: 404 }),
    )
    expect(() => FileService.requireUploadField([text], text.id)).toThrow(
      expect.objectContaining({ statusCode: 404 }),
    )
  })
})

describe('FileService.assertFileReferences', () => {
  beforeEach(resetPrismaMock)

  const attachments = fileField('attachments', { name: 'Attachments' })

  it('lets the caller attach their own upload to this field', async () => {
    prismaMock.fileAsset.findMany.mockResolvedValue([
      { id: 'fil_1', fieldId: 'fld_attachments', createdById: 'usr_1' },
    ])

    await expect(
      FileService.assertFileReferences(TABLE_ID, [attachments], { attachments: 'fil_1' }, 'usr_1'),
    ).resolves.toBeUndefined()
    expect(prismaMock.fileAsset.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['fil_1'] }, tableId: TABLE_ID },
      select: { id: true, fieldId: true, createdById: true },
    })
  })

  it.each([
    ['someone else’s upload', { id: 'fil_1', fieldId: 'fld_attachments', createdById: 'usr_2' }],
    ['another field’s upload', { id: 'fil_1', fieldId: 'fld_other', createdById: 'usr_1' }],
  ])('refuses %s with a 400', async (_label, row) => {
    prismaMock.fileAsset.findMany.mockResolvedValue([row])

    await expect(
      FileService.assertFileReferences(TABLE_ID, [attachments], { attachments: 'fil_1' }, 'usr_1'),
    ).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: 'Attachments: upload the file to this field first',
    })
  })

  it('keeps a file the record already holds, whoever uploaded it', async () => {
    prismaMock.fileAsset.findMany.mockResolvedValue([
      { id: 'fil_1', fieldId: 'fld_attachments', createdById: 'usr_2' },
    ])

    await expect(
      FileService.assertFileReferences(
        TABLE_ID,
        [asMultiple(attachments)],
        { attachments: ['fil_1'] },
        'usr_1',
        async () => ({ attachments: ['fil_1'] }),
      ),
    ).resolves.toBeUndefined()
  })

  it('asks nothing for a write that attaches no file', async () => {
    await FileService.assertFileReferences(TABLE_ID, [attachments], { attachments: null }, 'usr_1')

    expect(prismaMock.fileAsset.findMany).not.toHaveBeenCalled()
  })
})

describe('FileService.resolveReferencedFiles', () => {
  beforeEach(resetPrismaMock)

  it('reads every file the page shows in one query, within the table', async () => {
    prismaMock.fileAsset.findMany.mockResolvedValue([fileRow()])

    const files = await FileService.resolveReferencedFiles(
      TABLE_ID,
      [asMultiple(fileField()), imageField()],
      [record({ data: { attachments: ['fil_1', 'fil_2'], photo: 'fil_3' } })],
    )

    expect(files).toEqual({ fil_1: fileRow() })
    expect(prismaMock.fileAsset.findMany).toHaveBeenCalledTimes(1)
    const where = prismaMock.fileAsset.findMany.mock.calls[0]?.[0].where
    expect(where.tableId).toBe(TABLE_ID)
    expect(new Set(where.id.in)).toEqual(new Set(['fil_1', 'fil_2', 'fil_3']))
  })

  it('asks nothing where no file is shown', async () => {
    expect(await FileService.resolveReferencedFiles(TABLE_ID, [fileField()], [record()])).toEqual(
      {},
    )
    expect(prismaMock.fileAsset.findMany).not.toHaveBeenCalled()
  })
})

describe('FileService.getFileDownload', () => {
  beforeEach(resetPrismaMock)

  const reader = { readScope: 'ALL' as const, userId: 'usr_1' }
  const stored = (overrides: object = {}) =>
    fileRow({ fieldId: 'fld_attachments', storageKey: 'key', createdById: 'usr_2', ...overrides })

  it('serves a file a readable record holds, as an attachment', async () => {
    prismaMock.fileAsset.findFirst.mockResolvedValue(stored())
    prismaMock.$queryRaw.mockResolvedValue([{ isReferenced: true }])

    await expect(
      FileService.getFileDownload(storageStub(), TABLE_ID, [fileField()], 'fil_1', reader),
    ).resolves.toMatchObject({ id: 'fil_1', isInline: false, stream: expect.any(Readable) })
  })

  it('shows an image field’s file inline', async () => {
    prismaMock.fileAsset.findFirst.mockResolvedValue(stored({ fieldId: 'fld_photo' }))
    prismaMock.$queryRaw.mockResolvedValue([{ isReferenced: true }])

    await expect(
      FileService.getFileDownload(storageStub(), TABLE_ID, [imageField()], 'fil_1', reader),
    ).resolves.toMatchObject({ isInline: true })
  })

  it('404s for another table’s file, or a field the caller does not see', async () => {
    prismaMock.fileAsset.findFirst.mockResolvedValue(null)
    await expect(
      FileService.getFileDownload(storageStub(), TABLE_ID, [fileField()], 'fil_1', reader),
    ).rejects.toMatchObject({ statusCode: 404 })

    prismaMock.fileAsset.findFirst.mockResolvedValue(stored())
    await expect(
      FileService.getFileDownload(storageStub(), TABLE_ID, [textField()], 'fil_1', reader),
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('404s, before anything is sent, for a file whose bytes are gone', async () => {
    prismaMock.fileAsset.findFirst.mockResolvedValue(stored())
    prismaMock.$queryRaw.mockResolvedValue([{ isReferenced: true }])
    const storage = storageStub()
    storage.openRead.mockResolvedValue(null)

    await expect(
      FileService.getFileDownload(storage, TABLE_ID, [fileField()], 'fil_1', reader),
    ).rejects.toMatchObject({ statusCode: 404 })
    expect(storage.openRead).toHaveBeenCalledWith('key')
  })

  it('serves an unattached file to its uploader alone, scanning no records for them', async () => {
    prismaMock.$queryRaw.mockResolvedValue([{ isReferenced: false }])

    prismaMock.fileAsset.findFirst.mockResolvedValue(stored({ createdById: 'usr_1' }))
    await expect(
      FileService.getFileDownload(storageStub(), TABLE_ID, [fileField()], 'fil_1', reader),
    ).resolves.toMatchObject({ id: 'fil_1' })
    expect(prismaMock.$queryRaw).not.toHaveBeenCalled()

    prismaMock.fileAsset.findFirst.mockResolvedValue(stored())
    await expect(
      FileService.getFileDownload(storageStub(), TABLE_ID, [fileField()], 'fil_1', reader),
    ).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('FileService.reapFiles', () => {
  beforeEach(resetPrismaMock)

  it('deletes the rows past the pending window in one statement, then their bytes', async () => {
    const storage = storageStub()
    prismaMock.$queryRaw.mockResolvedValue([
      { id: 'fil_1', storageKey: 'k1' },
      { id: 'fil_2', storageKey: 'k2' },
    ])
    const now = new Date('2026-11-22T12:00:00.000Z')

    expect(await FileService.reapFiles(storage, now)).toBe(2)

    expect(storage.remove.mock.calls).toEqual([['k1'], ['k2']])
    expect(prismaMock.$queryRaw.mock.calls[0]?.[0].sql).toMatch(/^\s*DELETE FROM "FileAsset"/)
    expect(prismaMock.$queryRaw.mock.calls[0]?.[0].values).toContainEqual(
      new Date(now.getTime() - FILE_PENDING_TTL_MS),
    )
  })

  it('goes on batch after batch while each comes back full', async () => {
    const storage = storageStub()
    const batch = (size: number, offset: number) =>
      Array.from({ length: size }, (_, index) => ({
        id: `fil_${offset + index}`,
        storageKey: `k${offset + index}`,
      }))
    prismaMock.$queryRaw
      .mockResolvedValueOnce(batch(REAP_BATCH_SIZE, 0))
      .mockResolvedValueOnce(batch(3, REAP_BATCH_SIZE))

    expect(await FileService.reapFiles(storage)).toBe(REAP_BATCH_SIZE + 3)
    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(2)
  })

  it('tries every key of a batch, then reports the first removal that failed', async () => {
    const storage = storageStub()
    storage.remove.mockRejectedValueOnce(new Error('disk'))
    prismaMock.$queryRaw.mockResolvedValue([
      { id: 'fil_1', storageKey: 'k1' },
      { id: 'fil_2', storageKey: 'k2' },
    ])

    await expect(FileService.reapFiles(storage)).rejects.toThrow('disk')
    expect(storage.remove.mock.calls).toEqual([['k1'], ['k2']])
  })
})
