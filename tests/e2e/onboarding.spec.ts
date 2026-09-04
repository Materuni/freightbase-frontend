import { expect, test } from "@playwright/test";

test("reveals password progressively and retries completion without reusing OTP", async ({ page }) => {
  let verifyCalls = 0;
  let completionCalls = 0;

  await page.route("**/api/v1/auth/register/", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ onboarding_token: "test-token", onboarding_step: "phone", workspace_status: "pending", subdomain: "amina" }),
  }));
  await page.route("**/api/v1/auth/otp/request/", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/v1/auth/otp/verify/", (route) => {
    verifyCalls += 1;
    return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
  await page.route("**/api/v1/auth/onboarding/complete/", (route) => {
    completionCalls += 1;
    if (completionCalls === 1) return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ detail: "Temporarily unavailable" }) });
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ handoff_code: "handoff", subdomain: "amina", workspace_domain: "amina.example.test", workspace_status: "pending" }),
    });
  });
  await page.route("**/api/v1/auth/workspace-status/", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ schema_status: "pending" }),
  }));

  await page.goto("/register");
  await expect(page.getByRole("textbox", { name: "Password", exact: true })).toHaveCount(0);
  await page.getByLabel("Full name").fill("Amina Hassan");
  await page.getByLabel("Work email").fill("amina@example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("textbox", { name: "Password", exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "Password", exact: true }).fill("SecurePass123!");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("Phone number").fill("+255712345678");
  await page.getByRole("button", { name: /Send code/ }).click();
  await page.getByLabel("Verification code").fill("123456");
  await page.getByRole("button", { name: "Verify and create workspace" }).click();

  await expect(page.getByText("Temporarily unavailable")).toBeVisible();
  await page.getByRole("button", { name: "Continue creating workspace" }).click();
  await expect(page.getByText("Setting up your workspace…")).toBeVisible();
  expect(verifyCalls).toBe(1);
  expect(completionCalls).toBe(2);
});

test("registration recovery resumes a verified onboarding session", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("shehena_onboarding", JSON.stringify({
    token: "saved-token", subdomain: "saved", email: "saved@example.com", phone: "+255700000000", verified: true,
  })));
  await page.route("**/api/v1/auth/onboarding/complete/", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ detail: "Still preparing" }) }));
  await page.goto("/register");
  await expect(page.getByRole("button", { name: "Continue creating workspace" })).toBeVisible();
});
