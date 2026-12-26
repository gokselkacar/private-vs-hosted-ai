import { useState } from "react";
import { data, value, download } from "./data";
import { Fold, Icon, SectionTitle, Note } from "./ui";
import {
  crossing,
  unitCosts,
  estimate,
  initial,
  validate,
  groups,
  type Raw,
  type Estimate,
  type Inputs,
} from "./economics";
import "./costs.css";

type Currency = "USD" | "CAD";
type Money = (n: number | null, d?: number) => string;
function currency(unit: Currency, fx: number): Money {
  return (n, d = 2) =>
    n === null
      ? "N/A"
      : new Intl.NumberFormat("en-CA", {
          style: "currency",
          currency: unit,
          minimumFractionDigits: d,
          maximumFractionDigits: d,
        }).format(n * (unit === "CAD" ? fx : 1));
}
const pretty = (n: number) => value(n, 0);
function CapacityChart({
  m,
  x,
  money,
  unit,
}: {
  m: Estimate;
  x: Inputs;
  money: Money;
  unit: Currency;
}) {
  const [pair, change] = useState("13");
  const [showGap, setGap] = useState(true);
  const [one, two] = pair.split("").map((i) => m.rows[+i]);
  const point = crossing(one, two);
  const maxPossible = Math.min(
    one.capacity ?? Infinity,
    two.capacity ?? Infinity,
  );
  const possible =
    point !== null && Math.ceil(point) <= Math.floor(maxPossible);
  const unproven = [one, two].filter((row) => row.capacity === null);
  const span = Math.min(
    maxPossible,
    Math.max(1, Math.ceil(Math.max(x.n * 1.3, possible ? point * 1.22 : 0))),
  );
  const total = (p: typeof one, n: number) => p.overhead + p.variable * n;
  const gap = (n: number) =>
    two.overhead - one.overhead + n * (two.variable - one.variable);
  const height =
    (showGap
      ? Math.max(0.01, Math.abs(gap(0)), Math.abs(gap(span)))
      : Math.max(0.01, total(one, span), total(two, span))) * 1.15;
  const xPct = (n: number) => (n / span) * 100;
  const yPct = (v: number) =>
    showGap ? 50 - (50 * v) / height : 100 - (100 * v) / height;
  const count = point === null ? null : Math.ceil(point);
  const graphData = [0, 0.25, 0.5, 0.75, 1].map((f) => f * span);
  const pointText =
    point === null
      ? one.overhead === two.overhead && one.variable === two.variable
        ? "Both plans have the same estimated cost at every feasible volume."
        : "No positive crossing at these rates."
      : (point < 1
          ? "The estimated crossing is below one check."
          : "The two estimates cross near " +
            pretty(count!) +
            " checks per month.") +
        (possible ? "" : " That falls outside a volume limit for these plans.");
  return (
    <>
      <SectionTitle note="Monthly cost including review and operations">
        When could the costs cross?
      </SectionTitle>
      <div className="plans">
        <label>
          Compare two plans
          <select value={pair} onChange={(e) => change(e.target.value)}>
            {["13", "02", "12", "01", "03", "23"].map((v) => (
              <option key={v} value={v}>
                {m.rows[+v[0]].name} vs. {m.rows[+v[1]].name}
              </option>
            ))}
          </select>
        </label>
        <div className="choose" role="group" aria-label="Cost chart">
          <button aria-pressed={showGap} onClick={() => setGap(true)}>
            Cost difference
          </button>
          <button aria-pressed={!showGap} onClick={() => setGap(false)}>
            Totals
          </button>
        </div>
      </div>
      {showGap ? (
        <p className="note">
          I subtract the monthly cost of {one.name} from the cost of {two.name}.
          Above zero, {one.name} costs less. Below zero, {two.name} costs less.
          A circle marks where the plans cost the same, if that point falls
          within the graph.
        </p>
      ) : (
        <div className="legendCosts">
          <span>{one.name}</span>
          <span>{two.name}</span>
        </div>
      )}
      <figure
        className="projection"
        aria-label={
          "Monthly " +
          unit +
          (showGap ? " cost difference between " : " cost curves for ") +
          one.name +
          " and " +
          two.name
        }
      >
        <div className="plot">
          <div className="dollars">
            {(showGap ? [1, 0, -1] : [1, 0.5, 0]).map((f) => (
              <span key={f}>{money(height * f, height < 3 ? 3 : 0)}</span>
            ))}
          </div>
          <div className="curves">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {showGap ? (
                <>
                  <line
                    x1="0"
                    x2="100"
                    y1="50"
                    y2="50"
                    stroke="#52655d"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="5 4"
                  />
                  <line
                    x1="0"
                    x2="100"
                    y1={yPct(gap(0))}
                    y2={yPct(gap(span))}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth="3"
                    stroke="#185942"
                  />
                </>
              ) : (
                [one, two].map((p, i) => (
                  <line
                    key={p.name}
                    x1="0"
                    x2="100"
                    y1={yPct(p.overhead)}
                    y2={yPct(total(p, span))}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth="3"
                    strokeDasharray={i ? "7 5" : undefined}
                    stroke={i ? "#994121" : "#185942"}
                  />
                ))
              )}
            </svg>
            {possible && point! <= span && (
              <span
                className="cross"
                style={{
                  left: xPct(point!) + "%",
                  top: yPct(showGap ? 0 : total(one, point!)) + "%",
                }}
              />
            )}
            <div className="tickLabels">
              {[0, 0.5, 1].map((f) => (
                <span key={f}>
                  {span < 5 ? value(span * f, 2) : pretty(span * f)}
                </span>
              ))}
            </div>
          </div>
        </div>
        <figcaption>
          Monthly checks ·{" "}
          {span === maxPossible
            ? "Stops at assumed capacity"
            : "Illustrative range"}{" "}
          · {unit}
        </figcaption>
      </figure>
      <p className="calcLead">
        {pointText}{" "}
        {unproven.length > 0 &&
          "Capacity is unknown for " +
            unproven.map((r) => r.name).join(" and ") +
            ". This compares prices only."}
      </p>
      {one.total !== null && two.total !== null && (
        <p className="gapSummary">
          At {pretty(x.n)} checks,{" "}
          {money(one.total) === money(two.total)
            ? "the two totals round to the same amount."
            : (gap(x.n) > 0 ? one.name : two.name) +
              " costs about " +
              money(Math.abs(gap(x.n))) +
              " less."}
        </p>
      )}
      <p className="subtle">
        I compared estimated prices only. To know when switching would pay off
        in practice, you'd need comparable quality, availability and privacy,
        plus evidence that both plans could keep up with the workload. The graph
        stops at the first known capacity limit. I haven't tested the unknown
        limits.
      </p>
      <details className="readout">
        <summary>Show values and calculation</summary>
        <p>
          Monthly cost = fixed monthly spending + number of checks × cost per
          additional check. To find where the plans cost the same, subtract one
          plan's fixed costs from the other's. Then subtract their costs per
          additional check in the reverse order. Divide the first difference by
          the second. If both plans charge the same per additional check, there
          is no single crossing point.
        </p>
        <div className="tableScroll graphValues">
          <table>
            <thead>
              <tr>
                <th>Checks</th>
                <th>{one.name}</th>
                <th>{two.name}</th>
                <th>Difference</th>
              </tr>
            </thead>
            <tbody>
              {graphData.map((n) => (
                <tr key={n}>
                  <th scope="row" data-label="Checks">
                    {value(n, 2)}
                  </th>
                  <td data-label={one.name}>{money(total(one, n))}</td>
                  <td data-label={two.name}>{money(total(two, n))}</td>
                  <td data-label="Difference">{money(gap(n))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <Note>
        <strong>Rent versus token fees alone.</strong>{" "}
        {m.equal === null ? (
          "No positive rental and API fee crossing at these prices."
        ) : (
          <>
            One H100 costs {money(m.gpuRent)} to reserve for{" "}
            {value(x.gpuHours, 1)} hours. Matching that with Groq token fees
            would take about {pretty(Math.ceil(m.equal))} checks or{" "}
            {value(m.equal / m.gpuHours)} per usable GPU hour.{" "}
            {x.gpuRate === null
              ? "GPU speed is unknown."
              : x.gpuRate < m.equal / m.gpuHours
                ? "This exceeds your speed assumption."
                : "This fits your assumed speed."}
          </>
        )}{" "}
        {x.gcap !== null &&
          m.equal !== null &&
          Math.ceil(m.equal) > x.gcap &&
          "The assumed Groq volume limit is lower than that. "}
        This separate calculation excludes review, storage and operations.
      </Note>
    </>
  );
}

function CostSummary({
  x,
  m,
  unit,
}: {
  x: Inputs;
  m: Estimate;
  unit: Currency;
}) {
  const money = currency(unit, x.fx);
  const limit = Math.max(...m.rows.map((p) => p.total ?? 0), 0.01);
  const mac = m.rows[2];
  return (
    <>
      <section className="costResults" aria-live="polite">
        <h2>
          {pretty(x.n)} checks a month, estimated in {unit}
        </h2>
        <div className="bars">
          <div className="costKey">
            {["API or device", "Operations", "Review"].map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
          {m.rows.map((p) => (
            <div className="moneyBar" key={p.name}>
              <span>
                {p.name}
                <small>
                  {p.kind}
                  {p.capacity === null && ", " + p.capacityLabel.toLowerCase()}
                </small>
              </span>
              {p.total === null ? (
                <span className="subtle">Over capacity</span>
              ) : (
                <div aria-hidden>
                  {[p.compute!, p.operations, p.manual].map((v, i) => (
                    <i key={i} style={{ width: (100 * v) / limit + "%" }} />
                  ))}
                </div>
              )}
              <b>{money(p.total)}</b>
            </div>
          ))}
        </div>
        <p>
          I started with the same share of checks going to a person under all
          four plans. At {pretty(x.n)} checks a month and{" "}
          <b>{money(m.perReview)}</b> per review, each extra percentage point
          sent for review adds <b>{money((m.perReview * x.n) / 100)}</b> a
          month.
        </p>
        <details className="readout">
          <summary>See every amount in a table</summary>
          <div className="tableScroll stacked">
            <table aria-label="Monthly scenario costs">
              <thead>
                <tr>
                  {[
                    "Scenario",
                    "API or device",
                    "Operations",
                    "Review",
                    "Total",
                    "Per attempt",
                    "Capacity",
                  ].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {m.rows.map((p) => (
                  <tr key={p.name}>
                    <th scope="row">
                      {p.name}
                      <span className="rowDetail">{p.kind}</span>
                    </th>
                    <td data-label="API or device">{money(p.compute)}</td>
                    <td data-label="Operations">{money(p.operations)}</td>
                    <td data-label="Review">{money(p.manual)}</td>
                    <td data-label="Total">
                      <strong>{money(p.total)}</strong>
                    </td>
                    <td data-label="Per attempt">
                      {money(p.total === null ? null : p.total / x.n, 4)}
                    </td>
                    <td
                      data-label="Capacity"
                      className={p.total === null ? "rust" : ""}
                    >
                      {p.capacityLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
      <div className="allocation">
        <div>
          <h2>Will the machines keep up?</h2>
          <p>
            The Mac allows <strong>{pretty(Math.floor(m.macCap))}</strong>{" "}
            checks under the chosen schedule.
            {mac.total !== null && (
              <>
                {" "}
                That uses {value(m.busy)} of {value(x.macHours)} powered hours.
                Depreciation is {money(m.depreciation)}, active energy{" "}
                {money(m.macActive)} and idle energy {money(m.macIdle)}.
              </>
            )}
          </p>
          <p>
            To handle this workload, the rented GPU would need to complete{" "}
            <strong>{value(x.n / m.gpuHours)} checks per usable hour</strong>.
            You pay for idle hours too.{" "}
            {x.gpuRate === null
              ? "Until you enter a speed, the price only tells you what it costs to reserve the GPU."
              : "This uses your assumed throughput."}
          </p>
        </div>
      </div>
    </>
  );
}

function Sources() {
  return (
    <div className="references">
      <p>
        I checked prices on 23 Dec 2026.{" "}
        <a href="https://developers.openai.com/api/docs/pricing/">
          OpenAI's standard rates
        </a>{" "}
        and{" "}
        <a href="https://console.groq.com/docs/model/openai/gpt-oss-120b">
          Groq's rates for GPT-OSS 120B
        </a>{" "}
        are in US dollars per million text tokens.{" "}
        <a href="https://www.runpod.io/pricing">Runpod Secure Cloud</a> lists an
        hourly price for the H100 SXM. None of these three endpoints was tested
        in this study.
      </p>
      <p>
        The{" "}
        <a href="https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?start_date=2026-12-22&end_date=2026-12-22">
          Bank of Canada
        </a>{" "}
        reported 1 USD = 1.4347 CAD on 22 Dec 2026. The{" "}
        <a href="https://www.bchydro.com/accounts-billing/rates-energy-use/electricity-rates/residential-rates/flat.html">
          BC Hydro residential rate
        </a>{" "}
        is an example energy price. Use an actual business tariff and purchase
        quote when budgeting.
      </p>
      <p>
        I estimated average token counts from 140 saved Sonnet checks. Different
        models can split the same text into different numbers of tokens.
        Staffing, review, hardware, watts, lifetimes and schedules are
        assumptions. Excludes workers, graders, retries, taxes, provider
        minimums, downtime and harm from missed mistakes. The estimates apply to
        one verification per task.
      </p>
    </div>
  );
}

export function Costs() {
  const [raw, update] = useState<Raw>(initial);
  const [unit, setUnit] = useState<Currency>("USD");
  const [plan, choose] = useState(0);
  const [completed, finish] = useState("");
  const [accepted, approve] = useState("");
  const clearCounts = () => {
    finish("");
    approve("");
  };
  const set = (k: keyof Raw, v: string) => {
    if (k === "n" && v !== raw.n) clearCounts();
    update((old) => ({ ...old, [k]: v }));
  };
  const valid = validate(raw);
  const x = typeof valid === "string" ? null : valid;
  const m = x ? estimate(x) : null;
  const p = data.pilot;
  const per = p.perHour ? 3600 / p.perHour : null;
  const rates =
    m && x ? unitCosts(x.n, m.rows[plan].total, completed, accepted) : null;
  const price = x ? currency(unit, x.fx) : null;
  return (
    <>
      <div className="page" id="economics">
        <h1>
          What could these checks <em>cost each month?</em>
        </h1>
        <p className="lede">
          Choose how many listings to check each month. Compare two online AI
          services (APIs), a Mac and a rented graphics processor (GPU). I
          estimated the costs using prices I checked on 23 Dec 2026. These
          aren't actual bills.
        </p>
        <div className="calculator">
          <label>
            Monthly checks
            <input
              id="n"
              type="number"
              required
              min="1"
              max="1000000000"
              step="1"
              value={raw.n}
              onChange={(e) => set("n", e.target.value)}
            />
          </label>
          <label>
            Display currency
            <select
              id="currency"
              value={unit}
              onChange={(e) => setUnit(e.target.value as Currency)}
            >
              <option>USD</option>
              <option>CAD</option>
            </select>
          </label>
          <div className="choose" role="group" aria-label="Monthly presets">
            {[100, 1000, 10000, 100000].map((n) => (
              <button
                key={n}
                aria-pressed={+raw.n === n}
                onClick={() => set("n", String(n))}
              >
                {pretty(n)}
              </button>
            ))}
          </div>
        </div>
        {m && x ? (
          <CostSummary x={x} m={m} unit={unit} />
        ) : (
          <p className="formError" role="alert">
            {String(valid)}
          </p>
        )}
        {x && m && rates && price && (
          <details className="readout unitCosts">
            <summary>What does one acceptable result cost?</summary>
            <p>
              For one month on the selected plan, enter how many checks returned
              usable data. Then enter how many of those met your quality
              standard in an independent review. The study did not include an
              independent review of every result.
            </p>
            <div className="inputGrid">
              <label>
                Scenario
                <select
                  id="plan"
                  value={plan}
                  onChange={(e) => {
                    choose(+e.target.value);
                    clearCounts();
                  }}
                >
                  {m.rows.map((r, i) => (
                    <option value={i} key={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Checks completed out of {pretty(x.n)} attempts
                <input
                  id="completed"
                  type="number"
                  min="0"
                  max={x.n}
                  step="1"
                  placeholder="Unknown"
                  value={completed}
                  onChange={(e) => finish(e.target.value)}
                />
              </label>
              <label>
                Independently accepted
                <input
                  id="accepted"
                  type="number"
                  min="0"
                  max={completed === "" ? x.n : +completed}
                  step="1"
                  placeholder="Unknown"
                  value={accepted}
                  onChange={(e) => approve(e.target.value)}
                />
              </label>
            </div>
            {typeof rates === "string" ? (
              <p className="formError" role="alert">
                {rates}
              </p>
            ) : (
              <div className="unitAmounts inputGrid" aria-live="polite">
                <span>
                  Per attempt <strong>{price(rates.attempt, 4)}</strong>
                </span>
                <span>
                  Per completion <strong>{price(rates.completed, 4)}</strong>
                </span>
                <span>
                  Per accepted check <strong>{price(rates.accepted, 4)}</strong>
                </span>
              </div>
            )}
            <p>
              Each cost uses the full monthly estimate divided by the
              corresponding count. No cost per check appears if the count is
              blank or zero, or if the workload exceeds capacity. Changing the
              plan or the number of checks clears both counts.
            </p>
          </details>
        )}
        <SectionTitle
          note={
            <button
              className="fileBtn"
              onClick={() => {
                update(initial);
                setUnit("USD");
                choose(0);
                clearCounts();
              }}
            >
              Reset assumptions <Icon name="reset" />
            </button>
          }
        >
          Change assumptions
        </SectionTitle>
        <p className="subtle">
          Open a group to change its values. Each value keeps the unit shown.
          Switching the currency only changes the displayed costs. Leave unknown
          API limits and GPU speed empty.
        </p>
        <div className="assumptions">
          {groups.map(([name, note, fields], i) => (
            <details key={name}>
              <summary>{name}</summary>
              <div className="inputGrid">
                {fields.map((field) => {
                  const [id, label, v, min = 0, max = 1e9] = field as readonly [
                    keyof Raw,
                    string,
                    number | null,
                    number?,
                    number?,
                  ];
                  return (
                    <label key={id}>
                      {label}
                      <input
                        id={id}
                        type="number"
                        step={id === "lcap" || id === "gcap" ? "1" : "any"}
                        min={min}
                        max={max}
                        required={v !== null}
                        placeholder={v === null ? "Unknown" : undefined}
                        value={raw[id]}
                        onChange={(e) => set(id, e.target.value)}
                      />
                    </label>
                  );
                })}
              </div>
              <p className="subtle">{note}</p>
              {i === 2 && per !== null && (
                <div className="samplePrice">
                  In the main test sessions with complete timing records, the
                  Mac averaged {value(per, 2)} seconds per completed check. I
                  ran a small sample one check at a time. That cannot tell us
                  how many checks the Mac could keep up with over time.{" "}
                  <button
                    className="textBtn"
                    onClick={() => set("macsec", String(+per.toFixed(3)))}
                  >
                    Try this timing as an assumption
                  </button>
                </div>
              )}
            </details>
          ))}
        </div>
        {m && x && (
          <>
            <button
              className="fileBtn"
              disabled={typeof rates === "string"}
              onClick={() =>
                download(
                  "cost-scenario.json",
                  JSON.stringify(
                    {
                      version: 2,
                      scope: "illustrative single verifier estimates",
                      inputs: x,
                      displayCurrency: unit,
                      monthlyUSD: m.rows,
                      unitEstimateUSD: {
                        scenario: m.rows[plan].name,
                        ...(rates && typeof rates !== "string" ? rates : {}),
                      },
                      referenceDate: "2026-12-23",
                    },
                    null,
                    2,
                  ),
                  "application/json",
                )
              }
            >
              Save assumptions and USD calculations <Icon name="save" />
            </button>
            <Fold title="When could the costs cross?">
              <CapacityChart
                m={m}
                x={x}
                money={currency(unit, x.fx)}
                unit={unit}
              />
            </Fold>
          </>
        )}
        <Fold title="Where the numbers come from">
          <Sources />
        </Fold>
      </div>
    </>
  );
}
