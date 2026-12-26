export const groups = [
  [
    "Manual review and correction",
    "I calculate review costs separately from the price of running the AI. A review includes reading the sources and correcting any mistakes.",
    [
      ["wage", "Reviewer USD / hour", 30],
      ["minutes", "Minutes per flag", 2],
      ["ops", "Operations USD / hour", 50],
      ["fx", "CAD per USD", 1.4347, 0.00001],
      ["lrev", "Luna review %", 5, 0, 100],
      ["grev", "Groq review %", 5, 0, 100],
      ["mrev", "Mac review %", 5, 0, 100],
      ["hrev", "GPU review %", 5, 0, 100],
    ],
  ],
  [
    "API usage and operations",
    "Tokens are the pieces of text an AI reads and writes. Enter prices in USD per million tokens. Count time spent on updates, keeping records and monitoring the service as operations. For monthly limits, allow for the provider's limits on requests and tokens, the hours the service runs and how many checks it can handle in that time. Leave unknown limits blank.",
    [
      ["tin", "Input tokens / task", 177820 / 140],
      ["tout", "Output tokens / task", 188205 / 140],
      ["li", "Luna input price", 0.1],
      ["lo", "Luna output price", 0.5],
      ["gi", "Groq input price", 0.33],
      ["go", "Groq output price", 0.71],
      ["lops", "Luna hours / month", 0.5],
      ["gops", "Groq hours / month", 0.5],
      ["lcap", "Luna checks / month limit", null, 1],
      ["gcap", "Groq checks / month limit", null, 1],
    ],
  ],
  [
    "Owned hardware",
    "For a paid-off machine, enter zero for both the purchase price and the value at the end of use. If you share the machine with other work, enter only the extra watts these checks use. The time you allow per check affects electricity use and how many checks the machine can finish.",
    [
      ["purchase", "Purchase CAD", 3000],
      ["residual", "Value at end of use (CAD)", 0],
      ["life", "Life in months", 36, 1],
      ["power", "CAD / kWh", 0.127],
      ["active", "Active watts", 50],
      ["idle", "Idle watts", 8],
      ["macsec", "Assumed seconds / check", 60, 0.001],
      ["mops", "Operations hours / month", 2],
      ["macHours", "Powered hours / month", 160, 0.01, 744],
      ["macFraction", "Usable time %", 70, 0.01, 100],
    ],
  ],
  [
    "Dedicated GPU",
    "This estimate assumes one H100 SXM. You pay for all scheduled hours, even when the GPU is idle. Leave checks per hour blank if you don't know the speed. Any speed you enter is an assumption.",
    [
      ["hr", "USD / GPU hour", 4.39],
      ["gpuHours", "Billed hours / month", 730, 0.01, 744],
      ["hops", "Operations hours / month", 6],
      ["cloud", "Storage and network USD", 25],
      ["gpuFraction", "Usable time %", 70, 0.01, 100],
      ["gpuRate", "Assumed GPU checks / h", null, 0.001],
    ],
  ],
] as const;

type InputID = (typeof groups)[number][2][number][0] | "n";
type Optional = "gpuRate" | "lcap" | "gcap";
export type Inputs = Record<Exclude<InputID, Optional>, number> &
  Record<Optional, number | null>;
