import { confirmDeletion, expect, test } from '~~/test/e2e/setup/fixtures'
import type { ISeededTable } from '~~/test/e2e/setup/fixtures'

test.describe('every field type', () => {
  let table: ISeededTable

  test.beforeEach(async ({ seedTable }) => {
    table = await seedTable('Deals', [
      { key: 'company', type: 'TEXT', name: 'Company' },
      { key: 'contact_email', type: 'EMAIL', name: 'Contact email' },
      { key: 'contact_phone', type: 'PHONE', name: 'Contact phone' },
      { key: 'website', type: 'URL', name: 'Website' },
      { key: 'payload', type: 'JSON', name: 'Payload' },
      { key: 'asset_tag', type: 'BARCODE', name: 'Asset tag' },
      { key: 'contract_value', type: 'NUMBER', name: 'Contract value' },
      { key: 'fit', type: 'RATING', name: 'Fit' },
      { key: 'call_length', type: 'DURATION', name: 'Call length' },
      { key: 'active', type: 'BOOLEAN', name: 'Active' },
      { key: 'signed_on', type: 'DATE', name: 'Signed on' },
      { key: 'kickoff_at', type: 'DATETIME', name: 'Kickoff at' },
      { key: 'call_window', type: 'TIME', name: 'Call window' },
      {
        key: 'stage',
        type: 'SELECT',
        name: 'Stage',
        options: {
          choices: [
            { value: 'Won', color: 'green' },
            { value: 'Lost', color: 'red' },
          ],
        },
      },
    ])
  })

  test('creates a record filling in each type', async ({ page }) => {
    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()

    await page.getByLabel('Company').fill('Acme')
    await page.getByLabel('Contact email').fill('anna@acme.example')
    await page.getByLabel('Contact phone').fill('+44 20 7946 0018')
    await page.getByLabel('Website').fill('https://acme.example/pricing')
    await page.getByLabel('Payload').fill('{"seats":12}')
    await page.getByLabel('Asset tag').fill('ACME-0042')
    await page.getByLabel('Contract value').fill('1200')
    await page
      .getByRole('radiogroup', { name: 'Fit' })
      .getByRole('radio', { name: '3 of 5' })
      .click()
    await page.keyboard.press('ArrowRight')
    await page.getByLabel('Call length').fill('90')
    await page.getByLabel('Active').check()
    await page.getByLabel('Signed on').fill('2026-03-04')
    await page.getByLabel('Kickoff at').fill('2026-03-10T09:30')
    await page.getByLabel('Call window').fill('16:45')
    await page.getByLabel('Stage').click()
    await page.getByRole('option', { name: 'Won', exact: true }).click()

    await page.getByRole('button', { name: 'Create record' }).click()

    const row = page.getByRole('row').filter({ hasText: 'Acme' })
    await expect(row.getByRole('link', { name: 'anna@acme.example' })).toHaveAttribute(
      'href',
      'mailto:anna@acme.example',
    )
    await expect(row.getByRole('link', { name: '+44 20 7946 0018' })).toHaveAttribute(
      'href',
      'tel:+442079460018',
    )
    await expect(row.getByRole('link', { name: 'acme.example/pricing' })).toHaveAttribute(
      'target',
      '_blank',
    )
    await expect(row).toContainText('{ "seats": 12 }')
    await expect(row).toContainText('ACME-0042')
    await expect(row).toContainText('1,200')
    await expect(row.getByRole('img', { name: '4 of 5' })).toBeVisible()
    await expect(row).toContainText('1h 30m')
    await expect(row).toContainText('Yes')
    await expect(row).toContainText('04 Mar 2026')
    await expect(row).toContainText('10 Mar 2026, 09:30')
    await expect(row).toContainText('16:45')
    await expect(row).toContainText('Won')
  })

  test('draws a barcode in the record’s detail', async ({ page }) => {
    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByLabel('Company').fill('Acme')
    await page.getByLabel('Asset tag').fill('ACME-0042')
    await page.getByRole('button', { name: 'Create record' }).click()

    await page.getByRole('link', { name: 'View record' }).click()

    await expect(
      page.getByRole('dialog').getByRole('img', { name: 'QR code for ACME-0042' }),
    ).toBeVisible()
  })

  test('edits a record, and the table shows the new value', async ({ page }) => {
    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByLabel('Company').fill('Acme')
    await page.getByRole('button', { name: 'Create record' }).click()
    await expect(page.getByRole('cell', { name: 'Acme' })).toBeVisible()

    await page.getByRole('button', { name: 'Edit record' }).click()
    await page.getByLabel('Company', { exact: true }).fill('Acme Renamed')
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByRole('cell', { name: 'Acme Renamed' })).toBeVisible()
    await expect(page.getByRole('cell', { name: 'Acme', exact: true })).toBeHidden()
  })

  test('deletes a record only after confirming', async ({ page }) => {
    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByLabel('Company').fill('Acme')
    await page.getByRole('button', { name: 'Create record' }).click()
    await expect(page.getByRole('cell', { name: 'Acme' })).toBeVisible()

    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Delete record' }).click()
    await page.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByRole('cell', { name: 'Acme' })).toBeVisible()

    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Delete record' }).click()
    await confirmDeletion(page)

    await expect(page.getByRole('cell', { name: 'Acme' })).toBeHidden()
  })

  test('the row menu is keyboard-operable and returns focus', async ({ page }) => {
    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByLabel('Company').fill('Acme')
    await page.getByRole('button', { name: 'Create record' }).click()
    await expect(page.getByRole('cell', { name: 'Acme' })).toBeVisible()

    const trigger = page.getByRole('button', { name: 'More actions' })
    await trigger.focus()
    await page.keyboard.press('Enter')

    const item = page.getByRole('menuitem', { name: 'Delete record' })
    await expect(item).toBeFocused()

    await page.keyboard.press('Escape')

    await expect(page.getByRole('menu')).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(page.getByRole('cell', { name: 'Acme' })).toBeVisible()
  })

  test('shows an unfilled value as Not set rather than blank', async ({ page }) => {
    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByLabel('Company').fill('Sparse')
    await page.getByRole('button', { name: 'Create record' }).click()

    const row = page.getByRole('row').filter({ hasText: 'Sparse' })
    await expect(row).toContainText('Not set')
  })

  test('refuses a web address that is not http or https', async ({ page }) => {
    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()

    await page.getByLabel('Website').fill('javascript:alert(1)')
    await page.getByRole('button', { name: 'Create record' }).click()

    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(
      page.getByText('Enter a web address starting with http:// or https://'),
    ).toBeVisible()
  })

  test('will not let letters into a number field at all', async ({ page }) => {
    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()

    const value = page.getByLabel('Contract value')
    await expect(value).toHaveAttribute('type', 'number')

    await value.pressSequentially('not a number')
    await expect(value).toHaveValue('')

    // Cleared first: the control keeps the rejected text in its buffer
    await value.fill('')
    await value.pressSequentially('1200')
    await expect(value).toHaveValue('1200')
  })
})

