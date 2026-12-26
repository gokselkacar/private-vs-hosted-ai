import { test, expect, type Page } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const proof = path.join(process.env.E ?? path.resolve("../state"), "render");
mkdirSync(proof, { recursive: true });
const data = JSON.parse(
  readFileSync("../evidence/synthetic-study-v1.json", "utf8"),
);
const complete = data.pilot.first === 140;
const compare = "#findings?view=compare";
const cost = "#costs";
const fixture = "http://127.0.0.1:7631/";
const ids = Object.keys(data.cases);

// Long sections are closed at first. Open them before reading inside.
async function unfold(page: Page) {
  const closed = page.locator("details.fold, .costResults details");
  // The new view may still be drawing after a link was clicked.
  await closed.first().waitFor({ state: "attached" });
  await closed.evaluateAll((items) =>
    items.forEach((n) => n.setAttribute("open", "")),
  );
}

async function geometry(page: Page, context: string) {
  const v = await page.evaluate(() => ({
    spill: document.documentElement.scrollWidth - innerWidth,
    items: [...document.querySelectorAll("body *")]
      .filter((node) => {
        const style = getComputedStyle(node);
        return (
          node.clientWidth > 0 &&
          node.scrollWidth - node.clientWidth > 4 &&
          style.overflowX === "visible" &&
          style.position !== "fixed"
        );
      })
      .map((el) => [el.nodeName, el.className, el.scrollWidth - el.clientWidth])
      .slice(0, 8),
  }));
  expect(v, context).toEqual({ spill: 0, items: [] });
}

test("compare isolates rules and the actual population, including the observed clocks", async ({
  page,
}) => {
  await page.goto("/#findings");
  await page.getByRole("link", { name: "Model comparison" }).click();
  const table = page.getByRole("table", { name: "Decision rates" });
  await unfold(page);
  const sonnet = table.locator("tbody tr").filter({ hasText: "Sonnet" });
  await expect(sonnet.locator("td").nth(1).locator("strong")).toHaveText(
    "40 / 40",
  );
  await expect(sonnet.locator(".parts")).toHaveText(
    "30 by the model,10 added by rules",
  );
  await page.getByRole("link", { name: "Model only" }).click();
  await expect(sonnet.locator(".parts")).toHaveCount(0);
  await expect(sonnet.locator("td").nth(1).locator("strong")).toHaveText(
    "30 / 40",
  );
  await expect(sonnet.locator("td").nth(2).locator("strong")).toHaveText(
    "20 / 20",
  );
  await page.getByLabel("Order by").selectOption("pairs");
  await expect(table.locator("tbody tr").first()).toContainText("Sonnet");
  await page.getByRole("button", { name: /GPT-6.2 Sol.*timed/ }).click();
  const id = Object.values<any>(data.cases)
    .filter((c) => c.results.sol)
    .sort((a, b) => a.results.sol.seconds - b.results.sol.seconds)[0].id;
  await expect(page.locator(".ruler a")).toContainText(id);
  await page.locator("#rank").press("End");
  await expect(page.locator(".ruler")).toContainText("80 / 80");
  await page.getByLabel("Count towards cost").selectOption("fees");
  await expect(page.locator(".costRank")).toContainText("$1.19");
  await page.getByLabel("Count towards cost").selectOption("review");
  await page.locator("#seconds").press("Home");
  await expect(page.locator(".costRank")).toContainText("$1.19");
  await page.getByRole("link", { name: "60 first drafts" }).click();
  await expect(table).not.toContainText("GPT-6.2 Sol");
  await expect(table.locator("tbody tr")).toHaveCount(3);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Download checks/ }).click(),
  ]);
  const rows = readFileSync(await download.path(), "utf8")
    .trim()
    .split(/\r?\n/);
  expect(rows.length).toBe(1 + 60 + data.scores.qwen.drafts.attempted);
  expect(
    rows
      .slice(1)
      .every((line) => line.includes('"draft"') && line.includes('"plain"')),
  ).toBeTruthy();
  await page.goBack();
  await expect(page.locator(".matrix")).toBeVisible();
});

