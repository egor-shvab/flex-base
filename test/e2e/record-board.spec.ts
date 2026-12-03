import type { Page } from '@playwright/test'
import { expect, signInAsMember, test } from '~~/test/e2e/setup/fixtures'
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

/** Resolves once a record has been written. */
function recordSaved(page: Page) {
  return page.waitForResponse(
    (response) => response.request().method() === 'PATCH' && response.url().includes('/records/'),
  )
}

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

test('a member drags a card to another column with the mouse', async ({ page }) => {
  await openBoardByStage(page)

  const card = column(page, 'Lead').getByRole('article', { name: 'Initech' })
  const won = column(page, 'Won')
  const from = (await card.getByText('#2').boundingBox())!
  const to = (await won.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + 80, { steps: 10 })
  await expect(won.getByText('Move to Won')).toBeVisible()
  await expect(page.getByText('Moving #2 — release over a column to set its Stage.')).toBeVisible()

  const saved = recordSaved(page)
  await page.mouse.up()
  expect((await saved).ok()).toBe(true)

  await expect(won.getByRole('link', { name: 'Initech' })).toBeVisible()
  await expect(column(page, 'Lead').getByRole('listitem')).toHaveCount(0)
  await expect(page.getByText('Moved #2 to Won')).toBeVisible()

  // Read again, Won shows its first page in record order, which Initech (#2) is not on
  await page.reload()
  await expect(column(page, 'Lead').getByRole('listitem')).toHaveCount(0)
  await expect(column(page, 'Won')).toContainText(`${WON_COUNT + 1} records`)
})

test('a member moves a card from its menu with the keyboard', async ({ page }) => {
  await openBoardByStage(page)

  await page.getByRole('button', { name: 'Actions for #1', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Open' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem', { name: 'Move to…' })).toBeFocused()
  await page.keyboard.press('Enter')

  const list = page.getByRole('menu', { name: 'Move #1 to' })
  await expect(list.getByRole('menuitem')).toHaveText([/^Lead/, /^Won/])
  await expect(list.getByRole('menuitem', { name: /^Lead/ })).toBeFocused()
  const saved = recordSaved(page)
  await page.keyboard.press('Enter')
  await saved

  const moved = column(page, 'Lead').getByRole('button', { name: 'Actions for #1', exact: true })
  await expect(moved).toBeFocused()
  await expect(page.getByText('Moved #1 to Lead')).toBeVisible()
  await expect(column(page, 'No Stage').getByRole('listitem')).toHaveCount(0)
})

test('on a phone, a card moves to another tab through a bottom sheet', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await openBoardByStage(page)

  const panel = page.getByRole('tabpanel')
  await panel.getByRole('button', { name: 'Actions for #1', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Move to…' }).click()

  const sheet = page.getByRole('dialog', { name: 'Move #1 to' })
  await expect(sheet.getByRole('button', { name: /^Won/ })).toBeVisible()
  const saved = recordSaved(page)
  await sheet.getByRole('button', { name: /^Won/ }).click()
  await saved

  await expect(sheet).toHaveCount(0)
  await expect(panel.getByRole('heading', { name: 'No Stage' })).toBeFocused()
  await expect(page.getByRole('tab', { name: /^Won/ })).toContainText(String(WON_COUNT + 1))
})

test('a member who may not change records is offered no move', async ({ browser, workspace }) => {
  const viewer = await signInAsMember(browser, workspace.id, 'Viewer')
  await openBoardByStage(viewer)

  await expect(viewer.getByRole('button', { name: /^Add a record to/ })).toHaveCount(0)
  await viewer.getByRole('button', { name: 'Actions for #1', exact: true }).click()
  await expect(viewer.getByRole('menuitem')).toHaveText(['Open'])
  await expect(viewer.getByText(/^Drag a card/)).toHaveCount(0)

  await viewer.context().close()
})
