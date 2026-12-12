import { expect, test } from '~~/test/e2e/setup/fixtures'
import { E2E_USER } from '~~/test/e2e/setup/global-setup'
import { axeViolations, undersizedTargets } from '~~/test/e2e/setup/a11y'

test.use({ viewport: { width: 1280, height: 800 } })

const sidebar = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: 'Your tables' })

const sidebarWidth = async (page: import('@playwright/test').Page) =>
  (await sidebar(page).boundingBox())?.width ?? 0

test.beforeEach(async ({ seedTable }) => {
  await seedTable(
    'Deals',
    [{ key: 'company', type: 'TEXT', name: 'Company' }],
    [{ company: 'Acme' }],
  )
})

test('the sidebar folds to its rail and stays folded after a reload', async ({ page }) => {
  await page.goto('/')
  expect(await sidebarWidth(page)).toBeGreaterThan(200)

  await sidebar(page).getByRole('button', { name: 'Collapse sidebar' }).click()

  await expect.poll(() => sidebarWidth(page)).toBeLessThan(80)
  await expect(sidebar(page).getByRole('button', { name: 'Expand sidebar' })).toBeVisible()

  await page.reload()

  expect(await sidebarWidth(page)).toBeLessThan(80)
  await expect(sidebar(page).getByRole('link', { name: /Deals/ })).toBeVisible()
})

test('a table in the rail keeps its name, and focus writes it out beside it', async ({ page }) => {
  await page.goto('/')
  await sidebar(page).getByRole('button', { name: 'Collapse sidebar' }).click()

  const deals = sidebar(page).getByRole('link', { name: /Deals/ })
  await deals.focus()

  const tooltip = page.locator('.base-tooltip')
  await expect(tooltip).toHaveText(/Deals/)

  await page.keyboard.press('Escape')
  await expect(tooltip).toBeHidden()
  await expect(deals).toBeFocused()
})

test('the account row folds into its avatar’s menu', async ({ page }) => {
  await page.goto('/')
  await sidebar(page).getByRole('button', { name: 'Collapse sidebar' }).click()

  await sidebar(page).getByRole('button', { name: E2E_USER.name }).click()

  await expect(page.getByRole('menuitem', { name: 'Edit profile' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Log out' })).toBeVisible()
})

test.describe('the rail', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await sidebar(page).getByRole('button', { name: 'Collapse sidebar' }).click()
    await expect.poll(() => sidebarWidth(page)).toBeLessThan(80)
  })

  test('has no serious or critical axe violation', async ({ page }) => {
    expect(await axeViolations(page)).toEqual([])
  })

  test('has no target below 24×24', async ({ page }) => {
    expect(await undersizedTargets(page)).toEqual([])
  })
})

test.describe('below the shell', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('the off-canvas panel stays wide when the rail was chosen', async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([{ name: 'fb-nav-rail', value: 'true', url: baseURL! }])
    await page.goto('/')

    await page.getByRole('button', { name: 'Show tables' }).click()

    await expect(sidebar(page)).toBeVisible()
    expect(await sidebarWidth(page)).toBeGreaterThan(200)
    await expect(sidebar(page).getByRole('button', { name: /sidebar$/ })).toBeHidden()
  })
})
