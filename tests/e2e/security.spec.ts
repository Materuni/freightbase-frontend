import { expect, test, type Page } from "@playwright/test";
import { workspaceUrl } from "../../src/lib/tenant";
import { api } from "../../src/lib/api";
import { apiBase } from "../../src/lib/tenant";
import { useAuth } from "../../src/lib/auth";

async function signInLocally(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("freightbase-auth", JSON.stringify({ version: 2, state: {
      access: "test-access", refresh: "test-refresh", email: "owner@example.test",
      displayName: "Test owner", tenantName: "Test workspace", role: "owner",
    } }));
  });
  await page.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const data = path === "/api/v1/auth/me/"
      ? { role: "owner", archetype: "finance", schema_status: "ready", email: "owner@example.test", display_name: "Test owner" }
      : path === "/api/v1/auth/workspace-status/"
        ? { schema_status: "ready", needs_company_setup: false }
        : path === "/api/v1/analytics/"
          ? { kpis: null, monthly_revenue: [], recent_invoices: [] }
          : path === "/api/v1/invoices/receivables/" ? { aging: [] } : [];
    return route.fulfill({ json: data });
  });
}

test("prints report titles, headers and cells as text rather than executable HTML", async ({ page }) => {
  await signInLocally(page);
  const title = '</title><script>window.__injected=true</script><title>Malicious report';
  const header = '<img src=x onerror="window.__injected=true">';
  const cell = '<svg onload="window.__injected=true"></svg>';
  await page.route("**/api/v1/reports/", (route) => route.fulfill({ json: [{
    id: "report-1", report_type: "clients", report_name: title, status: "completed",
    file_url: null, row_count: 1, requested_by_email: "owner@example.test", error_message: "", created_at: "2026-12-01T00:00:00Z",
  }] }));
  await page.route("**/api/v1/reports/report-1/download/", (route) => route.fulfill({
    contentType: "text/csv", body: `Name,${header.replaceAll('"', '""').replace(/^/, '"').replace(/$/, '"')}\n"${cell.replaceAll('"', '""')}",Amina & Co`,
  }));
  await page.addInitScript(() => {
    const open = window.open.bind(window);
    window.open = (...args: Parameters<typeof window.open>) => {
      const popup = open(...args);
      if (popup) popup.print = () => {};
      return popup;
    };
  });
  await page.goto("/reports");
  await expect(page.getByRole("cell", { name: title, exact: true })).toBeVisible();
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Print", exact: true }).click();
  const popup = await popupPromise;
  await expect(popup.getByRole("heading")).toHaveText(title);
  await expect(popup.getByRole("columnheader").nth(1)).toHaveText(header);
  await expect(popup.getByRole("cell").first()).toHaveText(cell);
  expect(await popup.evaluate(() => Boolean((window as Window & { __injected?: boolean }).__injected))).toBe(false);
  await expect(popup.locator("script, img, svg")).toHaveCount(0);
  expect(await popup.evaluate(() => window.opener)).toBeNull();
});

for (const link of ["javascript:window.__injected=true", "java\nscript:window.__injected=true", "//attacker.example/phishing", "/\\attacker.example/phishing"]) {
  test(`does not navigate to an unsafe notification URL: ${JSON.stringify(link)}`, async ({ page }) => {
    await signInLocally(page);
    await page.route("**/api/v1/notifications/", (route) => route.fulfill({ json: {
      unread_count: 0, results: [{ id: "notification-1", title: "Unsafe notification", body: "A notification", link, read_at: "2026-12-01T00:00:00Z", created_at: "2026-12-01T00:00:00Z" }],
    } }));
    await page.goto("/reports");
    await page.locator("button:has(> span.relative > svg)").click();
    await page.getByRole("button", { name: /Unsafe notification/ }).click();
    await expect(page).toHaveURL(/\/reports$/);
    expect(await page.evaluate(() => Boolean((window as Window & { __injected?: boolean }).__injected))).toBe(false);
  });
}

for (const contentType of ["text/html", "image/svg+xml", "application/pdf"]) {
  test(`rejects active HTML disguised as a PDF preview (${contentType})`, async ({ page }) => {
    await signInLocally(page);
    await page.route("**/api/v1/salaries/projected-eom/?*", (route) => route.fulfill({ json: {
      month: 12, year: 2026, employees: [], summary: { total_employees: 0, total_base_salary: "0", total_deductions: "0", total_bonuses: "0", total_net_salary: "0", currency: "TZS", currencies: ["TZS"], by_currency: {} },
    } }));
    await page.route("**/api/v1/salaries/projected-eom/preview/?*", (route) => route.fulfill({
      contentType, body: '<html><script>window.opener.__injected=true</script></html>',
    }));
    await page.goto("/finance/projected-eom");
    await page.getByRole("button", { name: "Preview PDF" }).click();
    await expect(page.getByText("PDF preview failed.", { exact: true })).toBeVisible();
    expect(page.context().pages()).toHaveLength(1);
  });
}

