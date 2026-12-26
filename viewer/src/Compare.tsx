import { Sensitivity, Human } from "./Uncertainty";
import { Routes } from "./Routes";
import { Tradeoff } from "./Tradeoff";
import { useState, type ReactNode } from "react";
import {
  data,
  models,
  modelNames,
  originals,
  sourceExamples,
  sourceDrafts,
  altered,
  drafts,
  ready,
  range,
  fraction,
  flag,
  typeLabels,
  time,
  usd,
  value,
  routeCase,
  download,
  type Fraction,
  type Fault,
  type System,
  type Model,
  type Product,
} from "./data";
import { Arrow, Fold, Icon, Note, SectionTitle, Toggle } from "./ui";
import "./compare.css";

type Arm = "planted" | "drafts";
type Mode = "plain" | "combined";
const all: System[] = [...models, "rules"];
function Metric({ v, children }: { v: Fraction; children?: ReactNode }) {
  return (
    <span className="estimate">
      <strong>{fraction(v)}</strong>
      {v.interval && <span>{range(v)}</span>}
      {children}
    </span>
  );
}

function Results({ arm, mode }: { arm: Arm; mode: Mode }) {
  const plants = arm === "planted";
  const systems = all.filter((m) => plants || m !== "sol");
  const [sort, setSort] = useState("default");
  const score = (m: System) => data.scores[m][mode];
  const sorted = [...systems].sort((a, b) => {
    const n = (m: System) =>
      m !== "rules" &&
      data.scores[m][arm].attempted !== data.scores[m][arm].planned
        ? -Infinity
        : plants
          ? sort === "pairs"
            ? score(m).factPair.count
            : score(m).originalPass.count
          : score(m).draftPass.count;
    return sort === "default" ? 0 : n(b) - n(a);
  });
  const q = score("qwen");
  return (
    <>
      <SectionTitle
        note={
          <label>
            Order by &nbsp;
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="default">Study order</option>
              {plants && <option value="pairs">Factual pairs</option>}
              <option value="pass">
                {plants ? "Originals passed" : "Drafts passed"}
              </option>
            </select>
          </label>
        }
      >
        {plants
          ? "Did it pass the original and flag the change?"
          : "What would reach a reviewer?"}
      </SectionTitle>
      <div className="tableScroll stacked">
        <table aria-label="Decision rates">
          <thead>
            <tr>
              <th scope="col">Check</th>
              {(plants
                ? [
                    "Originals passed",
                    "Changes flagged",
                    "Named the fact",
                    "Factual pair correct",
                    "Any flag pair¹",
                  ]
                : ["Passed", "Flagged", "Passed with grader concerns²"]
              ).map((k) => (
                <th scope="col" key={k}>
                  {k}
                </th>
              ))}
              <th scope="col">Failures</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((m) => {
              const row = score(m),
                perf = data.scores[m][arm];
              const pairs: [string, Fraction][] = plants
                ? [
                    ["Originals passed", row.originalPass],
                    ["Changes flagged", row.alteredFlag],
                    ["Named the fact", row.factMatch],
                    ["Factual pair correct", row.factPair],
                    ["Any flag pair¹", row.pairAny],
                  ]
                : [
                    ["Passed", row.draftPass],
                    ["Flagged", row.draftFlag],
                  ];
              // With the rules on, a total mixes two sources. Show both parts.
              const bare = data.scores[m].plain;
              const own: Record<string, Fraction> = {
                "Changes flagged": bare.alteredFlag,
                Flagged: bare.draftFlag,
              };
              return (
                <tr key={m} className={m === "qwen" ? "localRow" : ""}>
                  <th scope="row">
                    {modelNames[m]}
                    <span className="rowDetail">
                      {m === "rules"
                        ? "Deterministic"
                        : m === "qwen"
                          ? "On my Mac"
                          : "Hosted"}
                      {m !== "rules" && !ready && m === "qwen"
                        ? " · in progress"
                        : ""}
                    </span>
                  </th>
                  {pairs.map(([k, v]) => (
                    <td key={k} data-label={k}>
                      <Metric v={v}>
                        {mode === "combined" && m !== "rules" && own[k] && (
                          <span className="parts">
                            {own[k].count} by the model,
                            <br />
                            {v.count - own[k].count} added by rules
                          </span>
                        )}
                      </Metric>
                    </td>
                  ))}
                  {!plants && (
                    <td data-label="Grader concerns²">
                      {row.draftPass.count
                        ? row.draftGraderFlagPassed +
                          " / " +
                          row.draftPass.count
                        : "N/A"}
                    </td>
                  )}
                  <td data-label="Failures">
                    {m === "rules"
                      ? "N/A"
                      : perf.failed + " / " + perf.attempted}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">
        Each interval is a descriptive 95% Wilson interval. Shared templates and
        repeated products limit what it says about other work. Failures never
        earn a pass or a catch.
        {!ready && " Partial rows count attempted cases only."}
      </p>
      {plants ? (
        <Note>
          <strong>Read the two pair scores together.</strong> A factual pair
          needs a pass on the original and a flag naming the changed material or
          measurement in its twin. ¹ The wider test includes all 40 pairs and
          counts any flag on the altered twin, even one about an unrelated
          claim. Sol did that on{" "}
          <a href={routeCase("P038", "altered", "check", "sol")}>P038</a> and{" "}
          <a href={routeCase("P048", "altered", "check", "sol")}>P048</a>. It
          questioned the coating and never named the change.
        </Note>
      ) : (
        <Note>
          <strong>These are 60 saved first drafts.</strong> Haiku wrote them
          once. We replayed the checks with the text unchanged. ² A concern
          means the separate Opus grader counted an invented fact. The
          denominator is the passing drafts in that row. No human reviewed every
          draft. Sol only ran on the paired set.
        </Note>
      )}
      {plants && (
        <>
          <SectionTitle
            note={
              mode === "plain"
                ? "Any flag from the model. The rules row is a separate reference."
                : "Any flag from the rules or the model"
            }
          >
            Which changes triggered a flag?
          </SectionTitle>
          <div className="matrix">
            {(Object.keys(typeLabels) as Fault[]).map((kind) => (
              <div key={kind} className="faultColumn">
                <h3>{typeLabels[kind]}</h3>
                <p className="subtle">
                  {kind === "wrong_size" || kind === "invented_material"
                    ? "Factual edit"
                    : "Store policy"}
                </p>
                {systems.map((m) => {
                  const s = score(m).matrix[kind];
                  const ownFlags =
                    m === "rules"
                      ? s.count
                      : data.scores[m].plain.matrix[kind].count;
                  return (
                    <div className="faultRow" key={m}>
                      <span>
                        {m === "sonnet"
                          ? "Sonnet"
                          : m === "sol"
                            ? "Sol"
                            : m === "rules"
                              ? "Rules"
                              : "Qwen"}
                      </span>
                      <span className="strip" aria-hidden>
                        {Array.from({ length: s.total }, (_, i) => (
                          <i
                            key={i}
                            className={
                              i < ownFlags
                                ? "inked"
                                : i < s.count
                                  ? "added"
                                  : ""
                            }
                          />
                        ))}
                      </span>
                      <b>{fraction(s)}</b>
                    </div>
                  );
                })}
                <a
                  className="textBtn"
                  href={routeCase(
                    altered.find((a) => a.fault?.type === kind)!.id,
                    "altered",
                    "check",
                    ready ? "qwen" : "sonnet",
                  )}
                >
                  View a case <Arrow />
                </a>
              </div>
            ))}
          </div>
          <p className="note">
            Filled marks count altered listings flagged for any reason.{" "}
            {mode === "combined" &&
              "Striped marks were added by the store rules, after the model missed them. "}
            Hollow marks include missed and failed checks. Each column has ten
            listings. The same store rules catch all twenty policy changes on
            their own.
          </p>
          {ready && (
            <div className="issueList" aria-label="Local checks">
              {(
                [
                  [
                    originals.filter((c) => c.results.qwen?.passed === false),
                    "rejected",
                    "Originals flagged locally",
                  ],
                  [
                    altered.filter(
                      (c) => c.results.qwen?.matches?.length === 0,
                    ),
                    "misses",
                    "Edits without a target match",
                  ],
                  [
                    altered.filter(
                      (c) =>
                        c.results.qwen?.passed === true &&
                        !(mode === "combined" && c.rules.length),
                    ),
                    mode === "plain" ? "passedPlain" : "passedCombined",
                    "Changed listings passed locally",
                  ],
                  [
                    [...originals, ...altered].filter(
                      (c) => c.results.qwen?.passed === null,
                    ),
                    "failed",
                    "Local request failures",
                  ],
                ] as [Product[], string, string][]
              ).map(([cs, name, label]) => (
                <div key={name}>
                  <span>{label}</span>
                  <strong>{cs.length}</strong>
                  {cs.length > 0 && (
                    <a href={routeCase(cs[0].id, name, "check", "qwen")}>
                      Inspect <Arrow />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
          {ready && (
            <p className="note">
              The key calls all originals clean. A local reviewer would have to
              resolve {q.originalFlag.count} flags on these originals before
              deciding which were mistakes.
            </p>
          )}
        </>
      )}
    </>
  );
}
function Speed({ arm, systems }: { arm: Arm; systems: Model[] }) {
  const items = arm === "planted" ? [...originals, ...altered] : drafts;
  const [choice, setChoice] = useState<Model>(ready ? "qwen" : "sonnet");
  const focus = systems.includes(choice) ? choice : systems[0];
  function ordered(m: Model) {
    return items
      .filter(
        (c) => c.results[m]?.status === "ok" && c.results[m]?.seconds != null,
      )
      .sort((a, b) => a.results[m]!.seconds! - b.results[m]!.seconds!);
  }
  const rows = ordered(focus);
  const max = Math.max(
    1,
    ...systems.flatMap((m) => ordered(m).map((c) => c.results[m]!.seconds!)),
  );
  const [index, select] = useState(0);
  const selected = rows[Math.min(index, Math.max(0, rows.length - 1))];
  const perf = (m: Model) => data.scores[m][arm];
  const pilot = data.pilot;
  return (
    <>
      <SectionTitle note="Seconds per verifier call · shorter is faster">
        How long did a check take?
      </SectionTitle>
      <div className="times">
        {systems.map((m) => {
          const p = perf(m);
          return (
            <button
              key={m}
              aria-pressed={focus === m}
              onClick={() => {
                setChoice(m);
                select(0);
              }}
            >
              <strong>
                {modelNames[m]}
                <span className="rowDetail">
                  {p.timed} of {p.attempted} timed
                </span>
              </strong>
              <span className="timeStrip" aria-hidden>
                {ordered(m).map((c) => (
                  <i
                    key={c.id}
                    style={{ left: (100 * c.results[m]!.seconds!) / max + "%" }}
                  />
                ))}
                {p.p50 !== null && (
                  <b style={{ left: (100 * p.p50) / max + "%" }} />
                )}
              </span>
              <span>
                Median <b>{time(p.p50)}</b>
              </span>
              <span>
                95th <b>{time(p.p95)}</b>
              </span>
            </button>
          );
        })}
        <div className="axisTimes" aria-hidden>
          <div />
          <div>
            {[0, 0.25, 0.5, 0.75, 1].map((n) => (
              <span key={n}>{value(max * n)}s</span>
            ))}
          </div>
          <div />
          <div />
        </div>
      </div>
      {selected && (
        <div className="ruler">
          <div>
            <label htmlFor="rank">
              {modelNames[focus]} · fastest to slowest
            </label>
            <input
              type="range"
              id="rank"
              min={1}
              max={rows.length}
              step={1}
              value={Math.min(index + 1, rows.length)}
              onChange={(e) => select(+e.target.value - 1)}
            />
          </div>
          <div aria-live="polite">
            <strong>
              {time(selected.results[focus]?.seconds)} ·{" "}
              {flag(selected.results[focus])}
            </strong>
            <div className="subtle">
              Rank {Math.min(index + 1, rows.length)} / {rows.length} ·{" "}
              {selected.results[focus]?.timeNote}
            </div>
          </div>
          <a href={routeCase(selected.id, "all", "check", focus)}>
            Open {selected.id} <Arrow />
          </a>
        </div>
      )}
      <p className="note">
        Each line marks a completed call with usable timing. The dark tick is
        the median. Select a model to inspect any rank. Hosted timings include
        the original client and network. Local calls include model loading when
        needed. Provider retry details and comparable hosted concurrency are
        unavailable.
      </p>
      {pilot.first > 0 && (
        <Note>
          <strong>All primary Mac blocks.</strong>{" "}
          {pilot.perHour === null ? (
            "Throughput is pending."
          ) : (
            <>
              Observed {value(pilot.perHour)} completions per hour during{" "}
              {pilot.sessions.length} uncontended serial blocks (
              {pilot.throughputN} completions in{" "}
              {value(pilot.throughputSeconds / 60)} minutes).{" "}
            </>
          )}{" "}
          This includes checks between requests. Blocks with any excluded clock
          stay out. It cannot establish production capacity.{" "}
          <a href="#method">Inspect exclusions</a>.
        </Note>
      )}
    </>
  );
}
function Usage({ systems, arm }: { systems: Model[]; arm: Arm }) {
  const p = data.pilot;
  const sourceRows = arm === "planted" ? sourceExamples : sourceDrafts;
  return (
    <>
      <SectionTitle note="USD · archived API estimates or local API fee only">
        What did each attempt consume?
      </SectionTitle>
      <div className="tableScroll stacked">
        <table aria-label="Usage">
          <thead>
            <tr>
              <th>Verifier</th>
              <th>Valid schema</th>
              <th>Input tokens</th>
              <th>Output tokens</th>
              <th>API fees</th>
              <th>Per attempt</th>
              <th>Per completion</th>
            </tr>
          </thead>
          <tbody>
            {systems.map((m) => {
              const v = data.scores[m][arm];
              return (
                <tr key={m}>
                  <th scope="row">
                    {modelNames[m]}
                    <span className="rowDetail">
                      {v.usageCount} with token data
                    </span>
                  </th>
                  <td data-label="Valid schema">
                    {v.ok} / {v.attempted}
                  </td>
                  <td data-label="Input tokens">{value(v.input, 0)}</td>
                  <td data-label="Output tokens">{value(v.output, 0)}</td>
                  <td data-label="API fees">{usd(v.fees, 4)}</td>
                  <td data-label="Per attempt">{usd(v.perAttempt, 5)}</td>
                  <td data-label="Per completion">{usd(v.perCompleted, 5)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">
        Local inference has no API fee. Its machine, power and human costs still
        count. A completion is a valid response. An independently acceptable
        final listing has no known cost here. Token counts follow each
        provider's tokenizer and cache reporting.{" "}
        <a href="#costs">Model total monthly cost</a>.
      </p>
      <SectionTitle note="All four regions = title, bullets, description, attributes">
        Which parts did each response cite?
      </SectionTitle>
      <div className="tableScroll stacked">
        <table aria-label="Location coverage">
          <thead>
            <tr>
              <th>Verifier</th>
              <th>Median claims</th>
              <th>Title</th>
              <th>Bullets</th>
              <th>Description</th>
              <th>Attributes</th>
              <th>All four</th>
            </tr>
          </thead>
          <tbody>
            {systems.map((m) => {
              const s = data.scores[m][arm];
              return (
                <tr key={m}>
                  <th scope="row">{modelNames[m]}</th>
                  <td data-label="Median claims">{value(s.medianClaims)}</td>
                  {Object.entries(s.regions).map(([label, n]) => (
                    <td key={label} data-label={label}>
                      {n} / {s.ok}
                    </td>
                  ))}
                  <td data-label="All four">
                    {s.allRegions} / {s.ok}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">
        We counted explicit location labels in valid replies. Mentioning
        “attributes” shows at least one citation there. A missing label could
        mean the verifier skipped that section or used a different name. Neither
        measure proves completeness.
      </p>
      {sourceRows.length > 0 && (
        <p className="note">
          Qwen attributed at least one alert to a supplier field in{" "}
          <a
            href={routeCase(
              sourceRows[0].id,
              arm === "planted" ? "sources" : "sourceDrafts",
              "check",
              "qwen",
            )}
          >
            {sourceRows.length} of {data.scores.qwen[arm].ok} valid replies
          </a>
          . Check whether the listing actually made the claim.
        </p>
      )}
      <details className="readout">
        <summary>
          Unsupported claims, contradictions and attribute alerts
        </summary>
        <p>
          Counts reflect the verifier’s own classifications, including repeated
          claims. One product can contribute several mentions. See the actual
          evidence before deciding whether the verifier is right.
        </p>
        <div className="tableScroll stacked">
          <table aria-label="Claim diagnostics">
            <thead>
              <tr>
                <th>Model</th>
                <th>Total claims</th>
                <th>Unsupported</th>
                <th>Contradicted</th>
                <th>Attribute alerts</th>
                <th>Listings with one</th>
                <th>Supplier locations</th>
              </tr>
            </thead>
            <tbody>
              {systems.map((m) => {
                const s = data.scores[m][arm],
                  v = s.detail;
                return (
                  <tr key={m}>
                    <th scope="row">{modelNames[m]}</th>
                    <td data-label="Total claims">{value(s.totalClaims, 0)}</td>
                    <td data-label="Unsupported">{v.notSupported}</td>
                    <td data-label="Contradicted">{v.contradicted}</td>
                    <td data-label="Attribute alerts">{v.attributeAlerts}</td>
                    <td data-label="Listings with one">
                      {v.attributeCases} / {s.ok}
                    </td>
                    <td data-label="Supplier locations">
                      {v.supplierLocations}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p>
          “Supplier locations” counts a claim whose location starts with
          supplier. The prompt asks for claims from the listing. A source
          location warrants inspection. An attribute alert is any unsupported or
          contradicted claim with an attribute location.
        </p>
        <p>
          Explicit attribute paths in completed responses ·{" "}
          {systems
            .map((m) => {
              const v = data.scores[m][arm].detail;
              return (
                modelNames[m] + " " + v.namedFields + " / " + v.actualFields
              );
            })
            .join(" · ")}
          . Only the exact path, such as attributes.colour, counts. A generic
          “attributes” tag can still cover a correct fact.
        </p>
        {arm === "planted" && ready && (
          <p>
            <b>Did the explanation fit?</b> The fact score accepts either kind
            of alert. In{" "}
            <a href={routeCase("P002", "altered", "check", "qwen")}>P002</a>, a
            screw cap describes how the lid closes. It leaves the material
            unspecified. In{" "}
            <a href={routeCase("P012", "altered", "check", "qwen")}>P012</a>,
            the supplier states a different capacity. Qwen called the first
            claim a contradiction and the second unsupported. Read the cited
            values before using an alert to rewrite a listing.
          </p>
        )}
      </details>
      {p.first > 0 && (
        <>
          <SectionTitle note="All uncontended primary calls · Apple M4 Pro, 48 GB shared memory">
            What ran on the Mac?
          </SectionTitle>
          <div className="hardware">
            {[
              ["Qwen3.5 4B", "4.5B reported · NVFP4 · MLX"],
              [
                p.sizeVRAM ? value(p.sizeVRAM / 2 ** 30, 2) + " GiB" : "N/A",
                "Engine-reported model allocation",
              ],
              [
                p.peakRSS ? value(p.peakRSS / 1024, 2) + " GiB" : "N/A",
                "Peak sampled process RSS",
              ],
              [
                p.gpuMedian === null ? "N/A" : value(p.gpuMedian, 0) + "%",
                "Device GPU, median of " + value(p.gpuSamples, 0) + " samples",
              ],
              [value(p.decodeMedian), "Median generated tokens / s"],
            ].map(([n, k]) => (
              <div key={k}>
                <b>{n}</b>
                <span>{k}</span>
              </div>
            ))}
          </div>
          <p className="note">
            The GPU is shared with the desktop. Sampled process memory and model
            allocation can overlap. Hosted model sizes, quantization, hardware
            and private server speeds were unavailable.{" "}
            <a href="#flow">Compare deployment boundaries</a>.
          </p>
        </>
      )}
    </>
  );
}

function exportCSV(arm: Arm, mode: Mode, systems: Model[]) {
  const lines = [
    [
      "id",
      "sheet",
      "version",
      "model",
      "combination",
      "status",
      "decision",
      "rule_issues",
      "target_word_match",
      "claims",
      "seconds",
      "clock",
      "api_usd",
      "input_tokens",
      "output_tokens",
    ],
  ];
  const items = arm === "planted" ? [...originals, ...altered] : drafts;
  for (const c of items)
    for (const m of systems) {
      const o = c.results[m];
      if (!o) continue;
      const outcome =
        mode === "combined" && c.rules.length && o.status === "ok"
          ? "Flagged"
          : flag(o);
      lines.push([
        c.id,
        c.sheet,
        c.kind,
        m,
        mode,
        o.status,
        outcome,
        String(c.rules.length),
        o.matches == null ? "" : String(o.matches.length > 0),
        String(o.claims.length),
        String(o.seconds ?? ""),
        o.timeNote,
        String(o.fee),
        String(o.input ?? ""),
        String(o.output ?? ""),
      ]);
    }
  download(
    "checks-" + arm + "-" + mode + ".csv",
    lines
      .map((row) =>
        row.map((x) => '"' + x.replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n") + "\r\n",
    "text/csv;charset=utf-8",
  );
}

export function Compare({ query }: { query: URLSearchParams }) {
  const arm = query.get("set") === "drafts" ? "drafts" : "planted";
  const mode = query.get("mode") === "plain" ? "plain" : "combined";
  const route = (a: string, b: string) =>
    "#findings?view=compare&set=" + a + "&mode=" + b;
  const systems = models.filter(
    (m) =>
      (m !== "sol" || arm === "planted") && data.scores[m][arm].attempted > 0,
  );
  return (
    <>
      <section className="page">
        <a className="backlink" href="#findings">
          <Arrow back /> Main finding
        </a>
        <h1>
          What did each model <em>catch?</em>
        </h1>
        <p className="lede">
          {arm === "planted"
            ? "Each model read 40 listings twice, as written and with one change. A good check passes the first and flags the second."
            : "Each model checked the first drafts that an AI wrote for 60 products."}{" "}
          Switch off the store rules to see the model alone.
        </p>
        <div className="controls">
          <Toggle
            items={[
              ["40 pairs", route("planted", mode)],
              ["60 first drafts", route("drafts", mode)],
            ]}
            label="Listings"
            active={route(arm, mode)}
          />
          <Toggle
            items={[
              ["Rules + model", route(arm, "combined")],
              ["Model only", route(arm, "plain")],
            ]}
            label="Scoring"
            active={route(arm, mode)}
          />
          <button
            className="fileBtn"
            onClick={() => exportCSV(arm, mode, systems)}
          >
            Download checks <Icon name="save" />
          </button>
        </div>
        <Results arm={arm} key={arm} mode={mode} />
        {arm === "planted" ? (
          <>
            <Fold title="How much do disputed labels matter?">
              <Sensitivity />
            </Fold>
            <Fold title="What does a stronger result cost?">
              <Tradeoff mode={mode} />
            </Fold>
          </>
        ) : (
          <Fold title="Where did a person agree?">
            <Human />
          </Fold>
        )}
        <Fold title="How long did a check take?">
          <Speed arm={arm} key={"time" + arm} systems={systems} />
        </Fold>
        <Fold title="What did each attempt use, and what ran on the Mac?">
          <Usage arm={arm} systems={systems} />
        </Fold>
        <Fold title="Would escalation help?">
          <Routes key={"replay-" + arm} arm={arm} />
        </Fold>
        <div className="homeLinks">
          <a href="#method">
            Inspect the method <Arrow />
          </a>
          <a href="#costs">
            Estimate monthly costs <Arrow />
          </a>
        </div>
      </section>
    </>
  );
}
