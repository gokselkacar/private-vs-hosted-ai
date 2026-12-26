import { test, expect, type Page } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
const proof = path.join(process.env.E ?? path.resolve("../state"), "render");
mkdirSync(proof, { recursive: true });
const d = JSON.parse(
  readFileSync("../evidence/synthetic-study-v1.json", "utf8"),
);
async function fit(p: Page) {
  const issues = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    components: [...document.querySelectorAll("body *")]
      .filter(
        (n) =>
          n.clientWidth !== 0 &&
          n.scrollWidth > n.clientWidth + 3 &&
          getComputedStyle(n).overflowX === "visible",
      )
      .map((n) => [n.tagName, n.className, n.scrollWidth - n.clientWidth])
      .slice(0, 8),
    missing: [...document.images]
      .filter((n) => !n.naturalWidth)
      .map((n) => n.alt),
  }));
  expect(issues).toEqual({ overflow: 0, components: [], missing: [] });
}
test("the saved original and alteration show separate supplier, model and rule evidence", async ({
  page,
}) => {
  await page.goto("/#findings?scope=archive");
  await page.getByRole("link", { name: "Inspect the listing" }).click();
  await expect(page.locator(".caseName")).toContainText("P027");
  await expect(page.locator(".sourcePaper mark")).toHaveText(
    "FITS UP TO 13 INCH",
  );
  await expect(page.locator(".listingText mark")).toHaveText(
    "Laptop sleeve fits up to 13 inch.",
  );
  const card = page.locator(".verdict").filter({ hasText: "GPT-6.2 Sol" });
  await expect(card).toContainText("The pack has a laptop sleeve.");
  await expect(card).toContainText("does not mention a sleeve");
  await page.getByRole("button", { name: "Coating" }).click();
  await expect(page.locator(".listingText mark")).toContainText(
    "No water-resistant coating",
  );
  await page.locator(".switcher").getByText("Altered P028").click();
  await expect(page.locator(".listingText mark")).toContainText("40 L");
  await expect(page.locator(".verification")).toContainText(
    "35 L changed to 40 L",
  );
  await page
    .getByRole("navigation", { name: "Replay stage" })
    .getByText("Decision")
    .click();
  await expect(page.locator(".routePaper")).toContainText("from a template");
  await page.locator(".switcher").getByText("First draft").click();
  await expect(page.locator(".workflowRow")).toHaveCount(2);
  await expect(page.locator(".workflowRow").last()).toContainText(
    "required attribute 'laptop_sleeve' is missing",
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Held for a person" }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.locator(".caseName")).toContainText("P028");
});
test("a filtered alert list matches the underlying recorded signs", async ({
  page,
}) => {
  await page.goto("/#cases?id=P027&list=flags");
  await page
    .locator(".verdict")
    .filter({ hasText: "GPT-6.2 Sol" })
    .getByText(/All \d+ claims/)
    .click();
  const r = page.locator("#claims-sol");
  await expect(r.locator(".claimItem")).toHaveCount(
    d.cases.P027.results.sol.claims.length,
  );
  await r.getByLabel("Verdict").selectOption("flag");
  await r.getByRole("searchbox").fill("sleeve");
  const expected = d.cases.P027.results.sol.claims.filter(
    (c: any) =>
      c.verdict !== "supported" &&
      [c.claim, c.evidence, c.location].join(" ").includes("sleeve"),
  );
  await expect(r.locator(".claimItem")).toHaveCount(expected.length);
  await r.getByRole("button", { name: "Close claims" }).click();
  await page.getByRole("link", { name: "Next listing" }).click();
  await expect(page.locator(".caseName")).toContainText("P029");
  await expect(page.locator(".fullEvidence[open]")).toHaveCount(0);
});
test("the grid, large-target list and keyboard all reach the stored cases", async ({
  page,
}) => {
  await page.goto("/#findings?scope=archive");
  const actual = await page.locator(".squares a").evaluateAll((items) =>
    items.map((a) => ({
      href: a.getAttribute("href"),
      label: a.getAttribute("aria-label"),
    })),
  );
  expect(actual.length).toBe(80);
  actual.forEach((link, i) => {
    const url = new URLSearchParams(link.href!.split("?")[1]);
    const id = url.get("id")!;
    expect(url.get("focus")).toEqual(i < 40 ? "sonnet" : "sol");
    expect(link.label).toContain(
      d.cases[id].results[url.get("focus")!].passed ? "Passed" : "Flagged",
    );
  });
  await page.getByRole("button", { name: /Next disagreement/ }).click();
  await expect(page.locator(".spot")).toContainText("P029");
  const bigger = page.getByRole("link", { name: /Explore 7/ });
  const shortcut = page.getByRole("button", {
    name: "Skip the individual listings",
  });
  await shortcut.focus();
  await page.keyboard.press("Enter");
  await expect(bigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".caseName")).toContainText("P029");
  await page.getByLabel("Case group").selectOption("drafts");
  await expect(page.locator(".railList a")).toHaveCount(60);
  const skipList = page.getByRole("button", {
    name: "Skip to selected listing",
  });
  await skipList.focus();
  await expect(skipList).toBeInViewport();
  expect((await skipList.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.keyboard.press("Enter");
  await expect(page.locator(".caseName h1")).toBeFocused();
  await page.getByLabel("Search this group").fill("BAG-001");
  await expect(page.locator(".railList a")).toHaveCount(1);
});
test("responsive evidence presentation, local assets only", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:7631/") &&
      !r.url().startsWith("data:")
    )
      errors.push(r.url());
  });
  for (const width of [1440, 1280, 1024, 920, 768, 600, 390, 320]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
    await page.goto("/#findings?scope=archive");
    await expect(page.locator(".top")).toContainText("Hosted only");
    await expect(page.locator(".spot .art")).toBeVisible();
    await fit(page);
    if ([1440, 390].includes(width))
      await page.screenshot({
        path: path.join(proof, "app-brief-" + width + ".png"),
        fullPage: true,
      });
    await page.getByRole("link", { name: "Inspect the listing" }).click();
    await expect(page.locator(".caseName")).toContainText("P027");
    await expect(
      page.getByRole("navigation", { name: "Replay stage" }),
    ).toBeVisible();
    await fit(page);
    if ([1440, 390].includes(width))
      await page.screenshot({
        path: path.join(proof, "app-inspector-" + width + ".png"),
        fullPage: true,
      });
    if (width === 390) {
      await page.getByLabel("Selected listing").selectOption("P047");
      await expect(page.locator(".caseName")).toContainText("P047");
      await page.getByRole("button", { name: /Menu/ }).click();
      await page
        .getByRole("navigation", { name: "Study" })
        .getByText("Findings")
        .click();
      await expect(page.locator(".hero")).toBeVisible();
    }
  }
  expect(errors).toEqual([]);
});