test("supplier alerts link to the right population and show the actual notes", async ({
  page,
}) => {
  for (const arm of ["planted", "drafts"]) {
    const examples = Object.values<any>(data.cases).filter(
      (c) =>
        (arm === "planted"
          ? ["original", "altered"].includes(c.kind)
          : c.kind === "draft") &&
        c.results.qwen?.claims.some(
          (claim: any) =>
            claim.verdict !== "supported" && /^supplier/i.test(claim.location),
        ),
    );
    await page.goto("/" + compare + (arm === "drafts" ? "&set=drafts" : ""));
    await unfold(page);
    const group = arm === "planted" ? "sources" : "sourceDrafts";
    const link = page.locator('a[href*="list=' + group + '&"]');
    if (!examples.length) {
      await expect(link).toHaveCount(0);
      continue;
    }
    await expect(link).toContainText(
      examples.length + " of " + data.scores.qwen[arm].ok,
    );
    await link.click();
    await expect(page.getByLabel("Case group")).toHaveValue(group);
    const selected = page.getByLabel("Selected listing");
    expect(
      await selected
        .locator("option")
        .evaluateAll((items) =>
          items.map((item) => (item as HTMLOptionElement).value),
        ),
    ).toEqual(examples.map((c) => c.id));
    for (const c of examples) {
      await page.goto(
        "/#cases?id=" + c.id + "&list=" + group + "&stage=check&focus=qwen",
      );
      await expect(page.locator(".caseName")).toContainText(c.id);
      await expect(page.locator(".sourcePaper mark").last()).toHaveText(
        data.sheets[c.sheet].supplier_notes,
      );
      await expect(page.locator(".chosenVerdict")).toContainText("Qwen");
    }
  }
});

test("costs reflect CAD, actual capacity edges, operations and human corrections", async ({
  page,
}) => {
  await page.goto("/" + cost);
  await unfold(page);
  await page
    .locator(".assumptions summary")
    .filter({ hasText: "Manual review" })
    .click();
  const table = page.getByRole("table", { name: "Monthly scenario costs" });
  const api = table.locator("tbody tr").first();
  const mac = table.locator("tbody tr").nth(2);
  const gpu = table.locator("tbody tr").last();
  await expect(api.locator("td").nth(3)).toHaveText("US$75.80");
  await page.locator("#currency").selectOption("CAD");
  await expect(api.locator("td").nth(3)).toHaveText("$108.75");
  await page.locator("#currency").selectOption("USD");
  await page.getByRole("button", { name: "100,000", exact: true }).click();
  await expect(mac).toContainText("Over capacity");
  await expect(mac.locator("td").nth(3)).toHaveText("N/A");
  await expect(gpu).toContainText("Speed unknown");
  await page.locator("#n").fill("6720");
  await expect(mac).toContainText("Fits assumption");
  await page.locator("#n").fill("6721");
  await expect(mac).toContainText("Over capacity");
  await page.locator("#n").fill("1000");
  await page.locator("#minutes").fill("0");
  await expect(api.locator("td").nth(3)).toHaveText("US$25.80");
  await page.locator("#lrev").fill("110");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(table).toHaveCount(0);
  await page.getByRole("button", { name: /Reset assumptions/ }).click();
  await unfold(page);
  await expect(api.locator("td").nth(3)).toHaveText("US$75.80");
  await page
    .locator(".assumptions summary")
    .filter({ hasText: "Dedicated GPU" })
    .click();
  await page.locator("#gpuRate").fill("1");
  await expect(gpu).toContainText("Over capacity");
  await expect(page.locator(".cross")).toHaveCount(0);
  await page.locator("#gpuRate").fill("6000");
  await expect(gpu).toContainText("Fits assumption");
  await expect(page.locator(".cross")).toHaveCount(1);
  await page.locator(".plans select").selectOption("02");
  await page.getByRole("button", { name: "Totals", exact: true }).click();
  await expect(page.locator(".legendCosts")).toContainText("Local Mac");
  const [save] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Save assumptions/ }).click(),
  ]);
  const file = JSON.parse(readFileSync(await save.path(), "utf8"));
  expect(file.inputs.gpuRate).toBe(6000);
  expect(file.monthlyUSD[3].compute).toBeCloseTo(3229.7, 6);
});

