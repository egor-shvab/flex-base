import type { Page } from '@playwright/test'
import { expect, test } from '~~/test/e2e/setup/fixtures'
import type { ISeededTable } from '~~/test/e2e/setup/fixtures'

let table: ISeededTable

test.beforeEach(async ({ seedTable }) => {
  table = await seedTable(
    'Deals',
    [
      { key: 'company', type: 'TEXT', name: 'Company' },
      { key: 'amount', type: 'NUMBER', name: 'Amount' },
    ],
    [
      { company: 'Acme', amount: 300 },
      { company: 'Globex', amount: 100 },
      { company: 'Initech', amount: 200 },
    ],
  )
})

const panel = (page: Page) => page.getByRole('dialog', { name: 'Columns' })
const columnsButton = (page: Page) => page.getByRole('button', { name: /^Columns/ })

/** The header's column names, in order, the record number and Actions included. */
function headerNames(page: Page) {
  return page
    .locator('thead th')
    .evaluateAll((heads) => heads.map((head) => head.textContent?.replace(/\s+/g, ' ').trim()))
}

/** Resolves once the layout has been written: a change is sent after a pause. */
function layoutSaved(page: Page) {
  return page.waitForResponse(
    (response) =>
      response.url().includes('/column-layout') && response.request().method() === 'PUT',
  )
}

test('a member hides, moves and sizes columns from the keyboard, and the layout survives a reload', async ({
  page,
  consoleErrors,
}) => {
  await page.goto(table.url)

  await columnsButton(page).focus()
  await page.keyboard.press('Enter')
  await expect(panel(page)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(panel(page).getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(panel(page).getByRole('checkbox', { name: 'Company' })).toBeFocused()

  let saved = layoutSaved(page)
  await page.keyboard.press('Space')
  await panel(page).getByRole('button', { name: 'Move Amount up' }).focus()
  await page.keyboard.press('Enter')
  await saved

  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()
  await expect(columnsButton(page)).toBeFocused()
  await expect(columnsButton(page)).toContainText('1 hidden')
  await expect
    .poll(() => headerNames(page))
    .toEqual(['#', 'Amount', 'Created at', 'Updated at', 'Actions'])

  const resizer = page.getByRole('separator', { name: 'Resize Amount' })
  await resizer.focus()
  const before = Number(await resizer.getAttribute('aria-valuenow'))
  saved = layoutSaved(page)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await saved
  await expect(resizer).toHaveAttribute('aria-valuenow', String(before + 32))

  await page.reload()

  await expect
    .poll(() => headerNames(page))
    .toEqual(['#', 'Amount', 'Created at', 'Updated at', 'Actions'])
  await expect(page.getByRole('separator', { name: 'Resize Amount' })).toHaveAttribute(
    'aria-valuenow',
    String(before + 32),
  )

  expect(consoleErrors).toEqual([])
})

test('a reset returns the table’s own columns', async ({ page }) => {
  await page.goto(table.url)
  await columnsButton(page).click()
  const saved = layoutSaved(page)
  await panel(page).getByRole('checkbox', { name: 'Company' }).uncheck()
  await saved

  const reset = page.waitForResponse(
    (response) =>
      response.url().includes('/column-layout') && response.request().method() === 'DELETE',
  )
  await panel(page).getByRole('button', { name: 'Reset to default' }).click()
  await reset

  await expect(panel(page).getByRole('checkbox', { name: 'Company' })).toBeFocused()
  await expect(panel(page).getByRole('button', { name: 'Reset to default' })).toHaveCount(0)
  await page.reload()
  await expect
    .poll(() => headerNames(page))
    .toEqual(['#', 'Company', 'Amount', 'Created at', 'Updated at', 'Actions'])
})

test('rows sorted by a hidden column say so, and offer it back', async ({ page }) => {
  await page.goto(`${table.url}?sort=amount&dir=asc`)
  await expect(page.locator('tbody tr').first()).toContainText('Globex')

  await columnsButton(page).click()
  await panel(page).getByRole('checkbox', { name: 'Amount' }).uncheck()
  await page.keyboard.press('Escape')

  const notice = page.getByRole('status').filter({ hasText: 'Sorted by' })
  await expect(notice).toContainText('Sorted by Amount, ascending')
  await expect(page.locator('tbody tr').first()).toContainText('Globex')

  await notice.getByRole('button', { name: 'Show column' }).click()

  await expect(notice).toHaveCount(0)
  await expect(page.getByRole('separator', { name: 'Resize Amount' })).toBeVisible()
})

test('a width picked from the panel keeps the panel open, and sizes the column', async ({
  page,
}) => {
  await page.goto(table.url)
  await columnsButton(page).click()

  const saved = layoutSaved(page)
  await panel(page)
    .getByRole('button', { name: /^Width of Company/ })
    .click()
  await page.getByRole('option', { name: 'Wide', exact: true }).click()
  await saved

  await expect(panel(page)).toBeVisible()
  await panel(page).getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('separator', { name: 'Resize Company' })).toHaveAttribute(
    'aria-valuenow',
    '320',
  )
})
