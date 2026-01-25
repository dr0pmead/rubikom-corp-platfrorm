import { test, expect } from "@playwright/test";

test("dashboard redirects to login without session", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("dashboard blocks user without webadmin.access", async ({ page }) => {
  await page.route("**/api/access/effective-rights*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        userId: "00000000-0000-0000-0000-000000000000",
        tenantId: "00000000-0000-0000-0000-000000000000",
        permissions: {},
        version: 1,
      }),
    });
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      "rplus_admin_session",
      JSON.stringify({
        accessToken: "x.y.z",
        refreshToken: "x.y.z",
        createdAt: Date.now(),
      }),
    );
  });

  await page.goto("/dashboard");
  await expect(page.getByText("No access")).toBeVisible();
});

test("dashboard allows user with webadmin.access", async ({ page }) => {
  await page.route("**/api/access/effective-rights*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        userId: "00000000-0000-0000-0000-000000000000",
        tenantId: "00000000-0000-0000-0000-000000000000",
        permissions: { "webadmin.access": true },
        version: 2,
      }),
    });
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      "rplus_admin_session",
      JSON.stringify({
        accessToken: "x.y.z",
        refreshToken: "x.y.z",
        createdAt: Date.now(),
      }),
    );
  });

  await page.goto("/dashboard");
  await expect(page.getByText("Admin panel")).toBeVisible();
  await expect(page.getByText("Rights version: 2")).toBeVisible();
});

