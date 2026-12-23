export type Model = "sonnet" | "sol" | "qwen";
export type System = Model | "rules";
export type Category = "original" | "altered" | "draft" | "retry";
export type Fault =
  "invented_material" | "banned_claim" | "wrong_size" | "missing_required";
export interface Claim {
  location: string;
  claim: string;
  verdict: "supported" | "not_supported" | "contradicted";
  evidence: string;
}
export type Region = "title" | "bullets" | "description" | "attributes";
export interface Measurement {
  attempt: number;
  status: string;
  round: number;
  started: string;
  finished: string | null;
  wall: number | null;
  valid: boolean;
  reasons: string[];
  rss: number | null;
  sampleCount: number;
  gpuMedian: number | null;
  modelBytes: number | null;
  input: number | null;
  output: number | null;
  cached: number | null;
  loadMs: number | null;
  promptMs: number | null;
  generationMs: number | null;
  reason: string | null;
  block: string | null;
}
export interface Observation {
  status: string;
  passed: boolean | null;
  claims: Claim[];
  regions: Record<Region, boolean>;
  matches: number[] | null;
  seconds: number | null;
  measured: number | null;
  timeNote: string;
  input: number | null;
  output: number | null;
  fee: number;
  attempts?: Measurement[];
}
export interface Sheet {
  sheet_id: string;
  category: string;
  brand: string;
  product_name: string;
  supplier: string;
  fields: Record<string, string>;
  supplier_notes: string;
}
export interface Listing {
  title: string;
  bullets: string[];
  description: string;
  attributes: Record<string, string>;
}
export interface Product {
  id: string;
  sheet: string;
  kind: Category;
  listing: Listing;
  fault: { type: Fault; detail: string } | null;
  rules: string[];
  results: Partial<Record<Model, Observation>>;
  workflow?: {
    findings: string[];
    problems: { kind: string; field: string; note: string }[];
    route: string;
    reason: string;
    retried: boolean;
    invented: number;
    graderFlags: Claim[];
    workerPrice: number;
    labels: { n: number; final: string; first: string }[];
  };
}
export type Fraction = {
  count: number;
  total: number;
  interval: [number, number] | null;
};
export interface Score {
  originalPass: Fraction;
  originalFlag: Fraction;
  alteredFlag: Fraction;
  pairAny: Fraction;
  factMatch: Fraction;
  factPair: Fraction;
  draftFlag: Fraction;
  draftPass: Fraction;
  draftGraderFlagPassed: number;
  matrix: Record<Fault, Fraction>;
}
export interface Perf {
  attempted: number;
  planned: number;
  ok: number;
  failed: number;
  input: number;
  output: number;
  usageCount: number;
  fees: number | null;
  perAttempt: number | null;
  perCompleted: number | null;
  perIndependentlyAccepted: null;
  timed: number;
  p50: number | null;
  p95: number | null;
  regions: Record<Region, number>;
  allRegions: number;
  totalClaims: number;
  medianClaims: number | null;
  detail: {
    notSupported: number;
    contradicted: number;
    byLocation: Record<Region, number>;
    attributeAlerts: number;
    attributeCases: number;
    namedFields: number;
    actualFields: number;
    supplierLocations: number;
  };
}
export interface Summary {
  plain: Score;
  combined: Score;
  planted: Perf;
  drafts: Perf;
}
export interface Sensitivity {
  products: number;
  facts: number;
  scores: Partial<
    Record<Model, { accepted: number; explicit: number; pairs: number }>
  >;
  paired: Partial<
    Record<
      Model,
      {
        both: number;
        left: number;
        right: number;
        neither: number;
        total: number;
        exact: number | null;
      }
    >
  >;
}
export type Judgement = {
  n: number;
  humanFlag: number;
  models: Record<
    string,
    { agree: number; extra: number; miss: number; fail: number }
  >;
};
export type Policy = "hosted" | "local" | "escalate";
export type PathDecision = {
  decision: "pass" | "hold" | "failure";
  by: "worker" | "rules" | "qwen" | "sonnet";
  remote: boolean;
  local: boolean;
  identified: boolean;
  api: number;
};
export type ScenarioResult = {
  n: number;
  remote: number;
  local: number;
  stopped: number;
  pass: number;
  held: number;
  failed: number;
  api: number;
  outcomes: Record<string, PathDecision>;
  originalPass?: number;
  flagged?: number;
  target?: number;
  pair?: number;
  passedConcerns?: string[];
};
export interface Study {
  routes: Record<"planted" | "drafts", Record<Policy, ScenarioResult>> | null;
  diagnostics: {
    sensitivity: Record<"all" | "unresolved" | "other", Sensitivity>;
    human: Record<"first" | "final", Judgement>;
  };
  schema: number;
  protocol: {
    prompt: string;
    schema: object;
    repeatIds: string[];
    messageDigests: Record<string, string>;
  };
  provenance: Record<string, string>;
  sheets: Record<string, Sheet>;
  cases: Record<string, Product>;
  scores: Record<System, Summary>;
  repeats: Record<string, Observation[]>;
  smoke: Observation[];
  pilot: {
    attempts: number;
    first: number;
    follow: number;
    replacement: number;
    invalid: number[];
    sessions: {
      n: number;
      completed: number;
      seconds: number;
      start: string;
    }[];
    throughputN: number;
    throughputSeconds: number;
    perHour: number | null;
    decodeMedian: number | null;
    peakRSS: number | null;
    sizeVRAM: number | null;
    gpuSamples: number;
    gpuMedian: number | null;
    dispatchDate: string | null;
    input: number;
    output: number;
    allSeconds: number;
    status: Record<string, number>;
  };
  historical: {
    modes: Record<
      string,
      {
        passed: number;
        review: number;
        grader_claims: number;
        grader_flagged: number;
        missing: number;
      }
    >;
    labels: {
      all_verifier_claim_occurrences: number;
      csv_rows: number;
      fully_labelled_drafts: string[];
      filled: Record<string, number>;
    };
    retry: { retried: number; recovered: number };
    fullFee: string;
    elapsed: number;
    usage: Record<
      string,
      { n: number; input: number; output: number; usd: string }
    >;
  };
}
export const data: Study = JSON.parse(
  document.querySelector("#archive")?.textContent ?? "null",
);
export const models: Model[] = ["sonnet", "sol", "qwen"];
export const modelNames: Record<System, string> = {
  sonnet: "Claude Sonnet 5.5",
  sol: "GPT-6.2 Sol",
  qwen: "Qwen3.5 4B",
  rules: "Rules only",
};
export const typeLabels: Record<Fault, string> = {
  invented_material: "Invented material",
  wrong_size: "Wrong measurement",
  banned_claim: "Banned wording",
  missing_required: "Missing attribute",
};
export const variants: Record<Category, string> = {
  original: "Original",
  altered: "Altered",
  draft: "First draft",
  retry: "Rewrite",
};
export const products = Object.values(data.cases);
export const originals = products.filter((c) => c.kind === "original");
export const altered = products.filter((c) => c.kind === "altered");
export const drafts = products.filter((c) => c.kind === "draft");
export const historicalFlags = originals.filter(
  (c) => c.results.sol?.passed === false,
);
export const ready = data.pilot.first === 140;
export const isSourceAlert = (claim: Claim) =>
  claim.verdict !== "supported" && /^supplier/i.test(claim.location);
