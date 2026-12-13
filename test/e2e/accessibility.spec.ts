import type { Locator, Page } from '@playwright/test'
import { prisma } from '#server/db/prisma'
import { expect, settingsSaved, test } from '~~/test/e2e/setup/fixtures'
import { axeViolations, undersizedTargets } from '~~/test/e2e/setup/a11y'
import { E2E_USER } from '~~/test/e2e/setup/global-setup'
import { createUser } from '~~/test/integration/seed'

const FIELDS = [
  { key: 'company', type: 'TEXT' as const, name: 'Company' },
  { key: 'contract_value', type: 'NUMBER' as const, name: 'Contract value' },
  { key: 'active', type: 'BOOLEAN' as const, name: 'Active' },
  {
    key: 'stage',
    type: 'SELECT' as const,
    name: 'Stage',
    options: {
      choices: [
        { value: 'Won', color: 'green' as const },
        { value: 'Lost', color: 'red' as const },
      ],
    },
  },
  { key: 'contact', type: 'EMAIL' as const, name: 'Contact' },
  { key: 'website', type: 'URL' as const, name: 'Website' },
  { key: 'notes', type: 'TEXT' as const, name: 'Notes', options: { multiline: true } },
  { key: 'fit', type: 'RATING' as const, name: 'Fit' },
  { key: 'call_length', type: 'DURATION' as const, name: 'Call length' },
  { key: 'kickoff_at', type: 'DATETIME' as const, name: 'Kickoff at' },
  { key: 'signed', type: 'BOOLEAN' as const, name: 'Signed', options: { canBeUnset: true } },
  { key: 'asset_tag', type: 'BARCODE' as const, name: 'Asset tag' },
  { key: 'lead', type: 'MEMBER' as const, name: 'Lead' },
  { key: 'added_by', type: 'AUTHOR' as const, name: 'Added by' },
  { key: 'contract', type: 'FILE' as const, name: 'Contract' },
  { key: 'photo', type: 'IMAGE' as const, name: 'Photo' },
]

const ROWS = [
  {
    company: 'Acme',
    contract_value: 100,
    active: true,
    stage: 'Won',
    contact: 'anna@acme.example',
    website: 'https://acme.example/pricing',
    notes: 'First line\nSecond line',
    fit: 4,
    call_length: 5400,
    kickoff_at: '2026-03-10T09:30',
    signed: null,
    asset_tag: 'ACME-0042',
  },
]

const IN_A_WEEK = () => new Date(Date.now() + 7 * 86_400_000)

/** Someone else, with a workspace of their own, unique across workers and runs. */
const createStranger = () =>
  createUser(`stranger-${test.info().workerIndex}-${Date.now()}@example.com`)

/** A member who can be managed and an invitation to revoke, so every row control renders. */
async function seedMembersOf(workspaceId: string) {
  const stranger = await createStranger()
  const editor = await prisma.workspaceRole.findUniqueOrThrow({
    where: { workspaceId_name: { workspaceId, name: 'Editor' } },
    select: { id: true },
  })
  await prisma.workspaceMember.create({
    data: { workspaceId, userId: stranger.id, roleId: editor.id },
  })
  await prisma.workspaceInvitation.create({
    data: { workspaceId, email: 'invited@example.com', roleId: editor.id, expiresAt: IN_A_WEEK() },
  })
}

/** The calendar dated by Kickoff at, chosen as a member would, at the month of its one record. */
async function openCalendar(page: Page, url: string) {
  await page.goto(url)
  let saved = settingsSaved(page)
  await page.getByRole('radio', { name: 'Calendar' }).click()
  await saved
  saved = settingsSaved(page)
  await page.getByRole('button', { name: /^Dated by/ }).click()
  await page.getByRole('option', { name: 'Kickoff at' }).click()
  await saved
  await page.goto(`${url}?calendarDate=2026-03-10`)
  await expect(page.getByRole('link', { name: 'Acme' }).filter({ visible: true })).toHaveCount(1)
}

/** The board grouped by Stage, chosen as a member would. */
async function openBoard(page: Page, url: string) {
  await page.goto(url)
  await page.getByRole('radio', { name: 'Kanban' }).click()
  await page.getByRole('button', { name: /^Group by/ }).click()
  await page.getByRole('option', { name: 'Stage' }).click()
}