test("cost denominators stay optional, honor quotas and reset with the workload", async ({
  page,
}) => {
  await page.goto("/#costs");
  await page.locator(".unitCosts summary").click();
  const cost = page.locator(".unitAmounts");
  await expect(cost).toContainText("N/A");
  await page.locator("#completed").fill("800");
  await page.locator("#accepted").fill("250");
  await expect(cost).toContainText("US$0.3032");
  await page.locator("#accepted").fill("801");
  await expect(page.locator(".unitCosts [role=alert]")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Save assumptions/ }),
  ).toBeDisabled();
  await page.locator("#accepted").fill("100");
  await page
    .locator(".assumptions summary")
    .filter({ hasText: "API usage" })
    .click();
  await page.locator("#lcap").fill("999");
  await expect(cost.locator("strong")).toHaveText(["N/A", "N/A", "N/A"]);
  await page.locator("#lcap").fill("1000");
  await expect(cost).toContainText("US$0.7580");
  await page.locator("#plan").selectOption("2");
  await expect(page.locator("#accepted")).toHaveValue("");
  await page.locator("#completed").fill("20");
  await page.locator("#n").fill("100");
  await expect(page.locator("#completed")).toHaveValue("");
  await page.setViewportSize({ width: 320, height: 790 });
  await geometry(page, "Unit costs at phone width");
});

test("the boundary follows the role and the chart remains understandable with motion off", async ({
  page,
}) => {
  await page.goto("/#flow");
  const routes = page.getByRole("navigation", { name: "Deployment" });
  const count = await routes.locator("a").count();
  const totals: number[] = [];
  for (let i = 0; i < count; i++) {
    const target = routes.locator("a").nth(i);
    await target.click();
    await expect(target).toHaveAttribute("aria-current", "page");
    totals.push(await page.locator(".flowSteps li.remote").count());
    await expect(page.locator(".flowDetails dd")).toHaveCount(4);
  }
  expect(totals.filter((v) => v === 0)).toHaveLength(2);
  await routes.getByText("Hosted verifier").click();
  await expect(page.locator(".flowDetails")).toContainText("title, bullets");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".mobileRoute select").selectOption("remotewrite");
  await expect(page.locator(".flowDetails")).toContainText("banned words");
  await expect(page.locator(".flowSteps li.remote")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".mobileRoute select")).toHaveValue("remotewrite");
  const running = await page.evaluate(() =>
    document.getAnimations().map((a) => a.playState),
  );
  expect(running).toEqual([]);
});

test("method shows all reserved local attempts, exports only the reviewed evidence, and replays a rewrite", async ({
  page,
}) => {
  await page.goto("/#method");
  await unfold(page);
  await page
    .locator(".readout summary")
    .filter({ hasText: /timing exclusions/ })
    .click();
  const problem = page.locator(".readout[open] .exception");
  expect(await problem.count()).toBeGreaterThanOrEqual(
    data.pilot.invalid.length,
  );
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("button", {
        name: "Download synthetic evidence",
        exact: false,
      })
      .click(),
  ]);
  const saved = JSON.parse(readFileSync(await file.path(), "utf8"));
  expect(saved).toEqual(data);
  if (complete && data.pilot.attempts === 168) {
    const checked = execFileSync(
      process.env.PYTHON || "python3",
      ["-IB", "../evidence/verify_pilot.py", "--export", await file.path()],
      { encoding: "utf8" },
    );
    expect(checked).toContain("168 local attempts");
  }
  await page.getByRole("link", { name: "Replay both attempts" }).click();
  await expect(page.locator(".workflowRow")).toHaveCount(2);
  await page.getByText("Replay from supplier").click();
  await expect(page.locator(".supplierNotes")).toBeVisible();
  await page.goto("/#cases?id=bad&list=constructor&stage=oops");
  await expect(page.locator(".caseName")).toContainText("P027");
  await page.goto("/#unavailable");
  await page.locator(".fallback a").click();
  await expect(page.locator(".hero")).toBeVisible();
});

