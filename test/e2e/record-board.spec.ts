import type { Page } from '@playwright/test'
import { expect, test } from '~~/test/e2e/setup/fixtures'
import type { ISeededTable } from '~~/test/e2e/setup/fixtures'

let table: ISeededTable

const WON_COUNT = 12

test.beforeEach(async ({ seedTable }) => {
  table = await seedTable(
    'Deals',
    [
      { key: 'company', type: 'TEXT', name: 'Company' },
      {
        key: 'stage',
        type: 'SELECT',
        name: 'Stage',
        options: {
          choices: [
            { value: 'Lead', color: 'blue' },
            { value: 'Won', color: 'green' },
          ],
        },
      },
    ],
    [
      { company: 'Hooli' },
      { company: 'Initech', stage: 'Lead' },
      ...Array.from({ length: WON_COUNT }, (_, index) => ({
        company: `Won ${String(index + 1).padStart(2, '0')}`,
        stage: 'Won',
      })),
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

async function openBoardByStage(page: Page) {
  await page.goto(table.url)
  let saved = settingsSaved(page)
  await page.getByRole('radio', { name: 'Kanban' }).click()
  await saved
  saved = settingsSaved(page)
  await page.getByRole('button', { name: /^Group by/ }).click()
  await page.getByRole('option', { name: 'Stage' }).click()
  await saved
}

const column = (page: Page, name: string) =>
  page.getByRole('region', { name, exact: true }).filter({ visible: true })

test('a member groups records by a field, and the board survives a cold load', async ({
  page,
  consoleErrors,
}) => {
  await openBoardByStage(page)
  await page.reload()

  await expect(page.getByText(`${WON_COUNT + 2} records · 3 columns`)).toBeVisible()
  await expect(column(page, 'No Stage').getByRole('link')).toHaveText(['Hooli'])
  await expect(column(page, 'Lead').getByRole('link')).toHaveText(['Initech'])
  await expect(column(page, 'Won').getByRole('listitem')).toHaveCount(10)

  await column(page, 'Won').getByRole('button', { name: 'Load 2 more' }).click()
  await expect(column(page, 'Won').getByRole('listitem')).toHaveCount(WON_COUNT)
  await expect(column(page, 'Won').getByRole('button', { name: /^Load/ })).toHaveCount(0)

  await column(page, 'Lead').getByRole('link', { name: 'Initech' }).click()
  await expect(page.getByRole('dialog', { name: 'Record details' })).toContainText('Initech')
  expect(consoleErrors).toEqual([])
})

test('a member hides a column from the keyboard and brings it back', async ({ page }) => {
  await openBoardByStage(page)

  await column(page, 'Lead').getByRole('button', { name: 'Lead column options' }).focus()
  await page.keyboard.press('Enter')
  const saved = settingsSaved(page)
  await page.getByRole('menuitem', { name: 'Hide column' }).press('Enter')
  await saved

  const hidden = page.getByRole('button', { name: /^Hidden columns/ })
  await expect(hidden).toBeFocused()
  await expect(column(page, 'Lead')).toHaveCount(0)
  await expect(page.getByText(`${WON_COUNT + 2} records · 2 columns`)).toBeVisible()

  await page.keyboard.press('Enter')
  const popover = page.getByRole('dialog', { name: 'Columns on this board' })
  await expect(popover.getByRole('checkbox', { name: /^Lead/ })).not.toBeChecked()
  await popover.getByRole('button', { name: 'Show all columns' }).focus()
  await page.keyboard.press('Enter')

  await expect(column(page, 'Lead')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Group by/ })).toBeFocused()
})

test('on a phone, a tab per column shows one column at a time', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await openBoardByStage(page)

  const tabs = page.getByRole('tablist', { name: 'Columns' })
  await expect(tabs.getByRole('tab', { selected: true })).toContainText('No Stage')

  await tabs.getByRole('tab', { selected: true }).focus()
  await page.keyboard.press('End')
  await expect(tabs.getByRole('tab', { name: /^Won/ })).toBeFocused()
  await expect(page.getByRole('tabpanel').getByRole('listitem')).toHaveCount(10)

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
})