for (const subdomain of ["attacker.example/#", "attacker.example?", "user@attacker.example/", "../evil", "a/b", "api", "www", "a".repeat(64)]) {
  test(`rejects a handoff hostname injection: ${subdomain}`, () => {
    expect(() => workspaceUrl(subdomain)).toThrow();
  });
}

test("preserves valid workspace hostnames", () => {
  expect(new URL(workspaceUrl("amina-logistics")).hostname).toBe("amina-logistics.localhost");
});

for (const url of ["https://attacker.example/steal", "//attacker.example/steal", "/\\attacker.example/steal", "/..//attacker.example/steal", `${apiBase()}//attacker.example/steal`]) {
  test(`rejects an external API URL before attaching credentials or sending a request: ${url}`, async () => {
    await expect(api.get(url, {
      adapter: async (config) => ({ config, status: 200, statusText: "OK", headers: {}, data: "Transport must not be reached" }),
    })).rejects.toThrow();
  });
}


test("handoff rejects a backslash external redirect after exchanging the code", async ({ page }) => {
  await signInLocally(page);
  await page.route("**/api/v1/auth/handoff/", (route) => route.fulfill({ json: {
    access: "test-access", refresh: "test-refresh", email: "owner@example.test", role: "owner", archetype: "finance",
  } }));
  await page.goto("/handoff?code=test-code&next=" + encodeURIComponent("/\\attacker.example/phishing"));
  await expect(page).toHaveURL(/\/dashboard$/);
});


test("keeps valid API requests on the configured origin with workspace credentials", async () => {
  useAuth.getState().setSession({ access: "test-workspace-token", refresh: "test-refresh" });
  try {
    const response = await api.get("/api/v1/reports/?page=2", {
      adapter: async (config) => ({ config, status: 200, statusText: "OK", headers: {}, data: {
        url: api.getUri(config), authorization: config.headers.Authorization,
      } }),
    });
    expect(response.data.url).toBe(`${apiBase()}/api/v1/reports/?page=2`);
    expect(response.data.authorization).toBe("Bearer test-workspace-token");
  } finally { useAuth.getState().logout(); }
});

test("opens a valid internal notification link", async ({ page }) => {
  await signInLocally(page);
  await page.route("**/api/v1/notifications/", (route) => route.fulfill({ json: {
    unread_count: 0, results: [{ id: "notification-1", title: "Report ready", body: "A notification", link: "/reports?ready=1", read_at: "2026-12-01T00:00:00Z", created_at: "2026-12-01T00:00:00Z" }],
  } }));
  await page.goto("/reports");
  await page.locator("button:has(> span.relative > svg)").click();
  await page.getByRole("button", { name: /Report ready/ }).click();
  await expect(page).toHaveURL(/\/reports\?ready=1$/);
  await expect(page.getByRole("heading", { name: "Reports", exact: true })).toBeVisible();
});

test("opens a valid PDF preview without an opener and releases its object URL", async ({ page }) => {
  await signInLocally(page);
  await page.route("**/api/v1/salaries/projected-eom/?*", (route) => route.fulfill({ json: {
    month: 12, year: 2026, employees: [], summary: { total_employees: 0, total_base_salary: "0", total_deductions: "0", total_bonuses: "0", total_net_salary: "0", currency: "TZS", currencies: ["TZS"], by_currency: {} },
  } }));
  await page.route("**/api/v1/salaries/projected-eom/preview/?*", (route) => route.fulfill({
    contentType: "application/pdf", body: "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF",
  }));
  await page.goto("/finance/projected-eom");
  await page.clock.install();
  await page.evaluate(() => {
    const state = { opened: [] as unknown[], revoked: [] as string[] };
    (window as Window & { __preview?: typeof state }).__preview = state;
    // Keep the real Blob implementation; intercept browser PDF-viewer launch.
    window.open = (...args: Parameters<typeof window.open>) => { state.opened = args; return null; };
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.revokeObjectURL = (url: string) => { state.revoked.push(url); revoke(url); };
  });
  await page.getByRole("button", { name: "Preview PDF" }).click();
  const preview = () => page.evaluate(() => (window as Window & { __preview?: { opened: string[]; revoked: string[] } }).__preview!);
  await expect.poll(async () => (await preview()).opened.length).toBe(3);
  const opened = (await preview()).opened;
  expect(opened[0]).toMatch(/^blob:/);
  expect(opened.slice(1)).toEqual(["_blank", "noopener,noreferrer"]);
  expect(await page.evaluate(async (url) => {
    const response = await fetch(url);
    return { type: response.headers.get("content-type"), signature: (await response.text()).slice(0, 5) };
  }, opened[0])).toEqual({ type: "application/pdf", signature: "%PDF-" });
  await page.clock.fastForward(60_000);
  expect((await preview()).revoked).toContain(opened[0]);
});
