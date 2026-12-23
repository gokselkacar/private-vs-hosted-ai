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
  '"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light"><title>Private vs. Hosted AI · What Do You Lose?</title><style>' +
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
