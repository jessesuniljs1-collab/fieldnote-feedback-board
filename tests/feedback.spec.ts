import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('submits, filters, searches, deletes and restores feedback', async ({ page }) => {
  await page.getByLabel('Feedback').fill('Keyboard navigation needs a visible focus ring.')
  await page.getByLabel('Bug').check()
  await page.getByRole('button', { name: 'Submit feedback' }).click()
  await expect(page.getByText('Keyboard navigation needs a visible focus ring.')).toBeVisible()
  await expect(page.getByText('5 notes')).toBeVisible()

  await page.getByRole('button', { name: 'Bug', exact: true }).click()
  await page.getByLabel('Search feedback').fill('duplicate')
  await expect(page.getByText('Saving an edited note twice creates a duplicate entry.')).toBeVisible()
  await page.getByRole('button', { name: /Delete feedback: Saving/ }).click()
  await expect(page.getByRole('status')).toContainText('Feedback deleted')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('Saving an edited note twice creates a duplicate entry.')).toBeVisible()
})

test('shows validation and character count', async ({ page }) => {
  await page.getByRole('button', { name: 'Submit feedback' }).click()
  await expect(page.getByRole('alert')).toContainText('Write a short note')
  await page.getByLabel('Feedback').fill('A'.repeat(501))
  await expect(page.getByText('500 / 500')).toBeVisible()
})
