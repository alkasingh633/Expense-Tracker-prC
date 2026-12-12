import { expect, test } from "@playwright/test";

test("register, add a transaction, and delete it with undo", async ({
  page,
}) => {
  const stamp = Date.now();
  const email = `smoke-${stamp}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Smoke Test");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Strong-test-123");
  await page.getByLabel("Confirm password").fill("Strong-test-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.getByRole("button", { name: "Add transaction" }).first().click();
  await page.getByLabel("Title").fill("Smoke test groceries");
  await page.getByLabel("Amount (INR)").fill("125.50");
  await page.getByRole("button", { name: "Add transaction" }).last().click();
  await expect(page.getByText("Smoke test groceries")).toBeVisible();
  await page.getByRole("link", { name: "Transactions" }).click();
  await page
    .getByRole("button", { name: "Delete Smoke test groceries" })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Smoke test groceries")).toBeVisible();
});