export const fields: readonly (readonly [
  InputID,
  string,
  number | null,
  number?,
  number?,
])[] = [
  ["n", "Monthly checks", 1000, 1, 1_000_000_000],
  ...groups.flatMap((group) => [...group[2]]),
];
export const initial = Object.fromEntries(
  fields.map(([key, , v]) => [key, v === null ? "" : String(v)]),
) as Record<InputID, string>;
export type Raw = typeof initial;
export type Scenario = {
  name: string;
  kind: string;
  fixed: number;
  unit: number;
  operations: number;
  reviewRate: number;
  capacity: number | null;
};
export function validate(raw: Raw): Inputs | string {
  for (const [id, name, preset, lo = 0, hi = 1_000_000_000] of fields) {
    const value = raw[id];
    if (value === "" && preset === null) continue;
    const whole = id === "n" || id === "lcap" || id === "gcap";
    if (
      !value.trim() ||
      !Number.isFinite(+value) ||
      +value < lo ||
      +value > hi ||
      (whole && !Number.isInteger(+value))
    )
      return (
        name +
        " must be " +
        (whole ? "a whole number " : "") +
        "between " +
        lo +
        " and " +
        hi +
        "."
      );
  }
  if (+raw.residual > +raw.purchase)
    return "Value at end of use (CAD) can't be more than the purchase cost.";
  if (+raw.active < +raw.idle)
    return "Active power must be at least idle power.";
  return Object.fromEntries(
    fields.map(([k]) => [k, raw[k] === "" ? null : +raw[k]]),
  ) as Inputs;
}
export function estimate(x: Inputs) {
  const perReview = (x.wage * x.minutes) / 60;
  const fee = (a: number, b: number) => (x.tin * a + x.tout * b) / 1e6;
  const macHours = (x.macHours * x.macFraction) / 100;
  const gpuHours = (x.gpuHours * x.gpuFraction) / 100;
  const gpuRent = x.hr * x.gpuHours;
  const macCap = (macHours * 3600) / x.macsec;
  const busy = (x.n * x.macsec) / 3600;
  const energy = x.power / 1000 / x.fx;
  const depreciation = (x.purchase - x.residual) / x.life / x.fx;
  const scenarios: Scenario[] = [
    {
      name: "GPT-6 Luna",
      kind: "OpenAI API",
      fixed: 0,
      unit: fee(x.li, x.lo),
      operations: x.lops * x.ops,
      reviewRate: x.lrev,
      capacity: x.lcap,
    },
    {
      name: "GPT-OSS 120B",
      kind: "Groq API",
      fixed: 0,
      unit: fee(x.gi, x.go),
      operations: x.gops * x.ops,
      reviewRate: x.grev,
      capacity: x.gcap,
    },
    {
      name: "Local Mac",
      kind: "One device",
      fixed: depreciation + x.macHours * x.idle * energy,
      unit: ((x.active - x.idle) * energy * x.macsec) / 3600,
      operations: x.mops * x.ops,
      reviewRate: x.mrev,
      capacity: macCap,
    },
    {
      name: "H100 SXM",
      kind: "Rented GPU",
      fixed: gpuRent + x.cloud,
      unit: 0,
      operations: x.hops * x.ops,
      reviewRate: x.hrev,
      capacity: x.gpuRate === null ? null : gpuHours * x.gpuRate,
    },
  ];
  const rows = scenarios.map((s, i) => {
    const feasible = s.capacity === null || x.n <= s.capacity;
    const variable = s.unit + (perReview * s.reviewRate) / 100;
    const overhead = s.fixed + s.operations;
    const manual = ((x.n * s.reviewRate) / 100) * perReview;
    const compute = feasible ? s.fixed + s.unit * x.n : null;
    return {
      ...s,
      variable,
      overhead,
      manual,
      compute,
      total: compute === null ? null : compute + s.operations + manual,
      capacityLabel: !feasible
        ? "Over capacity"
        : s.capacity !== null
          ? "Fits assumption"
          : i === 3
            ? "Speed unknown"
            : "Limits unknown",
    };
  });
  const groq = rows[1].unit;
  const equal = groq > 0 && gpuRent > 0 ? gpuRent / groq : null;
  return {
    rows,
    perReview,
    gpuRent,
    gpuHours,
    equal,
    macCap,
    busy,
    depreciation,
    macActive: busy > macHours ? null : busy * x.active * energy,
    macIdle: busy > macHours ? null : (x.macHours - busy) * x.idle * energy,
  };
}
export type Estimate = ReturnType<typeof estimate>;

// These are independently supplied workload counts, never inferred from flags.
export function unitCosts(
  n: number,
  total: number | null,
  complete: string,
  verified: string,
) {
  const asCount = (v: string) => (v.trim() === "" ? null : Number(v));
  const c = asCount(complete),
    a = asCount(verified);
  if (c !== null && (!Number.isInteger(c) || c < 0 || c > n))
    return "Completions must be a whole number from 0 to " + n + ".";
  if (a !== null && c === null) return "Enter the completed count first.";
  if (a !== null && (!Number.isInteger(a) || a < 0 || a > c!))
    return "Accepted checks must be a whole number from 0 to " + c + ".";
  const per = (number: number | null) =>
    total === null || !number ? null : total / number;
  return {
    completedChecks: c,
    acceptedChecks: a,
    attempt: per(n),
    completed: per(c),
    accepted: per(a),
  };
}
export function crossing(
  a: Estimate["rows"][number],
  b: Estimate["rows"][number],
) {
  const rate = a.variable - b.variable;
  if (Math.abs(rate) < 1e-12) return null;
  const n = (b.overhead - a.overhead) / rate;
  return n > 0 && Number.isFinite(n) ? n : null;
}
