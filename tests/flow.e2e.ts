import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function salon(page: Page) {
  await page.goto("/");
  for (const name of ["Try an example", "Salon website", "Review request"])
    await button(page, name).click();
}
test("keyboard, exclusions, edit, check and copy", async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    let memory = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (t: string) => {
          memory = t;
        },
        readText: async () => memory,
      },
    });
  });
  await page.goto("/");
  const input = page.getByLabel("Client request");
  await input.fill(
    "A bakery website with a gallery and a contact form. No payments. Launch soon.",
  );
  await input.press("Control+Enter");
  await button(page, "“gallery”").click();
  await expect(page.locator("mark")).toHaveText("gallery");
  await button(page, "Edit Gallery").click();
  await page
    .getByRole("textbox", { name: "Finding", exact: true })
    .fill("Photo gallery");
  await button(page, "Save finding").click();
  await button(page, "View outputs").click();
  const brief = page.getByRole("textbox", { name: "Brief" });
  await brief.fill((await brief.inputValue()) + "\nReview by Friday");
  await button(page, "Copy brief").click();
  await expect(page.getByRole("status")).toContainText("Brief copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "Review by Friday",
  );
  await button(page, "Checklist").click();
  await page.getByRole("checkbox", { name: "Photo gallery" }).check();
  await button(page, "Copy checklist").click();
  await expect(page.getByRole("status")).toContainText("Checklist copied");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("☑ Photo gallery");
  expect(text).not.toMatch(/payments/i);
});
test("mobile reply preview, undo and clear", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await salon(page);
  const fits = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(await fits()).toBe(true);
  await button(page, "Compare options").click();
  await button(page, "Keep open").click();
  await page
    .locator("article")
    .filter({ hasText: "How booking works" })
    .getByText("Record reply")
    .click();
  await page
    .getByRole("textbox", { name: "Client reply" })
    .fill("Staff will confirm by phone.");
  await button(page, "Preview change").click();
  await button(page, "Accept change").click();
  await button(page, "View outputs").click();
  expect(await fits()).toBe(true);
  expect(
    await page.getByLabel("Brief", { exact: true }).inputValue(),
  ).toContain("Staff will confirm");
  await button(page, "Questions").click();
  expect(
    await page.getByLabel("Questions", { exact: true }).inputValue(),
  ).not.toContain("reserve a slot");
  await button(page, "Undo").click();
  expect(
    await page.getByLabel("Questions", { exact: true }).inputValue(),
  ).toContain("reserve a slot");
  await button(page, "Clear").click();
  await button(page, "Clear all").click();
  await expect(page.getByLabel("Client request")).toHaveValue("");
});
test("manual copy when clipboard is unavailable", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await salon(page);
  await button(page, "View outputs").click();
  await button(page, "Questions").click();
  await button(page, "Copy questions").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").locator("textarea")).toHaveValue(
    /reserve a slot/,
  );
});
test("exact phrase tag and conflict, safe text and no outgoing requests", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Client request").waitFor();
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page
    .getByLabel("Client request")
    .fill(
      "A site for hikers. Trail planner. No payments. Collect a deposit online. <img src=x>",
    );
  await button(page, "Review request").click();
  await button(page, "“No payments”").click();
  await expect(page.locator("mark")).toHaveCount(2);
  await button(page, "Tag a phrase").click();
  await page.getByLabel("Exact phrase from the original").fill("Trail planner");
  await page
    .getByRole("textbox", { name: "Finding", exact: true })
    .fill("Trail planner");
  await button(page, "Save finding").click();
  await button(page, "View outputs").click();
  await button(page, "Checklist").click();
  await expect(page.locator(".tasks")).toContainText("Trail planner");
  await expect(page.locator(".tasks")).not.toContainText("payments");
  expect(requests).toEqual([]);
});
