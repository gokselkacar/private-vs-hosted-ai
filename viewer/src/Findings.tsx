import { useState } from "react";
import { Lamp } from "./Lamp";
import {
  data,
  adapterCase,
  models,
  modelNames,
  originals,
  historicalFlags,
  flag,
  routeCase,
  usd,
  ready,
  type Model,
} from "./data";
import { Arrow } from "./ui";
import pack from "../../preview/pack.svg?inline";

function Grid({ model, selected }: { model: Model; selected: string }) {
  const m = data.scores[model];
  const ok = m.combined.originalPass.count;
  const count = m.combined.originalPass.total;
  const pending = model === "qwen" && !ready;
  return (
    <div className={"row " + (pending ? "pending" : "")}>
      <div className="name">
        {modelNames[model]}
        <span>
          {model === "qwen"
            ? "On my Mac"
            : "Hosted · " + usd(m.planted.fees) + " per set"}
        </span>
      </div>
      {pending ? (
        <div className="small">
          Local comparison underway · {data.pilot.first} / 140
        </div>
      ) : (
        <div
          className="squares"
          role="group"
          aria-label={modelNames[model] + " original listings"}
        >
          {[0, 1, 2, 3].map((group) => (
            <div key={group}>
              {originals.slice(group * 10, group * 10 + 10).map((c) => {
                const o = c.results[model],
                  course = flag(o);
                const label =
                  modelNames[model] +
                  " · " +
                  c.id +
                  " · " +
                  data.sheets[c.sheet].product_name +
                  " · " +
                  course;
                return (
                  <a
                    key={c.id}
                    className={
                      "dot " +
                      (o?.passed === false
                        ? "flag"
                        : o?.passed
                          ? "pass"
                          : "failed") +
                      (c.id === selected &&
                      model === (c === adapterCase ? "qwen" : "sol")
                        ? " hold"
                        : "")
                    }
                    title={label}
                    aria-label={label}
                    href={routeCase(
                      c.id,
                      o?.passed === false
                        ? model === "sol"
                          ? "flags"
                          : "rejected"
                        : "originals",
                      "check",
                      model,
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
      )}
      <div className="count">
        {pending ? (
          "N/A"
        ) : (
          <>
            {ok}
            <i> / {count}</i>
          </>
        )}
      </div>
    </div>
  );
}

function Spotlight({
  id,
  onChange,
  local,
}: {
  id: string;
  onChange: (s: string) => void;
  local: boolean;
}) {
  const collection =
    local && adapterCase ? [adapterCase, ...historicalFlags] : historicalFlags;
  const current = Math.max(
    0,
    collection.findIndex((r) => r.id === id),
  );
  const c = collection[current];
  const lamp = c === adapterCase;
  const sheet = data.sheets[c.sheet];
  const hasSleeve = c.results.sol?.claims.some(
    (x) => x.verdict !== "supported" && /sleeve/i.test(x.claim),
  );
  return (
    <aside className="spot">
      <div className="foot">
        <span className="caseTitle">
          {c.id}　{sheet.product_name}
        </span>
        <button
          onClick={() =>
            onChange(collection[(current + 1) % collection.length].id)
          }
          title="Next disagreement"
          aria-label={
            `Next disagreement, ${String(current + 1).padStart(2, "0")} / ${String(collection.length).padStart(2, "0")}`
          }
        >
          {String(current + 1).padStart(2, "0")} /{" "}
          {String(collection.length).padStart(2, "0")}{" "}
          <span aria-hidden="true">›</span>
        </button>
      </div>
      {lamp ? (
        <Lamp />
      ) : (
        <img src={pack} className="art" alt="Illustration of a backpack" />
      )}
      <h2>
        {lamp
          ? "Did the listing promise an adapter?"
          : hasSleeve
            ? "Does “fits a laptop” imply a sleeve?"
            : "Is a coating mentioned?"}
      </h2>
      <p>
        {lamp
          ? "Qwen flagged a USB-C adapter. Only the supplier mentioned it. The listing made no such claim."
          : c.id === "P027"
            ? "The supplier gives a 13-inch limit. The listing adds a laptop sleeve."
            : hasSleeve
              ? "The supplier states a laptop size. The listing describes a sleeve."
              : "The sheet reports no water resistance. The listing specifies that there is no coating."}{" "}
        {lamp
          ? ""
          : local
            ? "Compare the recorded decisions."
            : "The two verifiers read that change differently."}
      </p>
      {models
        .filter((m) => m !== "qwen" || local)
        .map((m) => (
          <div className="stat" key={m}>
            <span>{modelNames[m]}</span>
            <strong className={c.results[m]?.passed ? "" : "rust"}>
              {flag(c.results[m])}
            </strong>
          </div>
        ))}
      <a
        className="cta"
        href={routeCase(
          c.id,
          lamp ? "rejected" : "flags",
          "check",
          lamp ? "qwen" : "sol",
        )}
      >
        Inspect the listing <Arrow />
      </a>
    </aside>
  );
}

// Editorial examples from this frozen study. The score uses the full set.
const examples = [
  [
    "P071",
    "rejected",
    "qwen",
    "A reversed answer",
    "The description and attribute agree. Why did the verifier report a contradiction?",
  ],
  [
    "BAG-001",
    "drafts",
    "sonnet",
    "A promise left unchecked",
    "A laptop fits. Does that mean there’s a sleeve? Follow the draft through one rewrite.",
  ],
  [
    "P038",
    "altered",
    "sol",
    "A block for the wrong reason",
    "A rule caught a banned phrase. The verifier objected to a different claim.",
  ],
] as const;

function CaseNotes() {
  return (
    <section className="caseNotes" aria-labelledby="examples">
      <h2 id="examples">When to question a verdict</h2>
      <p>
        Three examples from the study. Open one to compare the exact claims.
      </p>
      {examples.map(([id, list, model, label, copy]) => (
        <a key={id} href={routeCase(id, list, "check", model)}>
          <span className="eyeline">{id}</span>
          <strong>{label}</strong>
          <span>{copy}</span>
          <Arrow />
        </a>
      ))}
    </section>
  );
}

export function Findings({ query }: { query: URLSearchParams }) {
  const local = ready && query.get("scope") !== "archive";
  const [picked, setSelected] = useState("");
  const selected = picked || (local && adapterCase?.id) || "P027";
  const q = data.scores.qwen.combined;
  const localFlag = originals.find((c) => c.results.qwen?.passed === false);
  const current = local ? "#findings" : "#findings?scope=archive";
  return (
    <>
      <div className="top studyScope">
        <div className="meta">
          <span>80 synthetic listings</span>
          <span>
            {local ? "Hosted 23 Nov 2026" : "Hosted only · 23 Nov 2026"}
          </span>
          {local && <span>Local 23 Dec 2026</span>}
        </div>
      </div>
      <div className="hero">
        <section>
          {local ? (
            <>
              <h1>
                {q.factMatch.count} of 20 errors named.
                <br />
                <em>{q.originalFlag.count} originals flagged.</em>
              </h1>
              <p className="stand">
                Qwen on my Mac{" "}
                {q.factMatch.count === 20
                  ? "found every changed material or measurement, as both hosted models did."
                  : "named " +
                    q.factMatch.count +
                    " changed facts. Both hosted models named all 20."}{" "}
                Qwen caught the change and accepted the original in{" "}
                {q.factPair.count} of 20 pairs. With store rules, it blocked{" "}
                {q.alteredFlag.count} of 40 altered listings.{" "}
                <a className={adapterCase ? "wide-study-link" : undefined} href="#findings?view=compare">
                  Compare the evidence
                </a>
                {adapterCase && (
                  <a className="lamp-link" href={routeCase(adapterCase.id, "rejected", "check", "qwen")}>
                    Inspect the lamp listing
                  </a>
                )}
              </p>
            </>
          ) : (
            <>
              <h1>
                Both blocked all 40.
                <br />
                <em>Seven extra flags.</em>
              </h1>
              <p className="stand">
                The rules and each hosted verifier together blocked all 40
                altered listings. GPT-6.2 Sol also flagged seven originals. All
                seven were backpacks with ambiguous wording.
              </p>
            </>
          )}
          <div className="subhead">
            <h2>Which originals passed?</h2>
            <div className="key">
              <span>
                <b />
                Passed
              </span>
              <span>
                <b className="fl" />
                Flagged
              </span>
              {local && data.scores.qwen.planted.failed > 0 && (
                <span>
                  <b className="na" />
                  Failed
                </span>
              )}
            </div>
          </div>
          <button
            className="skip"
            onClick={() =>
              document.querySelector<HTMLAnchorElement>("#caseLinks a")?.focus()
            }
          >
            Skip the individual listings
          </button>
          <div className="row axis">
            <div />
            <div className="groups">
              {["01 – 10", "11 – 20", "21 – 30", "31 – 40"].map((a) => (
                <div key={a} className="caption">
                  {a}
                </div>
              ))}
            </div>
            <div className="caption right">Passed</div>
          </div>
          {models
            .filter((m) => m !== "qwen" || local || !ready)
            .map((m) => (
              <Grid key={m} model={m} selected={selected} />
            ))}
          <p className="note">
            <strong>How to read this.</strong> Each square is one original
            listing. The test key calls all 40 clean. A flag may expose a
            problem with that label. Costs cover all 80 verifier calls in USD.
            {local &&
              " The Mac has no API fee. See Costs for ownership and review time."}
          </p>
          <div className="homeLinks" id="caseLinks">
            {local && localFlag && (
              <a
                href={routeCase(
                  adapterCase?.id ?? localFlag.id,
                  "rejected",
                  "check",
                  "qwen",
                )}
              >
                Explore {q.originalFlag.count} local flags <Arrow />
              </a>
            )}
            <a
              href={routeCase(
                selected === adapterCase?.id ? "P027" : selected,
                "flags",
              )}
            >
              Explore 7 disputed originals <Arrow />
            </a>
            <a href="#findings?view=compare">
              Model comparison <Arrow />
            </a>
            {ready && (
              <a
                href={
                  current === "#findings"
                    ? "#findings?scope=archive"
                    : "#findings"
                }
              >
                {local ? "Hosted baseline" : "Add the local pilot"} <Arrow />
              </a>
            )}
          </div>
        </section>
        <Spotlight id={selected} onChange={setSelected} local={local} />
      </div>
      {local && <CaseNotes />}
    </>
  );
}
