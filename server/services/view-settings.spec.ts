import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Prisma } from '#server/generated/prisma/client'
import { ViewSettingsService } from '#server/services/view-settings'
import { CREATED_AT_KEY } from '#shared/constants/filter'
import { DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { ITableViewSettings } from '#shared/types/view-settings'
import {
  asMultiple,
  authorField,
  dateField,
  dateTimeField,
  selectField,
  textField,
} from '~~/test/fixtures'
import { prismaMock, resetPrismaMock } from '~~/test/prisma-mock'

vi.mock('#server/db/prisma', async () => ({
  prisma: (await import('~~/test/prisma-mock')).prismaMock,
}))

const OWNER = { workspaceId: 'wsp_1', memberId: 'mem_1', tableId: 'tbl_deals' }

const signedOn = dateField('signed_on')
const meetingAt = dateTimeField('meeting_at')
const stage = selectField(['Won', 'Lost'])
const FIELDS = [textField(), signedOn, meetingAt, stage]

const STORED: ITableViewSettings = {
  view: 'CALENDAR',
  calendar: { fieldKey: 'signed_on', colourFieldKey: 'stage', titleFieldKey: null },
  board: {
    fieldKey: 'stage',
    hiddenColumns: ['Lost', null],
    titleFieldKey: null,
    cardFieldKeys: null,
  },
}

function storeRow(settings: ITableViewSettings) {
  const { view, ...config } = settings
  prismaMock.tableViewSettings.findUnique.mockResolvedValue({ view, config })
}

beforeEach(resetPrismaMock)

describe('ViewSettingsService.getViewSettings', () => {
  it('reads the caller’s own row by member and table', async () => {
    storeRow(STORED)

    await expect(
      ViewSettingsService.getViewSettings('mem_1', 'tbl_deals', FIELDS),
    ).resolves.toEqual(STORED)
    expect(prismaMock.tableViewSettings.findUnique).toHaveBeenCalledWith({
      where: { memberId_tableId: { memberId: 'mem_1', tableId: 'tbl_deals' } },
      select: { view: true, config: true },
    })
  })

  it('reads a row stored before titles and card fields could be chosen as automatic', async () => {
    prismaMock.tableViewSettings.findUnique.mockResolvedValue({
      view: 'BOARD',
      config: {
        calendar: { fieldKey: 'signed_on', colourFieldKey: null },
        board: { fieldKey: 'stage', hiddenColumns: [] },
      },
    })

    await expect(
      ViewSettingsService.getViewSettings('mem_1', 'tbl_deals', FIELDS),
    ).resolves.toEqual({
      view: 'BOARD',
      calendar: { fieldKey: 'signed_on', colourFieldKey: null, titleFieldKey: null },
      board: { fieldKey: 'stage', hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null },
    })
  })

  it('is the default for a member who never changed the view', async () => {
    prismaMock.tableViewSettings.findUnique.mockResolvedValue(null)

    await expect(
      ViewSettingsService.getViewSettings('mem_1', 'tbl_deals', FIELDS),
    ).resolves.toEqual(DEFAULT_TABLE_VIEW_SETTINGS)
  })

  it('keeps a timestamp column as the calendar’s field, which no field list holds', async () => {
    storeRow({
      ...STORED,
      calendar: { fieldKey: CREATED_AT_KEY, colourFieldKey: null, titleFieldKey: null },
    })

    const settings = await ViewSettingsService.getViewSettings('mem_1', 'tbl_deals', [])

    expect(settings.calendar.fieldKey).toBe(CREATED_AT_KEY)
  })

  it('drops every key whose field the caller no longer sees, with the board’s hidden columns', async () => {
    storeRow(STORED)

    await expect(
      ViewSettingsService.getViewSettings('mem_1', 'tbl_deals', [textField()]),
    ).resolves.toEqual({
      view: 'CALENDAR',
      calendar: { fieldKey: null, colourFieldKey: null, titleFieldKey: null },
      board: { fieldKey: null, hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null },
    })
  })

  it('drops a key whose field is no longer eligible: widened, coarsened, or another type', async () => {
    storeRow({
      ...STORED,
      calendar: { fieldKey: 'signed_on', colourFieldKey: 'stage', titleFieldKey: null },
      board: { fieldKey: 'added_by', hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null },
    })
    const changed = [
      dateField('signed_on', { options: { datePrecision: 'month' } }),
      asMultiple(stage),
      authorField('added_by'),
    ]

    const settings = await ViewSettingsService.getViewSettings('mem_1', 'tbl_deals', changed)

    expect(settings.calendar).toEqual({ fieldKey: null, colourFieldKey: null, titleFieldKey: null })
    expect(settings.board.fieldKey).toBeNull()
  })

  it('keeps hidden columns that match no choice: a renamed choice must not drop the rest', async () => {
    storeRow({
      ...STORED,
      board: {
        fieldKey: 'stage',
        hiddenColumns: ['Old name'],
        titleFieldKey: null,
        cardFieldKeys: null,
      },
    })

    const settings = await ViewSettingsService.getViewSettings('mem_1', 'tbl_deals', FIELDS)

    expect(settings.board.hiddenColumns).toEqual(['Old name'])
  })

  it('fails on a stored row that no longer fits the schema rather than passing it on', async () => {
    prismaMock.tableViewSettings.findUnique.mockResolvedValue({ view: 'TABLE', config: {} })

    await expect(
      ViewSettingsService.getViewSettings('mem_1', 'tbl_deals', FIELDS),
    ).rejects.toThrow()
  })
})

describe('ViewSettingsService.setViewSettings', () => {
  beforeEach(() => {
    prismaMock.tableViewSettings.upsert.mockResolvedValue({ tableId: OWNER.tableId })
  })

  it('upserts the caller’s own row, the mode in its column and the rest in config', async () => {
    await expect(ViewSettingsService.setViewSettings(OWNER, STORED, FIELDS)).resolves.toEqual(
      STORED,
    )

    const config = { calendar: STORED.calendar, board: STORED.board }
    expect(prismaMock.tableViewSettings.upsert).toHaveBeenCalledWith({
      where: { memberId_tableId: { memberId: 'mem_1', tableId: 'tbl_deals' } },
      create: { ...OWNER, view: 'CALENDAR', config },
      update: { view: 'CALENDAR', config },
      select: { tableId: true },
    })
  })

  it('accepts a timestamp column as the calendar’s field', async () => {
    const settings = {
      ...STORED,
      calendar: { fieldKey: CREATED_AT_KEY, colourFieldKey: null, titleFieldKey: null },
    }

    await expect(ViewSettingsService.setViewSettings(OWNER, settings, FIELDS)).resolves.toEqual(
      settings,
    )
  })

  it.each([
    [
      'a calendar field of a type that dates nothing',
      { calendar: { fieldKey: 'company', colourFieldKey: 'stage', titleFieldKey: null } },
      { calendar: { fieldKey: null, colourFieldKey: 'stage', titleFieldKey: null } },
    ],
    [
      'a colour field without choices',
      { calendar: { fieldKey: 'signed_on', colourFieldKey: 'meeting_at', titleFieldKey: null } },
      { calendar: { fieldKey: 'signed_on', colourFieldKey: null, titleFieldKey: null } },
    ],
    [
      'a board field the caller does not see, and its hidden columns',
      {
        board: {
          fieldKey: 'secret',
          hiddenColumns: ['Lost'],
          titleFieldKey: null,
          cardFieldKeys: null,
        },
      },
      { board: { fieldKey: null, hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null } },
    ],
    [
      'a multi-value board field',
      { board: { fieldKey: 'tags', hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null } },
      { board: { fieldKey: null, hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null } },
    ],
    [
      'a title field that cannot name records',
      { calendar: { fieldKey: 'signed_on', colourFieldKey: 'stage', titleFieldKey: 'tags' } },
      { calendar: { fieldKey: 'signed_on', colourFieldKey: 'stage', titleFieldKey: null } },
    ],
    [
      'a card title the caller does not see',
      {
        board: {
          fieldKey: 'stage',
          hiddenColumns: [],
          titleFieldKey: 'secret',
          cardFieldKeys: null,
        },
      },
      { board: { fieldKey: 'stage', hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null } },
    ],
  ])('stores %s as none', async (_, change, stored) => {
    const tags = asMultiple(selectField(['A'], { key: 'tags' }))
    const expected = { ...STORED, ...stored }

    await expect(
      ViewSettingsService.setViewSettings(OWNER, { ...STORED, ...change }, [...FIELDS, tags]),
    ).resolves.toEqual(expected)

    const { view, ...config } = expected
    expect(prismaMock.tableViewSettings.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: { view, config } }),
    )
  })

  it('stores the chosen titles and card fields, keeping their order and the grouping field', async () => {
    const settings: ITableViewSettings = {
      ...STORED,
      calendar: { ...STORED.calendar, titleFieldKey: 'company' },
      board: {
        ...STORED.board,
        titleFieldKey: 'company',
        cardFieldKeys: ['signed_on', 'stage', 'meeting_at'],
      },
    }

    await expect(ViewSettingsService.setViewSettings(OWNER, settings, FIELDS)).resolves.toEqual(
      settings,
    )
  })

  it('drops from the card fields only those the caller does not see', async () => {
    const settings: ITableViewSettings = {
      ...STORED,
      board: {
        ...STORED.board,
        cardFieldKeys: ['secret', 'signed_on', CREATED_AT_KEY, 'gone', 'company'],
      },
    }

    await expect(
      ViewSettingsService.setViewSettings(OWNER, settings, FIELDS),
    ).resolves.toMatchObject({
      board: { cardFieldKeys: ['signed_on', CREATED_AT_KEY, 'company'] },
    })
  })

  it('stores hidden columns that match no choice', async () => {
    const settings = {
      ...STORED,
      board: {
        fieldKey: 'stage',
        hiddenColumns: ['Gone'],
        titleFieldKey: null,
        cardFieldKeys: null,
      },
    }

    await expect(ViewSettingsService.setViewSettings(OWNER, settings, FIELDS)).resolves.toEqual(
      settings,
    )
  })

  it('404s when the table went between the membership check and the write', async () => {
    prismaMock.tableViewSettings.upsert.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Foreign key constraint violated', {
        code: 'P2003',
        clientVersion: 'test',
      }),
    )

    await expect(ViewSettingsService.setViewSettings(OWNER, STORED, FIELDS)).rejects.toMatchObject({
      statusCode: 404,
    })
  })
})
