// Component harness only. Expose compiled assets and a synthetic fixture on loopback.
// There is no file-serving route, filesystem navigation or route to an inference process.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const host = "127.0.0.1";
const port = 7631;
const get = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const data = JSON.parse(get("../../evidence/synthetic-study-v1.json"));
if (
  data.schema !== 1 ||
  Object.values(data.sheets).some((s) => !s.supplier.includes("(invented)"))
)
  throw Error("Only synthetic fixtures");
const fixture = JSON.stringify(data).replaceAll("<", "\\u003c");
const page =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Verification study · Local component tests</title><link rel="stylesheet" href="/styles.css"><div id="root"></div><script type="application/json" id="archive">' +
  fixture +
  '</script><script src="/main.js"></script></html>';
const assets = new Map([
  ["/", ["text/html", page]],
  ["/styles.css", ["text/css", get("../dist/viewer.css")]],
  ["/main.js", ["text/javascript", get("../dist/viewer.js")]],
]);
const server = createServer((req, res) => {
  if (
    req.headers.host !== host + ":" + port ||
    req.method !== "GET" ||
    !assets.has(req.url)
  ) {
    res.writeHead(req.url === "/favicon.ico" ? 204 : 404);
    res.end();
    return;
  }
  const [type, body] = assets.get(req.url);
  res.writeHead(200, {
    "Content-Type": type + "; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy":
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data:; frame-ancestors 'none'; connect-src 'none'; base-uri 'none'",
  });
  res.end(body);
});
server.listen(port, host, () =>
  console.log("Local React fixture on http://127.0.0.1:7631/"),
);
