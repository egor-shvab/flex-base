import { describe, expect, it } from 'vitest'
import { FIELD_CHOICE_MAX_LENGTH, FIELD_CHOICES_MAX } from '#shared/constants/field'
import { CREATED_AT_KEY, RECORD_NUMBER_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import { BOARD_CARD_FIELDS_MAX, DEFAULT_TABLE_VIEW_SETTINGS } from '#shared/constants/table-view'
import type { ITableViewSettings } from '#shared/types/view-settings'
import { viewSettingsInputSchema } from '#shared/validation/view-settings'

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

function isValid(settings: unknown): boolean {
  return viewSettingsInputSchema.safeParse(settings).success
}

function withCalendar(calendar: Partial<ITableViewSettings['calendar']>) {
  return { ...SETTINGS, calendar: { ...SETTINGS.calendar, ...calendar } }
}

function withBoard(board: Partial<ITableViewSettings['board']>) {
  return { ...SETTINGS, board: { ...SETTINGS.board, ...board } }
}

describe('viewSettingsInputSchema', () => {
  it('accepts whole settings and the defaults, dropping unknown keys', () => {
    expect(viewSettingsInputSchema.parse({ ...SETTINGS, extra: true })).toEqual(SETTINGS)
    expect(isValid(DEFAULT_TABLE_VIEW_SETTINGS)).toBe(true)
  })

  it('takes only the three modes', () => {
    expect(isValid({ ...SETTINGS, view: 'CALENDAR' })).toBe(true)
    expect(isValid({ ...SETTINGS, view: 'GALLERY' })).toBe(false)
  })

  it('dates the calendar by a field key or a timestamp column, never another record column', () => {
    expect(isValid(withCalendar({ fieldKey: CREATED_AT_KEY }))).toBe(true)
    expect(isValid(withCalendar({ fieldKey: UPDATED_AT_KEY }))).toBe(true)
    expect(isValid(withCalendar({ fieldKey: RECORD_NUMBER_KEY }))).toBe(false)
    expect(isValid(withCalendar({ fieldKey: 'Signed On' }))).toBe(false)
  })

  it('colours and groups by field keys only', () => {
    expect(isValid(withCalendar({ colourFieldKey: CREATED_AT_KEY, titleFieldKey: null }))).toBe(
      false,
    )
    expect(isValid(withBoard({ fieldKey: UPDATED_AT_KEY }))).toBe(false)
    expect(isValid(withCalendar({ colourFieldKey: null, titleFieldKey: null }))).toBe(true)
    expect(isValid(withBoard({ fieldKey: null }))).toBe(true)
  })

  it('hides every choice plus the no-value column, and no more', () => {
    const choices = Array.from({ length: FIELD_CHOICES_MAX }, (_, index) => `Choice ${index}`)

    expect(
      isValid(
        withBoard({ hiddenColumns: [...choices, null], titleFieldKey: null, cardFieldKeys: null }),
      ),
    ).toBe(true)
    expect(
      isValid(
        withBoard({
          hiddenColumns: [...choices, null, 'One more'],
          titleFieldKey: null,
          cardFieldKeys: null,
        }),
      ),
    ).toBe(false)
  })

  it('refuses a column hidden twice, the no-value one included', () => {
    expect(
      isValid(
        withBoard({ hiddenColumns: ['Won', 'Won'], titleFieldKey: null, cardFieldKeys: null }),
      ),
    ).toBe(false)
    expect(
      isValid(withBoard({ hiddenColumns: [null, null], titleFieldKey: null, cardFieldKeys: null })),
    ).toBe(false)
  })

  it('refuses a hidden column longer than any choice can be', () => {
    const tooLong = 'x'.repeat(FIELD_CHOICE_MAX_LENGTH + 1)

    expect(
      isValid(withBoard({ hiddenColumns: [tooLong], titleFieldKey: null, cardFieldKeys: null })),
    ).toBe(false)
  })

  it('reads settings stored before titles and card fields existed as automatic', () => {
    const parsed = viewSettingsInputSchema.parse({
      view: 'TABLE',
      calendar: { fieldKey: null, colourFieldKey: null },
      board: { fieldKey: null, hiddenColumns: [] },
    })

    expect(parsed).toEqual(DEFAULT_TABLE_VIEW_SETTINGS)
  })

  it('titles by field keys only', () => {
    expect(isValid(withCalendar({ titleFieldKey: 'company' }))).toBe(true)
    expect(isValid(withCalendar({ titleFieldKey: CREATED_AT_KEY }))).toBe(false)
    expect(isValid(withBoard({ titleFieldKey: 'Company' }))).toBe(false)
  })

  it('takes up to the most card fields, each once, Created and Updated among them', () => {
    const keys = Array.from({ length: BOARD_CARD_FIELDS_MAX }, (_, index) => `field_${index}`)

    expect(isValid(withBoard({ cardFieldKeys: keys }))).toBe(true)
    expect(isValid(withBoard({ cardFieldKeys: [] }))).toBe(true)
    expect(isValid(withBoard({ cardFieldKeys: [...keys, 'one_more'] }))).toBe(false)
    expect(isValid(withBoard({ cardFieldKeys: ['company', 'company'] }))).toBe(false)
    expect(isValid(withBoard({ cardFieldKeys: [CREATED_AT_KEY, UPDATED_AT_KEY] }))).toBe(true)
    expect(isValid(withBoard({ cardFieldKeys: [RECORD_NUMBER_KEY] }))).toBe(false)
  })
})
