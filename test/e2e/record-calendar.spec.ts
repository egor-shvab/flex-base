import type { Page } from '@playwright/test'
import { expect, test } from '~~/test/e2e/setup/fixtures'
import type { ISeededTable } from '~~/test/e2e/setup/fixtures'

let table: ISeededTable

const BUSY_DAY = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo']

test.beforeEach(async ({ seedTable }) => {
  table = await seedTable(
    'Events',
    [
      { key: 'title', type: 'TEXT', name: 'Title' },
      { key: 'due', type: 'DATE', name: 'Due' },
    ],
    [
      ...BUSY_DAY.map((title) => ({ title, due: '2026-05-12' })),
      { title: 'Foxtrot', due: '2026-06-03' },
      { title: 'Golf' },
    ],
  )
})

/** Resolves once the view settings have been written. */
function settingsSaved(page: Page) {
  return page.waitForResponse(
    (response) =>
      response.url().includes('/view-settings') && response.request().method() === 'PUT',
  )
}

/** The calendar dated by Due, chosen as a member would, then opened at 12 May 2026. */
async function openCalendarByDue(page: Page) {
  await page.goto(table.url)
  let saved = settingsSaved(page)
  await page.getByRole('radio', { name: 'Calendar' }).click()
  await saved
  saved = settingsSaved(page)
  await page.getByRole('button', { name: /^Dated by/ }).click()
  await page.getByRole('option', { name: 'Due' }).click()
  await saved
  await page.goto(`${table.url}?calendarDate=2026-05-12`)
}

const grid = (page: Page) => page.getByRole('grid').filter({ visible: true })
const day = (page: Page, label: string) =>
  grid(page).getByRole('gridcell', { name: new RegExp(`^${label}`) })

test('a member pages through months, and a chip opens its record', async ({
  page,
  consoleErrors,
}) => {
  await openCalendarByDue(page)

  await expect(page.getByRole('heading', { name: 'May 2026' })).toBeVisible()
  await expect(page.getByText('5 of 7 records dated here')).toBeVisible()
  await expect(day(page, 'Tuesday, 12 May').getByRole('link')).toHaveCount(3)
  await expect(day(page, 'Tuesday, 12 May').getByRole('button', { name: /more/ })).toHaveText(
    /\+2 more/,
  )

  await page.getByRole('button', { name: 'Next month' }).click()
  await expect(page).toHaveURL(/calendarDate=2026-06-01/)
  await expect(page.getByRole('heading', { name: 'June 2026' })).toBeVisible()
  await expect(day(page, 'Wednesday, 3 June').getByRole('link')).toHaveText(['#6 Foxtrot'])

  await page.reload()
  await day(page, 'Wednesday, 3 June').getByRole('link', { name: 'Foxtrot' }).click()
  await expect(page.getByRole('dialog', { name: 'Record details' })).toContainText('Foxtrot')
  expect(consoleErrors).toEqual([])
})

test('the keyboard moves between days and months, and +N more opens the whole day', async ({
  page,
}) => {
  await openCalendarByDue(page)

  await day(page, 'Tuesday, 12 May').focus()
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/calendarDate=2026-06-12/)
  await expect(day(page, 'Friday, 12 June')).toBeFocused()
  await page.keyboard.press('PageUp')
  await expect(day(page, 'Tuesday, 12 May')).toBeFocused()
  // The month is read again on the way back: its chips are what the Tabs pass through
  await expect(day(page, 'Tuesday, 12 May').getByRole('link')).toHaveCount(3)

  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: /^\+2 more/ })).toBeFocused()
  await page.keyboard.press('Enter')

  const dialog = page.getByRole('dialog', { name: 'Tuesday, 12 May' })
  await expect(dialog.getByRole('link')).toHaveCount(BUSY_DAY.length)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^\+2 more/ })).toBeFocused()
})

test('on a phone, a day’s records list under the month', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await openCalendarByDue(page)

  await day(page, 'Friday, 1 May').click()
  const list = page.getByRole('region', { name: 'Friday, 1 May' })
  await expect(list.getByText('No records on this day')).toBeVisible()

  await day(page, 'Tuesday, 12 May').click()
  const busy = page.getByRole('region', { name: 'Tuesday, 12 May' })
  await expect(busy.getByRole('link')).toHaveCount(3)
  await busy.getByRole('button', { name: 'Show 2 more' }).click()
  await expect(busy.getByRole('link')).toHaveCount(BUSY_DAY.length)

  await busy.getByRole('link', { name: /^Echo/ }).click()
  await expect(page.getByRole('dialog', { name: 'Record details' })).toContainText('Echo')
})

test('a record made from a day’s + starts on that day and lands in it', async ({ page }) => {
  await openCalendarByDue(page)

  const sixth = day(page, 'Wednesday, 6 May')
  await sixth.hover()
  await sixth.getByRole('button', { name: 'New record on Wednesday, 6 May' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Due')).toHaveValue('2026-05-06')
  await dialog.getByLabel('Title').fill('Hotel')
  await dialog.getByRole('button', { name: 'Create record' }).click()
  await expect(dialog).toHaveCount(0)

  await expect(sixth.getByRole('link')).toHaveText([/^#\d+ Hotel$/])
})

test('a member titles chips by another field, and the choice survives a reload', async ({
  page,
}) => {
  await openCalendarByDue(page)

  const saved = settingsSaved(page)
  await page.getByRole('button', { name: /^Title/ }).click()
  await page.getByRole('option', { name: 'Due' }).click()
  await saved
  await page.reload()

  await expect(page.getByRole('button', { name: /^Title/ })).toHaveAccessibleName(/Due/)
  await expect(day(page, 'Tuesday, 12 May').getByRole('link').first()).toHaveText(
    /^#\d+ 2026-05-12$/,
  )
})