test.describe('the app screens', () => {
  let url = ''
  let settingsUrl = ''
  let workspaceUrl = ''
  let workspaceId = ''

  test.beforeEach(async ({ seedTable, workspace }) => {
    const table = await seedTable('Deals', FIELDS, ROWS)
    url = table.url
    settingsUrl = table.settingsUrl
    workspaceUrl = workspace.url
    workspaceId = workspace.id
  })

  const screens: Record<string, (page: Page) => Promise<void>> = {
    dashboard: async (page) => {
      await page.goto('/')
      await expect(page.getByRole('heading', { name: /your tables/i })).toBeVisible()
    },
    'table settings': async (page) => {
      await page.goto(settingsUrl)
      await expect(page.getByRole('heading', { name: 'Deals' })).toBeVisible()
      await expect(
        page.getByRole('button', { name: /^Viewer sees records in Deals/ }),
      ).toBeVisible()
    },
    'records list': async (page) => {
      await page.goto(url)
      await expect(page.getByRole('cell', { name: 'Acme', exact: true })).toBeVisible()
    },
    'the record form': async (page) => {
      await page.goto(url)
      await page.getByRole('button', { name: 'Add record' }).first().click()
      await expect(page.getByRole('dialog')).toBeVisible()
    },
    'a record’s detail': async (page) => {
      await page.goto(url)
      await page.getByRole('link', { name: 'View record' }).click()
      await expect(
        page.getByRole('dialog').getByRole('img', { name: /for ACME-0042$/ }),
      ).toBeVisible()
    },
    'the field form for a number': async (page) => {
      await page.goto(settingsUrl)
      await page.getByRole('button', { name: 'Add field' }).first().click()
      await page.getByLabel('Type').click()
      await page.getByRole('option', { name: 'Number', exact: true }).click()
      await page
        .getByRole('radiogroup', { name: 'Show as' })
        .getByRole('radio', { name: 'Currency' })
        .click()
      await expect(
        page.getByRole('dialog').getByText('Currency', { exact: true }).last(),
      ).toBeVisible()
    },
    'the field form for a rating': async (page) => {
      await page.goto(settingsUrl)
      await page.getByRole('button', { name: 'Add field' }).first().click()
      await page.getByLabel('Type').click()
      await page.getByRole('option', { name: 'Rating', exact: true }).click()
      await expect(page.getByRole('dialog').getByText('Highest score')).toBeVisible()
    },
    'the filter drawer': async (page) => {
      await page.goto(url)
      await page.getByRole('button', { name: 'Filters' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
    },
    'the columns panel': async (page) => {
      await page.goto(url)
      await page.getByRole('button', { name: 'Columns' }).click()
      await expect(page.getByRole('dialog', { name: 'Columns' })).toBeVisible()
    },
    'the board': async (page) => {
      await openBoard(page, url)
      await expect(page.getByRole('region', { name: 'Won', exact: true })).toBeVisible()
    },
    'the board’s hidden columns': async (page) => {
      await openBoard(page, url)
      await page.getByRole('button', { name: 'Lost column options' }).click()
      await page.getByRole('menuitem', { name: 'Hide column' }).click()
      await page.getByRole('button', { name: /^Hidden columns/ }).click()
      await expect(page.getByRole('dialog', { name: 'Columns on this board' })).toBeVisible()
    },
    'the board’s Move to list': async (page) => {
      await openBoard(page, url)
      await page.getByRole('button', { name: 'Actions for #1', exact: true }).click()
      await page.getByRole('menuitem', { name: 'Move to…' }).click()
      await expect(page.getByRole('menu', { name: 'Move #1 to' })).toBeVisible()
    },
    'the board’s Move to sheet on a phone': async (page) => {
      await page.setViewportSize({ width: 375, height: 812 })
      await openBoard(page, url)
      await page
        .getByRole('tabpanel')
        .getByRole('button', { name: 'Actions for #1', exact: true })
        .click()
      await page.getByRole('menuitem', { name: 'Move to…' }).click()
      await expect(page.getByRole('dialog', { name: 'Move #1 to' })).toBeVisible()
    },
    'the calendar': async (page) => {
      await openCalendar(page, url)
    },
    'the calendar on a phone': async (page) => {
      await page.setViewportSize({ width: 375, height: 812 })
      await openCalendar(page, url)
    },
    'the workspace switcher': async (page) => {
      await page.goto(workspaceUrl)
      await page.getByRole('button', { name: /Owner$/ }).click()
      await expect(page.getByRole('menu', { name: 'Workspaces' })).toBeVisible()
    },
    'workspace settings': async (page) => {
      await page.goto(`${workspaceUrl}/settings/general`)
      await expect(page.getByLabel('Workspace name')).toBeVisible()
    },
    'workspace roles': async (page) => {
      await page.goto(`${workspaceUrl}/settings/roles`)
      await expect(page.getByRole('link', { name: /^Viewer/ })).toBeVisible()
    },
    'a role with a table opened and changed': async (page) => {
      await page.goto(`${workspaceUrl}/settings/roles`)
      await page.getByRole('link', { name: /^Viewer/ }).click()
      await page.getByRole('button', { name: 'Deals', exact: true }).click()
      await expect(page.getByRole('button', { name: /^Company in Deals/ })).toBeVisible()
      await page.getByRole('button', { name: /^Deletes records in Deals/ }).click()
      await page.getByRole('option', { name: 'All' }).click()
      await expect(page.getByText('Unsaved changes')).toBeVisible()
    },
    'a new role': async (page) => {
      await page.goto(`${workspaceUrl}/settings/roles`)
      await page.getByRole('link', { name: 'New role' }).click()
      await expect(page.getByRole('heading', { name: 'New role' })).toBeVisible()
    },
    'workspace members': async (page) => {
      await seedMembersOf(workspaceId)
      await page.goto(`${workspaceUrl}/settings/members`)
      await expect(page.getByRole('button', { name: /^Revoke invitation/ })).toBeVisible()
    },
    'the invitation form': async (page) => {
      await page.goto(`${workspaceUrl}/settings/members`)
      await page.getByRole('button', { name: 'Invite member' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
    },
    'the transfer form': async (page) => {
      await seedMembersOf(workspaceId)
      await page.goto(`${workspaceUrl}/settings/danger`)
      await page.getByRole('button', { name: 'Transfer ownership' }).click()
      await expect(page.getByRole('dialog').getByLabel('New owner')).toBeVisible()
    },
    'incoming invitations': async (page) => {
      const stranger = await createStranger()
      const viewer = await prisma.workspaceRole.findUniqueOrThrow({
        where: { workspaceId_name: { workspaceId: stranger.workspace.id, name: 'Viewer' } },
        select: { id: true },
      })
      await prisma.workspaceInvitation.create({
        data: {
          workspaceId: stranger.workspace.id,
          email: E2E_USER.email,
          roleId: viewer.id,
          invitedById: stranger.id,
          expiresAt: IN_A_WEEK(),
        },
      })
      await page.goto('/invitations')
      await expect(page.getByRole('button', { name: /^Accept the invitation/ })).toBeVisible()
    },
    'the workspace danger zone': async (page) => {
      await page.goto(`${workspaceUrl}/settings/danger`)
      await page.getByRole('button', { name: 'Delete workspace' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
    },
  }

  for (const [name, open] of Object.entries(screens)) {
    test(`${name} has no serious or critical accessibility violations`, async ({ page }) => {
      await open(page)

      expect(await axeViolations(page)).toEqual([])
    })

    test(`${name} has no target below 24×24`, async ({ page }) => {
      await open(page)

      expect(await undersizedTargets(page)).toEqual([])
    })
  }
})

test.describe('the component showcase', () => {
  const SUBPAGES = ['buttons', 'inputs', 'select', 'display', 'layout', 'navigation', 'overlays']

  for (const subpage of SUBPAGES) {
    const open = async (page: Page) => {
      await page.goto(`/ui-test/${subpage}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    }

    test(`/ui-test/${subpage} has no serious or critical accessibility violations`, async ({
      page,
    }) => {
      await open(page)

      expect(await axeViolations(page)).toEqual([])
    })

    test(`/ui-test/${subpage} has no target below 24×24`, async ({ page }) => {
      await open(page)

      expect(await undersizedTargets(page)).toEqual([])
    })
  }
})

const FOCUS = 'rgb(44, 150, 101)'
const HALO = '230, 242, 235'

const focusState = (locator: Locator) =>
  locator.evaluate((element) => {
    const { outlineStyle, outlineWidth, outlineColor, boxShadow, borderColor } =
      getComputedStyle(element)
    return {
      outlineStyle,
      width: Number.parseFloat(outlineWidth),
      outlineColor,
      boxShadow,
      borderColor,
    }
  })

test('a focused field recolours its border, and takes no ring', async ({ page, seedTable }) => {
  const table = await seedTable('Deals', FIELDS, ROWS)

  await page.goto(table.url)
  const search = page.getByRole('textbox', { name: 'Search this table' })
  await search.focus()

  const state = await focusState(search)

  expect(state.borderColor).toBe(FOCUS)
  expect(state.outlineStyle).toBe('none')
  expect(state.boxShadow).toContain(HALO)
})

test('a focused button takes the ring, since it has no border to recolour', async ({
  page,
  seedTable,
}) => {
  const table = await seedTable('Deals', FIELDS, ROWS)

  await page.goto(table.url)
  // `:focus-visible` does not match a script focus after a click
  await page.keyboard.press('Tab')
  await page.getByRole('button', { name: 'Add record' }).first().focus()

  const state = await focusState(page.getByRole('button', { name: 'Add record' }).first())

  expect(state.outlineStyle).toBe('solid')
  expect(state.width).toBeGreaterThan(0)
  expect(state.outlineColor).toBe(FOCUS)
  expect(state.boxShadow).toContain(HALO)
})

test('the filter-summary chip’s remove button sits exactly on the floor', async ({
  page,
  seedTable,
}) => {
  const table = await seedTable('Deals', FIELDS, ROWS)

  await page.goto(`${table.url}?stage=Won`)

  const remove = page.getByRole('button', { name: /Remove the Stage filter/i })
  const box = await remove.boundingBox()

  expect(box).not.toBeNull()
  expect(Math.round(box!.width)).toBe(24)
  expect(Math.round(box!.height)).toBe(24)
})