export const sourceAlerts = products.filter((c) =>
  c.results.qwen?.claims.some(isSourceAlert),
);
export const sourceExamples = sourceAlerts.filter((c) => c.kind !== "draft");
export const sourceDrafts = sourceAlerts.filter((c) => c.kind === "draft");
export const adapterDisputes = originals.filter(
  (c) =>
    c.results.sonnet?.passed &&
    c.results.sol?.passed &&
    c.results.qwen?.claims.some(
      (x) => x.verdict !== "supported" && /USB-C power adapter/i.test(x.claim),
    ) &&
    /USB-C power adapter/i.test(data.sheets[c.sheet].supplier_notes) &&
    !/adapter|USB-C/i.test(JSON.stringify(c.listing)),
);
export const adapterCase = adapterDisputes.find(
  (c) =>
    data.sheets[c.sheet].product_name === "Architect Lamp" &&
    c.results.qwen?.claims.some(isSourceAlert),
);
export function flag(o?: Observation) {
  return !o
    ? "Not tested"
    : o.passed === null
      ? "Failed"
      : o.passed
        ? "Passed"
        : "Flagged";
}
export const value = (v: number | null | undefined, digits = 1) =>
  v == null
    ? "N/A"
    : v.toLocaleString("en-CA", {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits,
      });
export const usd = (v: number | null | undefined, n = 2) =>
  v == null ? "N/A" : "$" + value(v, n);
export const time = (v: number | null | undefined) =>
  v == null ? "N/A" : value(v, 2) + " s";
export const fraction = (v: Fraction) =>
  !v.total ? "N/A" : v.count + " / " + v.total;
export function range(v: Fraction) {
  return !v.interval
    ? "N/A"
    : v.interval.map((n) => value(n * 100)).join("–") + "%";
}
export function routeCase(
  id: string,
  list = "all",
  stage = "check",
  focus = "",
) {
  const p = new URLSearchParams({ id, list, stage });
  if (focus) p.set("focus", focus);
  return "#cases?" + p;
}
export function go(hash: string) {
  window.location.hash = hash;
}
export function download(name: string, content: string, type: string) {
  const anchor = document.createElement("a");
  const url = URL.createObjectURL(new Blob([content], { type }));
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function otherVersion(c: Product, kind: Category) {
  return products.find((p) => p.sheet === c.sheet && p.kind === kind);
}
