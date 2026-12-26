import {
  data,
  products,
  download,
  flag,
  routeCase,
  time,
  usd,
  value,
  type Observation,
  type Measurement,
} from "./data";
import { Arrow, Fold, Icon, SectionTitle, Note } from "./ui";
import "./method.css";

const p = data.pilot;
const h = data.historical;
const ids = data.protocol.repeatIds;
const captions = [
  "Pass every first draft",
  "Worker stops + rules",
  "Add Sonnet",
  "Allow one rewrite",
];
const tests = data.smoke.map((o, i) => ({ id: "Smoke " + (i + 1), o }));
const checks = products.flatMap((c) =>
  [c.results.qwen, ...(data.repeats[c.id] ?? [])]
    .filter((o): o is Observation => !!o)
    .map((o) => ({ id: c.id, o })),
);
const attempts = [...tests, ...checks]
  .flatMap(({ id, o }) => (o.attempts ?? []).map((a) => ({ id, a })))
  .sort((l, r) => l.a.attempt - r.a.attempt);
const issues = attempts.filter((x) => !x.a.valid || x.a.status !== "ok");
const completed = ids.map((id) =>
  [data.cases[id].results.qwen, ...(data.repeats[id] ?? [])].filter(
    (o): o is Observation => !!o,
  ),
);
const repeated = completed.filter((v) => v.length > 1);
const comparable = repeated.filter((seq) =>
  seq.every((o) => o.status === "ok"),
);
const flips = comparable.filter(
  (seq) => new Set(seq.map((o) => o.passed)).size > 1,
).length;
const varying = comparable.filter(
  (seq) => new Set(seq.map((o) => JSON.stringify(o.claims))).size > 1,
).length;
const missing = comparable.filter((seq) =>
  seq.some((o) => !o.regions.attributes),
).length;
function timing(a: Measurement) {
  return (
    (a.valid ? time(a.wall) : "Excluded · " + a.reasons.join(", ")) +
    (a.status !== "ok" ? " · " + a.status : "")
  );
}
function Trials() {
  const all = p.status.ok ?? 0;
  const excluded = checks.filter((r) => r.o.attempts?.[0]?.valid === false);
  const resolved = excluded.filter((r) => r.o.timeNote === "replacement");
  return (
    <>
      <SectionTitle note="One request at a time · no external calls">
        What ran locally?
      </SectionTitle>
      <div className="countsBar">
        {[
          [data.smoke.length, "Smoke checks"],
          [p.first, "First attempts"],
          [p.replacement, "Timing replacements"],
          [p.follow, "Stability repeats"],
        ].map(([n, label]) => (
          <div key={label}>
            <span>{n}</span>
            {label}
          </div>
        ))}
      </div>
      <p className="methodLine">
        The ledger reserved <strong>{p.attempts} of 168</strong> attempts. {all}{" "}
        completed with valid structured output. {p.attempts - all} failed or
        have unknown status. {p.status.timeout ?? 0} timed out. Total reported
        usage across all attempts was {value(p.input, 0)} input and{" "}
        {value(p.output, 0)} output tokens. The sum of recorded request times
        was {value(p.allSeconds / 60, 1)} minutes, including excluded attempts.
      </p>
      <details className="readout">
        <summary>Failures and timing exclusions · {issues.length}</summary>
        <p>
          Among primary and stability observations, {excluded.length} first
          clocks were invalid. {resolved.length} have a usable replacement.
          Preserve the original quality decision even if another call gives a
          different answer. A replacement uses one of the planned repeat slots.
        </p>
        {issues.map(({ id, a }) => (
          <div className="exception" key={a.attempt}>
            <strong>
              #{a.attempt}　
              {Object.hasOwn(data.cases, id) ? (
                <a href={routeCase(id, "all", "check", "qwen")}>{id}</a>
              ) : (
                id
              )}
            </strong>
            <span>
              {timing(a)} · recorded {time(a.wall)}
            </span>
          </div>
        ))}
        <p>
          Device counters were sampled about every 3 seconds plus the start and
          end. A change in a coordination note, substantial swap activity,
          competing runner, unusual TCP destination, high CPU, memory pressure,
          thermal or power change, or a monitoring gap can invalidate the clock.
          “Swap growth” in the first log also covers pages moving out while net
          usage fell. Throughput excludes whole affected blocks.
        </p>
      </details>
      <details className="readout">
        <summary>
          Repeatability · {repeated.length} of {ids.length} selected cases
          repeated
        </summary>
        <p>
          We selected one pair per alteration type plus four first drafts before
          local inference. Cases with at least two valid responses and no
          failures had {flips} verdict flips across {comparable.length} cases.
          The exact claim list changed in {varying}. At least one round lacked
          an explicit attribute citation in {missing}. A blank round means it
          did not run.
        </p>
        <div className="tableScroll stacked">
          <table>
            <thead>
              <tr>
                <th>Case</th>
                <th>First attempt</th>
                <th>Round 2</th>
                <th>Round 3</th>
              </tr>
            </thead>
            <tbody>
              {ids.map((id, i) => (
                <tr key={id}>
                  <th scope="row">
                    <a
                      href={routeCase(
                        id,
                        data.repeats[id] ? "repeats" : "all",
                        "check",
                        "qwen",
                      )}
                    >
                      {id}
                    </a>
                  </th>
                  {[1, 2, 3].map((round) => {
                    const o = completed[i].find(
                      (obs) => obs.attempts?.[0].round === round,
                    );
                    return (
                      <td key={round} data-label={"Round " + round}>
                        {o ? (
                          <>
                            {flag(o)} · {o.claims.length} claims ·{" "}
                            {time(o.seconds)}
                          </>
                        ) : (
                          "N/A"
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Output length and timing vary with prompt caching and model load. Use
          these as repeated observations, never as independent products.
        </p>
      </details>
      <details className="readout">
        <summary>Smoke checks and context settings</summary>
        <p>
          Four separate drinkware examples tested material, capacity, banned
          wording and a missing field before the primary run. These fixtures
          never enter the score. The fourth answer flagged the base and lid
          despite citing evidence for them.
        </p>
        {tests.map(({ id, o }) => (
          <div key={id} className="exception">
            <strong>{id}</strong>
            <span>
              {flag(o)} · {o.claims.length} claims · {time(o.seconds)} ·{" "}
              {value(o.attempts?.[0].loadMs, 0)} ms load
            </span>
          </div>
        ))}
        <p>
          Qwen3.5 4B ran on an M4 Pro with 48 GB of shared memory. Ollama
          0.40.25 selected MLX, NVFP4, safetensors and 4.5B reported parameters.
          The compatibility manifest starts with 3b6225ff0711, the loaded MLX
          manifest with 7f3251fa6878. Their 731 payload layers match. A change
          in the order of reported defaults halted a restart before dispatch.
          The versioned comparison now sorts the same lines.
        </p>
        <p>
          Local requests use a temperature of 0, seed 231226, thinking off, an
          8,192-token context and a 4,096-token output ceiling. Settings are
          requested values. The backend does not echo every effective option.
          The historical clients allowed 16,000 output tokens, medium verifier
          reasoning and up to six concurrent calls. The systems differ in
          tokenization, caching, hardware and scheduling.
        </p>
      </details>
    </>
  );
}
function History() {
  return (
    <>
      <SectionTitle note="23 Nov 2026 · same 60 synthetic products">
        What happened after a rewrite?
      </SectionTitle>
      <div className="tableScroll stacked">
        <table aria-label="Historical routes">
          <thead>
            <tr>
              <th>Policy</th>
              <th>Passed</th>
              <th>Human review</th>
              <th>Grader concerns¹</th>
              <th>Missing field¹</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(h.modes).map(([key, row], i) => (
              <tr key={key}>
                <th scope="row">{captions[i]}</th>
                <td data-label="Passed">{row.passed}</td>
                <td data-label="Human review">{row.review}</td>
                <td data-label="Grader concerns¹">
                  {row.grader_flagged} / {row.passed}
                </td>
                <td data-label="Missing field¹">
                  {row.missing} / {row.passed}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">
        ¹ Passed listings only. These policies reuse the same saved outputs. The
        separate Opus grader found {h.modes.A.grader_claims} invented claim
        occurrences across {h.modes.A.grader_flagged} first drafts. Its opinion
        did not change the route.
      </p>
      <div className="methodText">
        <div>
          <h3>What improved</h3>
          <p>
            Haiku wrote a listing. Rules checked store policy. Sonnet checked
            facts. A worker report of missing or conflicting data went to a
            person. Other findings allowed one rewrite. {h.retry.recovered} of{" "}
            {h.retry.retried} rewrites passed. One backpack still lacked a
            required attribute.{" "}
            <a href={routeCase("BAG-001", "drafts", "result")}>
              Replay both attempts
            </a>
            .
          </p>
          <p>
            The main archive estimated {usd(+h.fullFee, 5)} for all its roles,
            including the 80 planted checks and grading. This is a research bill
            estimate. It does not price a verified acceptable listing.
          </p>
        </div>
        <div>
          <h3>Who checked the grader?</h3>
          <p>
            Only 13 of 60 drafts have human labels for every claim Sonnet
            listed. The file contains 849 rows, 481 blank. Just 368 of 1,707
            verifier-selected claim occurrences have labels. A claim that Sonnet
            omitted could never appear in this review.
          </p>
          <p>
            Seven labels changed after model feedback. Reconstructing the
            earlier labels gives 361 of 368 in agreement with the verifier. The
            revised labels agree on all 368. The separate grader agrees with the
            revised draft-level labels in 10 of 13 cases.{" "}
            <a href={routeCase("DRK-010", "drafts", "check", "sonnet")}>
              Inspect one disagreement
            </a>
            .
          </p>
        </div>
      </div>
    </>
  );
}
export function Method() {
  return (
    <>
      <div className="page">
        <h1>
          Same listing. <em>Different check.</em>
        </h1>
        <p className="lede">
          Can a small local model spot unsupported statements without rejecting
          sound work? All 60 products are fictional, and no listing was ever
          published.
        </p>
        <div className="methodIntro">
          <div>
            <h2>40 pairs</h2>
            <p className="subtle">Controlled edits</p>
            <p>
              One original and one altered twin per sheet. Ten changes each to
              material, measurement, wording and required fields. Labels
              describe the intended change. The original may contain other
              ambiguities.
            </p>
          </div>
          <div>
            <h2>60 drafts</h2>
            <p className="subtle">Generated listings</p>
            <p>
              The same first drafts across verifiers. Many of their products
              also appear in the pairs. A separate model graded them against a
              key. The two sets cannot be combined into a single accuracy.
            </p>
          </div>
          <div>
            <h2>Rules and models</h2>
            <p className="subtle">Separate decisions</p>
            <p>
              Code checks required fields and wording. A verifier flags
              unsupported or contradicted claims. Failed requests get their own
              status. The full historical workflow also used worker stops and
              one possible rewrite.
            </p>
          </div>
        </div>
        <Note>
          <strong>What counts as detection?</strong> For a factual edit, a
          flagged proposition must name the planted material or changed number
          and unit. This text match ignores explanatory evidence, normalizes
          common unit spellings and can miss paraphrases. A separate pair score
          also requires a pass on the original.{" "}
          <a href="#findings?view=compare">Compare the denominators</a>.
        </Note>
        <SectionTitle>Where the evidence stops</SectionTitle>
        <p className="methodLine">
          Synthetic retail templates are narrow. The study is a pilot with no
          fresh held-out test. It cannot isolate the effect of privacy,
          quantization or parameter count. The hosted results were collected
          earlier. A separately hosted open model would measure that API. A
          private GPU deployment needs its own security review and load test.
        </p>
        <p className="methodLine">
          Keep the prompt fixed for confirmation. Have people independently
          review unseen originals and edits before unblinding model outcomes.
          Sample accepted listings too. Document missed claims, ambiguous labels
          and review time. Never use the same cases to tune and to claim
          generalization.
        </p>
        <Fold title="What ran locally?">
          <Trials />
        </Fold>
        <Fold title="What happened after a rewrite?">
          <History />
        </Fold>
        <Fold title="How to check the work">
          <SectionTitle note="Offline, reproducible evidence">
            How to check the work
          </SectionTitle>
          <p className="methodLine">
            We regenerated the fixtures, reran the rules and reproduced the
            three saved reports byte for byte on isolated copies. All 140 input
            messages matched the historical serializer. The archives lack
            wire-level request hashes. We preserved the supplier ID and hid the
            alteration, key, model answers and scores from the local runner.
          </p>
          <details className="readout">
            <summary>Read the actual verifier prompt and output schema</summary>
            <pre>{data.protocol.prompt}</pre>
            <pre>{JSON.stringify(data.protocol.schema, null, 2)}</pre>
            <p>
              Both inputs include the supplier sheet and the listing as JSON.
              The local schema constrains syntax. A second parser rejects empty
              claims, blank fields, duplicate keys, unknown values, unexpected
              fields and incomplete responses.
            </p>
          </details>
          <details className="readout">
            <summary>Study identifiers, hashes and commands</summary>
            <dl className="hashes">
              {Object.entries(data.provenance).map(([name, digest]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{digest}</dd>
                </div>
              ))}
            </dl>
            <p>
              On an isolated checkout with the frozen inputs and local records,
              validate and rebuild without calling a model.
            </p>
            <pre>
              {[
                ".venv/bin/python -B -m study.run validate",
                ".venv/bin/python -B -m study.report",
                ".venv/bin/python -IB audit/verify_pilot.py",
                "cd viewer && pnpm run build",
              ].join("\n")}
            </pre>
            <p>
              Use the viewer’s CSV export for one arm, or the full synthetic
              evidence below. The export excludes private runtime logs, keys,
              process IDs and the grading key. With the project’s Python
              checker, recount the finished download without the local database.
            </p>
            <pre>
              python3 -IB audit/verify_pilot.py --export synthetic-study-v1.json
            </pre>
          </details>
        </Fold>
        <div className="homeLinks">
          <button
            className="fileBtn"
            onClick={() =>
              download(
                "synthetic-study-v1.json",
                JSON.stringify(data),
                "application/json",
              )
            }
          >
            Download synthetic evidence <Icon name="save" />
          </button>
          <a href="#findings?view=compare">
            Compare models <Arrow />
          </a>
          <a href="#flow">
            Inspect data handling <Arrow />
          </a>
        </div>
      </div>
    </>
  );
}
