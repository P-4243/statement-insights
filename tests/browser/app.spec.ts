import { expect, test } from "@playwright/test";

test("opens the browser-only app shell", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Statement Insights");
  await expect(page.getByRole("heading", { name: "Statement Insights" })).toBeVisible();
  await expect(page.getByText("Your statements stay in this browser.")).toBeVisible();
});