test.describe("phone reading order", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  test("a touch user can inspect flagged originals without tapping a tiny cell", async ({
    page,
  }) => {
    await page.goto("/#findings");
    const run = d.pilot.first === 140;
    const cohort = run ? "rejected" : "flags";
    if (run) {
      await page.getByRole("link", { name: /Hosted baseline/ }).tap();
      await expect(page.locator(".hero h1")).toBeInViewport();
      await expect(page.locator(".hero h1")).toContainText("hosted models");
      await expect(page.locator(".top .meta")).toContainText("Hosted only");
      await expect(page.locator(".squares a")).toHaveCount(80);
      await page.getByRole("link", { name: /Add the local pilot/ }).tap();
      await expect(page.locator(".hero h1")).toBeInViewport();
      await expect(page.locator(".squares a")).toHaveCount(120);
    }
    const model = run ? "qwen" : "sol";
    const rows = Object.values<any>(d.cases).filter(
      (c) => c.kind === "original" && c.results[model].passed === false,
    );
    const link = page.getByRole("link", {
      name: run ? /Explore .* local flags/ : /Explore 7 disputed/,
    });
    const bounds = await link.boundingBox();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
    await link.tap();
    await expect(page.getByLabel("Case group")).toHaveValue(cohort);
    await expect(
      page.getByRole("button", { name: "Skip to selected listing" }),
    ).toHaveCount(0);
    const listing = page.getByLabel("Selected listing");
    await expect(listing.locator("option")).toHaveCount(rows.length);
    const index = rows.findIndex(
      (r) => r.id === new URL(page.url()).hash.split("id=")[1].split("&")[0],
    );
    expect(index).toBeGreaterThanOrEqual(0);
    await page.getByRole("link", { name: "Next listing" }).tap();
    await expect(page.locator(".caseName")).toContainText(
      rows[(index + 1) % rows.length].id,
    );
    await page
      .getByRole("navigation", { name: "Replay stage" })
      .getByText("Supplier")
      .tap();
    await expect(page.locator(".supplierNotes")).toBeVisible();
    await page.getByRole("button", { name: "Menu" }).tap();
    await page
      .getByRole("navigation", { name: "Study" })
      .getByText("Costs")
      .tap();
    await page.getByRole("button", { name: "10,000", exact: true }).tap();
    await expect(page.locator("#n")).toHaveValue("10000");
    await expect(page.locator(".costResults")).toContainText("Over capacity");
    await fit(page);
  });
});