test("no network dependencies or missing cases across desktop, tablet, phone and a narrow window", async ({
  page,
}) => {
  test.setTimeout(100000);
  const faults: string[] = [];
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") faults.push(msg.text());
  });
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (
      ![
        fixture,
        fixture + "main.js",
        fixture + "styles.css",
        fixture + "favicon.ico",
      ].includes(url.split("#")[0])
    ) {
      faults.push(url);
      await route.abort();
      return;
    }
    await route.continue();
  });
  const pages = [
    ["home", "#findings", ".hero"],
    ["models", compare, ".matrix"],
    ["drafts", compare + "&set=drafts", ".tableScroll"],
    ["example", "#cases?id=P027&list=flags", ".caseName"],
    ["change", "#cases?id=P038&list=altered", ".caseName"],
    ["costs", "#costs", ".costResults"],
    ["flow", "#flow?route=endpoint", ".flowSteps"],
    ["method", "#method", ".methodIntro"],
  ];
  await page.goto("/");
  for (const width of [1440, 1280, 1024, 920, 768, 600, 390, 320]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
    for (const [name, address, wait] of pages) {
      await page.goto("/" + address);
      await expect(page.locator(wait).first()).toBeVisible();
      await expect(page.locator(".mast nav")).toHaveCount(1);
      if (name === "change")
        await expect(page.locator(".caseName")).toContainText("P038");
      if (["method", "costs", "models", "drafts"].includes(name))
        await page
          .locator("details:not([open])")
          .evaluateAll((items) =>
            items.forEach((n) => n.setAttribute("open", "")),
          );
      await geometry(page, name + " @ " + width);
      const cases = await page
        .locator('a[href^="#cases?"]')
        .evaluateAll((items) =>
          items.map((a) =>
            new URLSearchParams(a.getAttribute("href")!.split("?")[1]).get(
              "id",
            ),
          ),
        );
      expect(cases.every((c) => c !== null && ids.includes(c))).toBeTruthy();
      if (width === 1440 || width === 390)
        await page.screenshot({
          path: path.join(proof, "app-" + name + "-" + width + ".png"),
          fullPage: ["home", "example"].includes(name),
        });
    }
  }
  expect(faults).toEqual([]);
});

test("the primary marks and exclusions reconcile to individual attempts", async ({
  page,
}) => {
  await page.goto("/#findings");
  if (complete) {
    const verdicts = await page
      .locator(".squares a")
      .evaluateAll((rows) =>
        rows.map((a) => [a.getAttribute("href"), a.className]),
      );
    expect(verdicts).toHaveLength(120);
    for (const [href, cls] of verdicts) {
      const u = new URLSearchParams(href!.split("?")[1]);
      const r = data.cases[u.get("id")!].results[u.get("focus")!];
      expect(cls).toContain(
        r.passed === null ? "failed" : r.passed ? "pass" : "flag",
      );
    }
    const links = page.locator(".caseNotes a");
    const n = await links.count();
    expect(n).toBeGreaterThan(0);
    for (let index = 0; index < n; index++) {
      const row = links.nth(index);
      const id = (await row.locator(".eyeline").innerText()).trim();
      const stored = data.cases[id];
      const params = new URLSearchParams(
        (await row.getAttribute("href"))!.split("?")[1],
      );
      const selected = stored.results[params.get("focus")!];
      expect(selected.passed).toBe(false);
      await row.click();
      await expect(page.getByLabel("Selected listing")).toHaveValue(id);
      const observation = await page
        .locator(".chosenVerdict .claimText")
        .innerText();
      expect(
        selected.claims
          .filter((x: any) => x.verdict !== "supported")
          .map((x: any) => x.claim),
      ).toContain(observation.trim());
      const text = JSON.stringify(stored.listing).toLowerCase();
      for (const excerpt of await page
        .locator(".listingPaper mark")
        .allTextContents())
        expect(text).toContain(excerpt.toLowerCase());
      await page.goBack();
      await expect(links).toHaveCount(n);
    }
    await page.getByRole("link", { name: /Hosted baseline/ }).click();
    await expect(page.locator(".squares a")).toHaveCount(80);
  } else {
    await expect(page.locator(".pending")).toContainText("underway");
  }
  const invalid = Object.values<any>(data.cases).find(
    (c) => c.results.qwen?.attempts[0].valid === false,
  );
  expect(invalid).toBeTruthy();
  await page.goto("/#cases?id=" + invalid.id + "&list=excluded");
  await page.locator("#claims-qwen summary").click();
  await expect(page.locator("#claims-qwen .trace")).toHaveCount(
    invalid.results.qwen.attempts.length,
  );
  await expect(page.locator("#claims-qwen .trace").first()).toContainText(
    "Excluded",
  );
  await page.locator(".sourcePaper a").click();
  await expect(page.getByLabel("Case group")).toHaveValue("excluded");
});
test("changing a sensitivity population preserves the complete result and exposes human-label revisions", async ({
  page,
}) => {
  await page.goto("/#findings?view=compare");
  const original = page.getByRole("table", { name: "Decision rates" });
  const archived = await original.textContent();
  const slice = page.getByRole("table", { name: "Original label sensitivity" });
  await unfold(page);
  await page.locator(".uncertaintyControl select").selectOption("other");
  const n = data.diagnostics.sensitivity.other.products;
  await expect(slice.locator("tbody tr").first()).toContainText(n + " / " + n);
  expect(await original.textContent()).toBe(archived);
  await page.getByRole("link", { name: "60 first drafts" }).click();
  await expect(page.locator(".uncertaintyControl")).toContainText(
    "Human labels",
  );
  await unfold(page);
  const human = page.getByRole("table", { name: "Human agreement" });
  await expect(human.locator("tbody tr").first()).toContainText("10 / 13");
  await page.locator(".uncertaintyControl select").selectOption("final");
  await expect(human.locator("tbody tr").first()).toContainText("13 / 13");
});
test("the local replay shows only real provider disclosures and navigates to the same source", async ({
  page,
}) => {
  await page.goto("/#findings?view=compare");
  if (!complete) {
    await expect(
      page.getByRole("table", { name: "Simulated routing" }),
    ).toHaveCount(0);
    return;
  }
  await unfold(page);
  await page.locator(".routeRead summary").click();
  await page.locator(".routeSelect select").nth(1).selectOption("exit");
  const api = data.routes.planted.escalate.remote;
  await expect(
    page.locator(".routeSelect select").last().locator("option"),
  ).toHaveCount(api || 1);
  await page.locator(".routeSelect select").first().selectOption("local");
  await expect(page.locator(".routeSelect select").last()).toBeDisabled();
  await page.locator(".routeSelect select").nth(1).selectOption("all");
  const id = await page.locator(".routeSelect select").last().inputValue();
  await page.locator(".simResult a").click();
  await expect(page.locator(".caseName")).toContainText(id);
});