test.describe('display options', () => {
  test('a record goes through each option’s own control', async ({ page, seedTable }) => {
    const table = await seedTable('Deals', [
      { key: 'company', type: 'TEXT', name: 'Company' },
      { key: 'notes', type: 'TEXT', name: 'Notes', options: { multiline: true } },
      {
        key: 'price',
        type: 'NUMBER',
        name: 'Price',
        options: { numberFormat: 'currency', currency: 'EUR' },
      },
      { key: 'billed_in', type: 'DATE', name: 'Billed in', options: { datePrecision: 'month' } },
      { key: 'signed', type: 'BOOLEAN', name: 'Signed', options: { canBeUnset: true } },
    ])

    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()

    await page.getByLabel('Company').fill('Acme')
    await page.getByLabel('Notes').fill('First line\nSecond line')
    await page.getByLabel('Price').fill('1250.5')
    await page.getByLabel('Billed in').fill('2026-03')
    const signed = page.getByRole('radiogroup', { name: 'Signed' })
    await expect(signed.getByRole('radio', { name: 'Not set' })).toBeChecked()
    await signed.getByRole('radio', { name: 'No', exact: true }).click()

    await page.getByRole('button', { name: 'Create record' }).click()

    const row = page.getByRole('row').filter({ hasText: 'Acme' })
    await expect(row).toContainText('€1,250.50')
    await expect(row).toContainText('Mar 2026')
    await expect(row).toContainText('No')
    await expect(row).toContainText('First line Second line')
  })
})

test.describe('people', () => {
  test('a member is picked by name, and the author fills itself in', async ({
    page,
    seedTable,
  }) => {
    const table = await seedTable('Deals', [
      { key: 'company', type: 'TEXT', name: 'Company' },
      { key: 'lead', type: 'MEMBER', name: 'Lead' },
      { key: 'added_by', type: 'AUTHOR', name: 'Added by' },
    ])

    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()

    await expect(page.getByRole('dialog').getByText('Added by')).toBeHidden()
    await page.getByLabel('Company').fill('Acme')
    await page.getByLabel('Lead').click()
    await page.getByRole('option', { name: 'E2E User' }).click()
    await page.getByRole('button', { name: 'Create record' }).click()

    const row = page.getByRole('row').filter({ hasText: 'Acme' })
    await expect(row.getByText('E2E User')).toHaveCount(2)
  })
})

