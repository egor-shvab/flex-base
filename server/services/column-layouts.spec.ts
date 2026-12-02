import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Prisma } from '#server/generated/prisma/client'
import { ColumnLayoutService } from '#server/services/column-layouts'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { TColumnLayout } from '#shared/types/column-layout'
import { prismaMock, resetPrismaMock } from '~~/test/prisma-mock'

vi.mock('#server/db/prisma', async () => ({
  prisma: (await import('~~/test/prisma-mock')).prismaMock,
}))

const OWNER = { workspaceId: 'wsp_1', memberId: 'mem_1', tableId: 'tbl_deals' }

const knownKey = (key: string) => ({ key })

beforeEach(resetPrismaMock)

describe('ColumnLayoutService.findColumnLayout', () => {
  it('reads the caller’s own row by member and table', async () => {
    const columns: TColumnLayout = [{ key: 'company', hidden: true, width: null }]
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue({ columns })

    await expect(ColumnLayoutService.findColumnLayout('mem_1', 'tbl_deals')).resolves.toEqual(
      columns,
    )
    expect(prismaMock.tableColumnLayout.findUnique).toHaveBeenCalledWith({
      where: { memberId_tableId: { memberId: 'mem_1', tableId: 'tbl_deals' } },
      select: { columns: true },
    })
  })

  it('is null for a member who never changed the layout', async () => {
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue(null)

    await expect(ColumnLayoutService.findColumnLayout('mem_1', 'tbl_deals')).resolves.toBeNull()
  })

  it('fails on a stored row that no longer fits the schema rather than passing it on', async () => {
    prismaMock.tableColumnLayout.findUnique.mockResolvedValue({ columns: [{ key: 'company' }] })

    await expect(ColumnLayoutService.findColumnLayout('mem_1', 'tbl_deals')).rejects.toThrow()
  })
})

describe('ColumnLayoutService.setColumnLayout', () => {
  beforeEach(() => {
    prismaMock.tableColumnLayout.upsert.mockResolvedValue({ tableId: OWNER.tableId })
  })

  it('drops keys of fields the table no longer has, keeping the record columns', async () => {
    prismaMock.field.findMany.mockResolvedValue([knownKey('company'), knownKey('secret')])
    const columns: TColumnLayout = [
      { key: 'deleted_field', hidden: true, width: null },
      { key: 'secret', hidden: false, width: 320 },
      { key: CREATED_AT_KEY, hidden: true, width: null },
      { key: 'company', hidden: false, width: 160 },
      { key: UPDATED_AT_KEY, hidden: false, width: null },
    ]

    const kept = await ColumnLayoutService.setColumnLayout(OWNER, columns)

    expect(kept.map((entry) => entry.key)).toEqual([
      'secret',
      CREATED_AT_KEY,
      'company',
      UPDATED_AT_KEY,
    ])
  })

  it('checks keys against every field of the table, not only those the caller sees', async () => {
    prismaMock.field.findMany.mockResolvedValue([])

    await ColumnLayoutService.setColumnLayout(OWNER, [])

    expect(prismaMock.field.findMany).toHaveBeenCalledWith({
      where: { tableId: OWNER.tableId },
      select: { key: true },
    })
  })

  it('upserts the caller’s row with the workspace the membership proved', async () => {
    prismaMock.field.findMany.mockResolvedValue([knownKey('company')])
    const columns: TColumnLayout = [{ key: 'company', hidden: true, width: null }]

    await ColumnLayoutService.setColumnLayout(OWNER, columns)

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

    await expect(ColumnLayoutService.setColumnLayout(OWNER, [])).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('rethrows any other fault', async () => {
    prismaMock.field.findMany.mockResolvedValue([])
    prismaMock.tableColumnLayout.upsert.mockRejectedValue(new Error('connection lost'))

    await expect(ColumnLayoutService.setColumnLayout(OWNER, [])).rejects.toThrow('connection lost')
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