test("every archived version links to the correct model rows and source highlighting", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    for (const id of ids) {
      const c = data.cases[id];
      await page.goto("/#cases?id=" + id + "&list=all&stage=check");
      await expect(page.locator(".caseName")).toContainText(id);
      const available = Object.keys(c.results);
      const observed = await page
        .locator(".fullEvidence")
        .evaluateAll((els) => els.map((el) => el.id.slice(7)));
      expect(observed.sort(), id).toEqual(available.sort());
      await geometry(page, id + " @ " + width);
      if (c.fault) {
        const change =
          c.fault.type === "wrong_size"
            ? c.fault.detail.split("changed to ")[1]
            : c.fault.type === "missing_required"
              ? c.fault.detail.split(" ")[1]
              : c.fault.detail;
        const marks = await page
          .locator(".listingPaper mark")
          .allTextContents();
        expect(
          marks.map((t) => t.toLowerCase()),
          id,
        ).toContain(change.toLowerCase());
      }
      const o = c.results.qwen;
      if (
        c.kind === "original" &&
        o &&
        o.claims.some(
          (claim: any) =>
            claim.verdict !== "supported" &&
            claim.location === "supplier_notes" &&
            /adapter/i.test(claim.claim),
        ) &&
        data.sheets[c.sheet].product_name === "Architect Lamp" &&
        !/adapter|USB-C/i.test(JSON.stringify(c.listing))
      ) {
        await expect(page.locator(".sourcePaper mark")).toContainText(
          /adapter/i,
        );
        await expect(page.locator(".listingText")).not.toContainText(
          /adapter|USB-C/i,
        );
        await page.locator(".verification").screenshot({
          path: path.join(proof, "app-verdict-" + width + ".png"),
        });
        await page.screenshot({
          path: path.join(proof, "app-source-mixup-" + width + ".png"),
          fullPage: true,
        });
      }
    }
  }
  expect(errors).toEqual([]);
});
