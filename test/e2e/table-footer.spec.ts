import { expect, test } from '~~/test/e2e/setup/fixtures'
import type { ISeededTable } from '~~/test/e2e/setup/fixtures'

let table: ISeededTable

/** One page more than fits: a footer summing the page would read 500, the view's sum is 600. */
const ROW_COUNT = 60

test.beforeEach(async ({ seedTable }) => {
  table = await seedTable(
    'Deals',
    [
      { key: 'company', type: 'TEXT', name: 'Company' },
      { key: 'amount', type: 'NUMBER', name: 'Amount' },
    ],
    Array.from({ length: ROW_COUNT }, (_, index) => ({ company: `Co ${index}`, amount: 10 })),
  )
})

test('a schema manager sets a column’s calculation from the keyboard', async ({
  page,
  consoleErrors,
}) => {
  await page.goto(table.url)

  const trigger = page.getByRole('button', { name: 'Calculate for Amount' })
  await trigger.focus()
  await page.keyboard.press('Enter')

  const menu = page.getByRole('menu', { name: 'Calculation for Amount' })
  await expect(menu.getByRole('menuitemradio', { name: 'None' })).toBeFocused()
  await page.keyboard.press('Home')
  await expect(menu.getByRole('menuitemradio', { name: 'Sum' })).toBeFocused()
  await page.keyboard.press('Enter')

  const summed = page.getByRole('button', { name: 'Sum 600 for Amount' })
  await expect(summed).toBeFocused()
  await expect(page.locator('tfoot')).toContainText(`${ROW_COUNT} records`)
  await expect(page.locator('tbody tr')).toHaveCount(50)

  await page.reload()
  await expect(page.getByRole('button', { name: 'Sum 600 for Amount' })).toBeVisible()

  expect(consoleErrors).toEqual([])
})

test('the footer follows the search, never the page', async ({ page }) => {
  await page.goto(table.url)
  await page.getByRole('button', { name: 'Calculate for Amount' }).click()
  await page.getByRole('menuitemradio', { name: 'Sum' }).click()
  await expect(page.getByRole('button', { name: 'Sum 600 for Amount' })).toBeVisible()

  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(ROW_COUNT - 50)
  await expect(page.getByRole('button', { name: 'Sum 600 for Amount' })).toBeVisible()

  // `Co 1` and `Co 10`–`Co 19`
  await page.getByRole('textbox', { name: 'Search this table' }).fill('Co 1')
  await expect(page.getByRole('button', { name: 'Sum 110 for Amount' })).toBeVisible()
  await expect(page.locator('tfoot')).toContainText('11 records')
})
