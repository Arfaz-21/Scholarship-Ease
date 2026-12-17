import { test, expect } from '@playwright/test'
const button = (page, name) => page.getByRole('button', { name, exact: true })
async function wizard(page) {
  await page.goto('/scholarship')
  await page.getByRole('button', { name: /UG Undergraduate/ }).click()
  await page
    .getByRole('combobox', { name: 'Course' })
    .selectOption({ label: 'B.Tech / BE' })
  await page.getByRole('combobox', { name: 'Study year' }).selectOption('1')
  await page.screenshot({
    path: test.info().outputPath('education.png'),
    fullPage: true,
  })
  await button(page, 'Continue').click()
  await button(page, 'Up to ₹1 lakh').click()
  await button(page, 'Continue').click()
  await button(page, 'Category II-A').click()
  await button(page, 'Find scholarships').click()
  await expect(
    page.getByText('SSP · Backward classes fee reimbursement', { exact: true }),
  ).toBeVisible()
}
test('guest compares, registers, imports without exact income and resumes after login', async ({
  page,
}) => {
  const names = []
  page.on('pageerror', (error) => names.push(error.message))
  await wizard(page)
  await page.screenshot({ path: test.info().outputPath('results.png') })
  const boxes = page.getByRole('checkbox')
  await boxes.nth(0).check()
  await boxes.nth(1).check()
  await button(page, 'Compare (2/3)').click()
  await expect(page.getByText('Compare your shortlist')).toBeVisible()
  await button(page, 'Hide comparison (2/3)').click()
  await button(page, 'National').click()
  const card = page
    .locator('article')
    .filter({ hasText: 'AICTE Pragati · Technical degree' })
  await card.getByText('View details').click()
  await expect(page.getByText(/Student window/)).toBeVisible()
  await button(page, 'Apply now').click()
  const url = page.url()
  expect(url).toMatch(/apply\/pragati-2026-degree$/)
  const name = 'finder' + Date.now()
  async function login(register) {
    if (register) await button(page, 'Create account').click()
    await page.locator('[name=username]').fill(name)
    await page.locator('[name=password]').fill('grade-sample-password')
    await button(page, register ? 'Register' : 'Sign in').click()
    await expect(page.getByText(/Continue with AICTE Pragati/)).toBeVisible()
  }
  await login(true)
  await button(page, 'Confirm and save').click()
  await expect(page.getByText(/Saved. Check your updated/)).toBeVisible()
  await button(page, 'Profile').click()
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('II-A')
  await expect(page.getByLabel(/Income.*annual/).first()).toHaveValue('')
  await button(page, 'Sign out').click()
  await login(false)
  await button(page, 'Continue without importing').click()
  await button(page, 'Discover').click()
  await expect(page.getByText(/Vidyasiri/).first()).toBeVisible()
  expect(names).toEqual([])
})
test('mobile edits, state preparation, no matches and back navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await wizard(page)
  await page.screenshot({ path: test.info().outputPath('results.png') })
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await page
    .locator('article')
    .filter({ hasText: 'Vidyasiri' })
    .getByText('View details')
    .click()
  await button(page, 'Prepare documents').click()
  await button(page, 'Back to finder').click()
  await button(page, 'All results').click()
  await button(page, 'UG · Edit').click()
  await page.getByRole('button', { name: /School Up to/ }).click()
  await button(page, 'Continue').click()
  await button(page, 'Continue').click()
  await button(page, 'Find scholarships').click()
  await expect(page.getByText(/No matches in this catalogue/)).toBeVisible()
  await button(page, 'See all listings').click()
  await expect(page.getByText(/SSP · ST/).first()).toBeVisible()
  await button(page, 'Start over').click()
  await expect(button(page, 'Continue')).toBeDisabled()
})