test.describe('a file', () => {
  test('is uploaded in the form, attached on save, and downloads from the table', async ({
    page,
    seedTable,
  }) => {
    const table = await seedTable('Deals', [
      { key: 'company', type: 'TEXT', name: 'Company' },
      { key: 'contract', type: 'FILE', name: 'Contract' },
    ])

    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByLabel('Company').fill('Acme')
    await page
      .getByRole('dialog')
      .locator('input[type="file"]')
      .setInputFiles({
        name: 'contract.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('signed'),
      })
    await expect(page.getByRole('button', { name: 'Remove contract.txt' })).toBeVisible()
    await page.getByRole('button', { name: 'Create record' }).click()

    const link = page.getByRole('row').filter({ hasText: 'Acme' }).getByRole('link', {
      name: 'contract.txt',
    })
    await expect(link).toBeVisible()

    const response = await page.request.get((await link.getAttribute('href')) ?? '')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-disposition']).toMatch(
      /^attachment; filename="contract.txt"/,
    )
    expect(await response.text()).toBe('signed')
  })
})

test.describe('an image', () => {
  test('is shown as a thumbnail once uploaded, and refuses what is not an image', async ({
    page,
    seedTable,
  }) => {
    const table = await seedTable('Deals', [
      { key: 'company', type: 'TEXT', name: 'Company' },
      { key: 'photo', type: 'IMAGE', name: 'Photo' },
    ])
    const PNG = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64',
    )

    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByLabel('Company').fill('Acme')
    const fileInput = page.getByRole('dialog').locator('input[type="file"]')

    await fileInput.setInputFiles({
      name: 'logo.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from('<svg/>'),
    })
    await expect(page.getByText('logo.svg: Upload a PNG, JPEG, GIF or WebP image')).toBeVisible()

    await fileInput.setInputFiles({ name: 'dot.png', mimeType: 'image/png', buffer: PNG })
    await expect(page.getByRole('button', { name: 'Remove dot.png' })).toBeVisible()
    await page.getByRole('button', { name: 'Create record' }).click()

    const thumbnail = page
      .getByRole('row')
      .filter({ hasText: 'Acme' })
      .getByRole('img', { name: 'dot.png' })
    await expect(thumbnail).toBeVisible()
    await expect
      .poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(1)
  })
})

test.describe('a required field', () => {
  test('blocks the form until it is filled, naming the field', async ({ page, seedTable }) => {
    const table = await seedTable('Deals', [
      { key: 'company', type: 'TEXT', name: 'Company', required: true },
    ])

    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByRole('button', { name: 'Create record' }).click()

    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText('Company is required')).toBeVisible()
  })

  test('is a no-op on a checkbox', async ({ page, seedTable }) => {
    const table = await seedTable('Deals', [
      { key: 'active', type: 'BOOLEAN', name: 'Active', required: true },
    ])

    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByRole('button', { name: 'Create record' }).click()

    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByRole('cell', { name: 'No', exact: true })).toBeVisible()
  })
})

test.describe('a multi-value field', () => {
  test('holds several values, and reads Not set once cleared', async ({ page, seedTable }) => {
    const table = await seedTable(
      'Deals',
      [
        {
          key: 'tags',
          type: 'SELECT',
          name: 'Tags',
          options: {
            choices: [
              { value: 'urgent', color: 'red' },
              { value: 'renewal', color: 'blue' },
            ],
            multiple: true,
          },
        },
      ],
      [{ tags: ['urgent', 'renewal'] }, { tags: [] }],
    )

    await page.goto(table.url)

    await expect(page.getByRole('row').filter({ hasText: 'urgent' })).toContainText('renewal')
    await expect(page.getByRole('cell', { name: 'Not set' })).toBeVisible()
  })

  test('fails per-field when required and nothing is chosen', async ({ page, seedTable }) => {
    const table = await seedTable('Deals', [
      {
        key: 'tags',
        type: 'SELECT',
        name: 'Tags',
        required: true,
        options: { choices: [{ value: 'urgent', color: 'red' }], multiple: true },
      },
    ])

    await page.goto(table.url)
    await page.getByRole('button', { name: 'Add record' }).first().click()
    await page.getByRole('button', { name: 'Create record' }).click()

    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText('Tags is required')).toBeVisible()
  })
})
