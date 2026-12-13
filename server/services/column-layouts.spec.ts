import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Prisma } from '#server/generated/prisma/client'
import { ColumnLayoutService } from '#server/services/column-layouts'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { TColumnLayout } from '#shared/types/column-layout'
import { textField } from '~~/test/fixtures'
import { prismaMock, resetPrismaMock } from '~~/test/prisma-mock'

vi.mock('#server/db/prisma', async () => ({
  prisma: (await import('~~/test/prisma-mock')).prismaMock,
}))

const OWNER = { workspaceId: 'wsp_1', memberId: 'mem_1', tableId: 'tbl_deals' }

const knownKey = (key: string) => ({ key })

beforeEach(resetPrismaMock)

const COMPANY = textField('company')
const STAGE = textField('stage')

describe('ColumnLayoutService.findColumnLayout', () => {
  it('reads the caller’s own row by member and table', async () => {
    const columns: TColumnLayout = [{ key: 'company', hidden: true, width: null }]
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue({ columns })

    await expect(
      ColumnLayoutService.findColumnLayout('mem_1', 'tbl_deals', [COMPANY]),
    ).resolves.toEqual(columns)
    expect(prismaMock.tableColumnLayout.findUnique).toHaveBeenCalledWith({
      where: { memberId_tableId: { memberId: 'mem_1', tableId: 'tbl_deals' } },
      select: { columns: true },
    })
  })

  it('answers only the columns the caller sees, keeping the record columns', async () => {
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue({
      columns: [
        { key: 'secret', hidden: false, width: 320 },
        { key: CREATED_AT_KEY, hidden: true, width: null },
        { key: 'company', hidden: false, width: null },
      ],
    })

    const columns = await ColumnLayoutService.findColumnLayout('mem_1', 'tbl_deals', [COMPANY])

    expect(columns?.map((entry) => entry.key)).toEqual([CREATED_AT_KEY, 'company'])
  })

  it('is undefined for a member who never changed the layout', async () => {
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue(null)

    await expect(
      ColumnLayoutService.findColumnLayout('mem_1', 'tbl_deals', [COMPANY]),
    ).resolves.toBeUndefined()
  })

  it('fails on a stored row that no longer fits the schema rather than passing it on', async () => {
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue({ columns: [{ key: 'company' }] })

    await expect(
      ColumnLayoutService.findColumnLayout('mem_1', 'tbl_deals', [COMPANY]),
    ).rejects.toThrow()
  })
})

describe('ColumnLayoutService.setColumnLayout', () => {
  beforeEach(() => {
    prismaMock.tableColumnLayout.upsert.mockResolvedValue({ tableId: OWNER.tableId })
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue(null)
  })

  const storedColumns = () => {
    const [call] = prismaMock.tableColumnLayout.upsert.mock.calls
    return (call?.[0].update.columns as TColumnLayout).map((entry) => entry.key)
  }

  it('keeps only the columns the caller sees, the record columns included', async () => {
    prismaMock.field.findMany.mockResolvedValue([knownKey('company'), knownKey('secret')])
    const columns: TColumnLayout = [
      { key: 'deleted_field', hidden: true, width: null },
      { key: 'secret', hidden: false, width: 320 },
      { key: CREATED_AT_KEY, hidden: true, width: null },
      { key: 'company', hidden: false, width: 160 },
      { key: UPDATED_AT_KEY, hidden: false, width: null },
    ]

    const kept = await ColumnLayoutService.setColumnLayout(OWNER, columns, [COMPANY])

    expect(kept.map((entry) => entry.key)).toEqual([CREATED_AT_KEY, 'company', UPDATED_AT_KEY])
    expect(storedColumns()).toEqual([CREATED_AT_KEY, 'company', UPDATED_AT_KEY])
  })

  it('keeps the stored entries of fields the role hides, after the sent ones, and never answers them', async () => {
    prismaMock.field.findMany.mockResolvedValue([knownKey('company'), knownKey('secret')])
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue({
      columns: [
        { key: 'secret', hidden: false, width: 320 },
        { key: 'deleted_field', hidden: true, width: null },
        { key: 'company', hidden: false, width: null },
      ],
    })

    const kept = await ColumnLayoutService.setColumnLayout(
      OWNER,
      [{ key: 'company', hidden: true, width: null }],
      [COMPANY],
    )

    expect(kept).toEqual([{ key: 'company', hidden: true, width: null }])
    expect(storedColumns()).toEqual(['company', 'secret'])
  })

  it('reads every field of the table and the caller’s stored row', async () => {
    prismaMock.field.findMany.mockResolvedValue([])

    await ColumnLayoutService.setColumnLayout(OWNER, [], [STAGE])

    expect(prismaMock.field.findMany).toHaveBeenCalledWith({
      where: { tableId: OWNER.tableId },
      select: { key: true },
    })
    expect(prismaMock.tableColumnLayout.findUnique).toHaveBeenCalledWith({
      where: { memberId_tableId: { memberId: OWNER.memberId, tableId: OWNER.tableId } },
      select: { columns: true },
    })
  })

  it('upserts the caller’s row with the workspace the membership proved', async () => {
    prismaMock.field.findMany.mockResolvedValue([knownKey('company')])
    const columns: TColumnLayout = [{ key: 'company', hidden: true, width: null }]

    await ColumnLayoutService.setColumnLayout(OWNER, columns, [COMPANY])

    expect(prismaMock.tableColumnLayout.upsert).toHaveBeenCalledWith({
      where: { memberId_tableId: { memberId: OWNER.memberId, tableId: OWNER.tableId } },
      create: { ...OWNER, columns },
      update: { columns },
      select: { tableId: true },
    })
  })

  it('answers the table’s 404 when the table went between the check and the write', async () => {
    prismaMock.field.findMany.mockResolvedValue([])
    prismaMock.tableColumnLayout.upsert.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('fk', { code: 'P2003', clientVersion: '7.9.0' }),
    )

    await expect(ColumnLayoutService.setColumnLayout(OWNER, [], [])).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('rethrows any other fault', async () => {
    prismaMock.field.findMany.mockResolvedValue([])
    prismaMock.tableColumnLayout.upsert.mockRejectedValue(new Error('connection lost'))

    await expect(ColumnLayoutService.setColumnLayout(OWNER, [], [])).rejects.toThrow(
      'connection lost',
    )
  })
})

describe('ColumnLayoutService.deleteColumnLayout', () => {
  it('deletes only the caller’s row, and succeeds when there is none', async () => {
    prismaMock.tableColumnLayout.deleteMany.mockResolvedValue({ count: 0 })

    await ColumnLayoutService.deleteColumnLayout('mem_1', 'tbl_deals')

    expect(prismaMock.tableColumnLayout.deleteMany).toHaveBeenCalledWith({
      where: { memberId: 'mem_1', tableId: 'tbl_deals' },
    })
  })
})
