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
import { Arrow, Icon, site } from "./ui";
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
        <span>{model === "qwen" ? "On my Mac" : "Hosted"}</span>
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
          {sheet.product_name} <small>{c.id}</small>
        </span>
        <button
          onClick={() =>
            onChange(collection[(current + 1) % collection.length].id)
          }
          title="Next disagreement"
          aria-label={`Next disagreement, ${current + 1} of ${collection.length}`}
        >
          {current + 1} of {collection.length} <Icon name="chevron" />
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
            : "The two models read that change differently."}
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
    "The description and attribute agree. Why did the model report a contradiction?",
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
    "A rule caught a banned phrase. The model objected to a different claim.",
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
          <strong>{label}</strong>
          <span>{copy}</span>
          <span className="eyeline">{id}</span>
          <Arrow />
        </a>
      ))}
    </section>
  );
}

// What a model flagged on its own, and what only the store rules caught.
const alone = (m: Model) => data.scores[m].plain.alteredFlag.count;
const added = (m: Model) =>
  data.scores[m].combined.alteredFlag.count - alone(m);
export function Findings({ query }: { query: URLSearchParams }) {
  const local = ready && query.get("scope") !== "archive";
  const [picked, setSelected] = useState("");
  const selected = picked || (local && adapterCase?.id) || "P027";
  const q = data.scores.qwen.combined;
  const localFlag = originals.find((c) => c.results.qwen?.passed === false);
  const current = local ? "#findings" : "#findings?scope=archive";
  return (
    <>
      <div className="hero">
        <section>
          {local ? (
            <>
              <h1>
                Can a small AI on my Mac <em>catch a wrong listing?</em>
              </h1>
              <p className="stand">
                In the original study, it named {q.factMatch.count} of 20
                changed facts. It also flagged {q.originalFlag.count} of 40
                originals that the test calls correct.
              </p>
              <p className="first">
                Read <a href={site + "listings/"}>the listings</a> first.
              </p>
            </>
          ) : (
            <>
              <h1>
                With store rules, both hosted models blocked all 40 changes.{" "}
                <em>One also flagged seven originals.</em>
              </h1>
              <p className="stand">
                On their own, Sonnet flagged {alone("sonnet")} of the 40 altered
                listings and Sol {alone("sol")}. Store rules added{" "}
                {added("sonnet")} and {added("sol")} to reach 40 each. GPT-6.2
                Sol also flagged seven originals. All seven were backpacks with
                ambiguous wording.
              </p>
            </>
          )}
          <div className="subhead">
            <h2>Which of the 40 originals passed?</h2>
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
          {models
            .filter((m) => m !== "qwen" || local || !ready)
            .map((m) => (
              <Grid key={m} model={m} selected={selected} />
            ))}
          <p className="note">
            <strong>How to read this.</strong> Each square is one original
            listing. The test calls all 40 correct. A flag may expose a problem
            with that label.
          </p>
          <Spotlight id={selected} onChange={setSelected} local={local} />
          {local && (
            <p className="more-result">
              Qwen on my Mac{" "}
              {q.factMatch.count === 20
                ? "found every changed material or measurement, as both hosted models did."
                : "named " +
                  q.factMatch.count +
                  " changed facts. Both hosted models named all 20."}{" "}
              Qwen caught the change and accepted the original in{" "}
              {q.factPair.count} of 20 pairs. On its own it flagged{" "}
              {alone("qwen")} of 40 altered listings. Store rules added{" "}
              {added("qwen")} to reach {q.alteredFlag.count}.{" "}
              <a
                className={adapterCase ? "wide-study-link" : undefined}
                href="#findings?view=compare"
              >
                Compare the evidence
              </a>
              {adapterCase && (
                <a
                  className="lamp-link"
                  href={routeCase(adapterCase.id, "rejected", "check", "qwen")}
                >
                  Inspect the lamp listing
                </a>
              )}
            </p>
          )}
          <p className="top">
            <span className="meta">
              80 synthetic listings.{" "}
              {local
                ? "Hosted models checked them on 23 Nov 2026, the Mac on 23 Dec 2026."
                : "Hosted only. Checked on 23 Nov 2026."}{" "}
              All 80 checks cost {usd(data.scores.sonnet.planted.fees)} with
              Sonnet and {usd(data.scores.sol.planted.fees)} with Sol.
              {local &&
                " The Mac has no fee per request. See Costs for ownership and review time."}
            </span>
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
            <a href={site + "listings/?models=all"}>
              Compare 7 models on 20 pairs <Arrow />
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
      </div>
      {local && <CaseNotes />}
      {local && (
        <section className="takeaway" aria-labelledby="take">
          <h2 id="take">What I take from this study</h2>
          <p>
            A wrong fact misleads buyers. The small AI on my Mac named all{" "}
            {q.factMatch.count} changed facts. It also flagged{" "}
            {q.originalFlag.count} of 40 listings the test calls correct, so a
            person still has to check its flags. Two simple store rules caught
            the {added("qwen")} changed listings it did not flag.
          </p>
        </section>
      )}
    </>
  );
}
