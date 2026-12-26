import { readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const root = new URL("../", import.meta.url);
const load = (name) => readFileSync(new URL(name, root), "utf8");
// Keep the runtime license in the standalone file when it leaves the source tree.
const locate = createRequire(import.meta.url);
const dom = locate.resolve("react-dom/package.json");
const packages = [
  locate.resolve("react/package.json"),
  dom,
  createRequire(dom).resolve("scheduler/package.json"),
];
const notices = new Set(
  packages.map((file) => readFileSync(join(dirname(file), "LICENSE"), "utf8")),
);
const notice = ["React, React DOM and Scheduler", ...notices].join("\n");
if (notice.includes("--"))
  throw Error("License requires explicit HTML escaping");
const raw = load("evidence/synthetic-study-v1.json");
const evidence = JSON.parse(raw);
if (
  evidence.schema !== 1 ||
  Object.keys(evidence.cases).length !== 157 ||
  Object.keys(evidence.sheets).length !== 60
)
  throw new Error("Bad evidence");
const sanitize = (text) =>
  text
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
const js = load("viewer/dist/viewer.js").replace(/<\/script/gi, "<\\/script");
const css = load("viewer/dist/viewer.css");
const hash = createHash("sha256").update(js).digest("base64");
const policy =
  "default-src 'none'; script-src 'sha256-" +
  hash +
  "'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; connect-src 'none'; form-action 'none'; object-src 'none'";
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
  policy +
  '"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light"><title>Private vs. Hosted AI | The original study</title><meta name="description" content="The first study: two hosted AIs and one on my Mac checked 80 invented product listings."><link rel="canonical" href="https://gokselkacar.github.io/how-i-work/private-vs-hosted/"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 36 32%22 fill=%22%23145941%22%3E%3Cpath d=%22M0 1h2v30H0zm4 0h3v30H4zm5 0h4v30H9zm6 0h4v30h-4zm6 0a15 15 0 0 1 0 30z%22/%3E%3C/svg%3E"><meta property="og:type" content="website"><meta property="og:title" content="Private vs. Hosted AI: the original study"><meta property="og:description" content="The first study: two hosted AIs and one on my Mac checked 80 invented product listings."><meta property="og:url" content="https://gokselkacar.github.io/how-i-work/private-vs-hosted/"><meta property="og:image" content="https://gokselkacar.github.io/how-i-work/private-vs-hosted/share.png"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Which of 40 original listings each AI accepted. Sonnet 40, Sol 33 and Qwen3.5 on my Mac 34."><meta name="twitter:card" content="summary_large_image"><style>' +
  css +
  '</style></head><body><div id="root"><noscript>This local viewer needs JavaScript. The research notes and CSV evidence also work without it.</noscript></div><script id="archive" type="application/json">' +
  sanitize(raw) +
  "</script><script>" +
  js +
  "</script><!--\n" +
  notice +
  "\n--></body></html>";
const dest = new URL("./", root);
mkdirSync(dest, { recursive: true });
writeFileSync(new URL("index.tmp", dest), html);
renameSync(new URL("index.tmp", dest), new URL("index.html", dest));
console.log(
  "Offline index.html",
  Buffer.byteLength(html),
  "bytes. Local checks",
  evidence.pilot.first,
  "of 140.",
);
