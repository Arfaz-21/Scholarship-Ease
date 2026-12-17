import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'

test('register, upload, compare, sign out and recover saved documents', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const username = 'demo' + Date.now()
  async function credentials() {
    await page.locator('[name=username]').fill(username)
    await page.locator('[name=password]').fill('synthetic-test-pass')
  }
  await page.goto('/scholarship/workspace')
  await button('Create account').click()
  await credentials()
  await button('Register').click()
  async function upload(kind, name) {
    const buffer = execFileSync(
      'python',
      [
        '-c',
        "from benchmark_scholar import CASES,sample; import sys; sys.stdout.buffer.write(sample(CASES[sys.argv[1]][0].replace('Mira Sample',sys.argv[2]),False))",
        kind,
        name,
      ],
      { cwd: '../backend' },
    )
    await page
      .getByRole('combobox', { name: /Document type/ })
      .selectOption({ value: kind })
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer })
    await expect(button('Upload and review')).toBeDisabled()
    await page.getByLabel(/I consent to encrypted/).check()
    await button('Upload and review').click()
    await expect(button('Confirm and save')).toBeVisible()
  }
  await upload('Identity', 'Mira Sample')
  await page.getByLabel(/I checked the document/).check()
  await button('Confirm and save').click()
  await button('Documents').click()
  await upload('Income', 'Tara Sample')
  await expect(page.getByText('Student name differs')).toBeVisible()
  await button('Sign out').click()
  await credentials()
  await button('Sign in').click()
  await button('Documents').click()
  await expect(page.getByText('Student name differs')).toBeVisible()
  expect(errors).toEqual([])
})

test('one combined certificate reads its own RD and recalculates dates', async ({
  page,
}) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('/scholarship/workspace')
  await button('Create account').click()
  await page.locator('[name=username]').fill('combo' + Date.now())
  await page.locator('[name=password]').fill('synthetic-test-pass')
  await button('Register').click()
  const buffer = execFileSync('python', [
    '-c',
    "import sys,pymupdf; d=pymupdf.open(); d.new_page().insert_text((40,60),'INCOME AND CASTE CERTIFICATE\\nStudent name: Maya Example\\nCertificate No: RD0012345678901\\nCategory: II-B\\nAnnual income: 85000\\nIssue date: 03/04/2024'); sys.stdout.buffer.write(d.tobytes())",
  ])
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'random.pdf', mimeType: 'application/pdf', buffer })
  await page.getByLabel(/I consent to encrypted/).check()
  await button('Upload and review').click()
  await expect(page.getByText('Read using PDF text')).toBeVisible()
  await expect(page.getByLabel(/Certificate \/ RD number/)).toHaveValue(
    'RD0012345678901',
  )
  const expires = page.getByLabel(/Expiry date/)
  await expect(expires).toHaveValue('2029-04-02')
  await page.getByLabel('Issue date', { exact: true }).fill('2025-05-10')
  await expect(expires).toHaveValue('2030-05-09')
  await page.getByLabel('Category', { exact: true }).fill('ST')
  await expect(expires).toHaveValue('')
  await page.getByLabel('Category', { exact: true }).fill('II-B')
  await page.getByLabel(/I checked the document/).check()
  await button('Confirm and save').click()
  await expect(page.getByText(/Valid \/ 2030-05-09/)).toBeVisible()
})
