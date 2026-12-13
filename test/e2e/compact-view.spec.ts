import type { Page } from '@playwright/test'
import { expect, test } from '~~/test/e2e/setup/fixtures'
import type { ISeededTable } from '~~/test/e2e/setup/fixtures'
import { axeViolations, undersizedTargets } from '~~/test/e2e/setup/a11y'

let table: ISeededTable

test.beforeEach(async ({ seedTable }) => {
  table = await seedTable(
    'Deals',
    [{ key: 'company', type: 'TEXT', name: 'Company' }],
    [{ company: 'Acme' }, { company: 'Globex' }],
  )
})

const compactToggle = (page: Page) => page.getByRole('button', { name: 'Compact view' })

const searchHeight = async (page: Page) =>
  (await page.getByRole('textbox', { name: 'Search this table' }).boundingBox())?.height ?? 0

async function enterCompactView(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([{ name: 'fb-dense-view', value: 'true', url: baseURL! }])
  await page.goto(table.url)
  await expect(compactToggle(page)).toHaveAttribute('aria-pressed', 'true')
}

test.describe('on a desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('is turned on from the keyboard and stays on after a reload', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto(table.url)
    await expect(compactToggle(page)).toHaveAttribute('aria-pressed', 'false')
    expect(await searchHeight(page)).toBeGreaterThanOrEqual(36)

    await compactToggle(page).focus()
    await page.keyboard.press('Enter')

    await expect(compactToggle(page)).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => searchHeight(page)).toBeLessThan(32)
    await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeAttached()

    await page.reload()

    await expect(compactToggle(page)).toHaveAttribute('aria-pressed', 'true')
    expect(await searchHeight(page)).toBeLessThan(32)
    await expect(page.getByRole('cell', { name: 'Globex' })).toBeVisible()

    // Beside the sidebar there is nothing for the page's own toggle to open
    await expect(page.getByRole('button', { name: 'Show tables' })).toBeHidden()

    await compactToggle(page).click()
    await expect(compactToggle(page)).toHaveAttribute('aria-pressed', 'false')
    expect(consoleErrors).toEqual([])
  })

  test('has no serious or critical axe violation', async ({ page, baseURL }) => {
    await enterCompactView(page, baseURL)

    expect(await axeViolations(page)).toEqual([])
  })

  test('has no target below 24×24', async ({ page, baseURL }) => {
    await enterCompactView(page, baseURL)

    expect(await undersizedTargets(page)).toEqual([])
  })
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('the page’s bar opens the sidebar in the shell header’s place', async ({
    page,
    baseURL,
  }) => {
    await enterCompactView(page, baseURL)

    const showTables = page.getByRole('button', { name: 'Show tables' })
    await expect(showTables).toHaveCount(1)
    await expect(page.locator('.app-layout__header')).toBeHidden()

    await showTables.click()
    await expect(page.getByRole('navigation', { name: 'Your tables' })).toBeVisible()
    await expect(showTables).toHaveAttribute('aria-expanded', 'true')

    await page.keyboard.press('Escape')

    await expect(showTables).toHaveAttribute('aria-expanded', 'false')
    await expect(showTables).toBeFocused()
  })

  test('has no serious or critical axe violation', async ({ page, baseURL }) => {
    await enterCompactView(page, baseURL)

    expect(await axeViolations(page)).toEqual([])
  })

  test('has no target below 24×24', async ({ page, baseURL }) => {
    await enterCompactView(page, baseURL)

    expect(await undersizedTargets(page)).toEqual([])
  })
})
