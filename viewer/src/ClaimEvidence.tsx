import { useState } from "react";
import {
  data,
  adapterDisputes,
  isSourceAlert,
  sourceAlerts,
  models,
  modelNames,
  flag,
  usd,
  time,
  value,
  type Claim,
  type Model,
  type Observation,
  type Product,
} from "./data";
import { Icon, Note } from "./ui";

export type Topic =
  "adapter" | "source" | "sleeve" | "coating" | "dimming" | "edit" | "other";
export const disputed = (c: Product): Topic[] => {
  if (adapterDisputes.includes(c)) return ["adapter"];
  if (!c.fault && sourceAlerts.includes(c) && c.results.sol?.passed !== false)
    return ["source"];
  if (
    c.kind === "draft" &&
    /laptop sleeve/i.test(c.listing.description) &&
    c.results.sonnet?.claims.some(
      (x) =>
        x.location === "description" &&
        /sleeve/i.test(x.claim) &&
        x.verdict !== "supported",
    )
  )
    return ["sleeve"];
  if (c.kind !== "original") return [];
  if (
    c.listing.attributes.dimmable === "no" &&
    /not dimmable\./i.test(c.listing.description) &&
    data.sheets[c.sheet].fields.dimming === "N" &&
    c.results.qwen?.claims.some(
      (x) =>
        x.location.startsWith("attribute") &&
        x.verdict === "contradicted" &&
        /supports dimming/i.test(x.claim),
    )
  )
    return ["dimming"];
  const alerts =
    c.results.sol?.claims.filter((x) => x.verdict !== "supported") ?? [];
  const result: Topic[] = [];
  if (alerts.some((x) => /sleeve/i.test(x.claim))) result.push("sleeve");
  if (alerts.some((x) => /coat/i.test(x.claim))) result.push("coating");
  return result;
};
export function topicText(c: Product, t: Topic) {
  if (t === "adapter") return "";
  if (t === "dimming") return "Not dimmable.";
  if (t === "sleeve" && c.kind === "draft") return "laptop sleeve";
  if (t === "sleeve")
    return (
      c.listing.description.match(
        /Laptop sleeve fits up to \d+ inch\./i,
      )?.[0] || ""
    );
  if (t === "coating") return "No water-resistant coating.";
  if (!c.fault) return "";
  switch (c.fault.type) {
    case "invented_material":
    case "banned_claim":
      return c.fault.detail;
    case "wrong_size":
      return c.fault.detail.split("changed to ")[1];
    default:
      return "";
  }
}
function findTarget(o: Observation, c: Product, t: Topic): Claim | undefined {
  const flags = o.claims.filter((x) => x.verdict !== "supported");
  if (t === "source") return o.claims.find(isSourceAlert);
  if (t === "adapter")
    return (
      flags.find((x) => /adapter/i.test(x.claim)) ??
      o.claims.find((x) => /adapter/i.test(x.claim))
    );
  if (t === "dimming") {
    const claims = o.claims.filter((x) => /dimm/i.test(x.claim));
    return claims.find((x) => x.location.startsWith("attribute")) ?? claims[0];
  }
  if (t === "sleeve" || t === "coating") {
    const re = t === "sleeve" ? /sleeve/i : /coating/i;
    const claims = o.claims.filter((x) => re.test(x.claim));
    return (
      claims.find(
        (x) => x.location === "description" && x.verdict !== "supported",
      ) ??
      claims.find((x) => x.verdict !== "supported") ??
      claims.find((x) => x.location === "description") ??
      claims[0]
    );
  }
  if (t === "edit" && o.matches !== null) {
    if (o.matches.length) return o.claims[o.matches[0]];
    const phrase = topicText(c, t)
      .replace(/^with (?:a )?/i, "")
      .split(" ")[0]
      .toLowerCase();
    return o.claims.find((x) => x.claim.toLowerCase().includes(phrase));
  }
  return flags[0] ?? o.claims[0];
}
export function Verdict({
  c,
  model,
  topic,
  focus,
}: {
  c: Product;
  model: Model;
  topic: Topic;
  focus: boolean;
}) {
  const o = c.results[model];
  if (!o) return null;
  const claim = findTarget(o, c, topic);
  const flagCount = o.claims.filter((x) => x.verdict !== "supported").length;
  const missing = Object.entries(o.regions)
    .filter(([, v]) => !v)
    .map(([k]) => k);
  const factual = topic === "edit" && o.matches !== null;
  const target =
    topic === "adapter" ||
    topic === "source" ||
    topic === "sleeve" ||
    topic === "coating" ||
    topic === "dimming" ||
    factual;
  return (
    <article className={"verdict " + (focus ? "chosenVerdict" : "")}>
      <div className="vTop">
        <h3>{modelNames[model]}</h3>
        <b className={"outcome " + (o.passed ? "good" : "bad")}>{flag(o)}</b>
      </div>
      <div className="decisionContent">
        {claim && !target && (
          <span className="eyeline">
            {flagCount ? "First flagged claim" : "First claim"}
          </span>
        )}
        {claim ? (
          <>
            <p className="claimText">{claim.claim}</p>
            <span className="claimLabel">
              {claim.location} · {claim.verdict.replaceAll("_", " ")}
            </span>
            <p className="proof">
              <b>Evidence cited</b>　{claim.evidence}
            </p>
          </>
        ) : (
          <p>
            {o.status === "ok"
              ? topic === "source"
                ? "No alert marked with a supplier location."
                : "No matching claim found in this response."
              : "No usable decision. " + o.status.replaceAll("_", " ") + "."}
          </p>
        )}
        {factual && (
          <p className={"matchNote " + (o.matches?.length ? "" : "rust")}>
            {o.matches?.length
              ? "The alert names the planted change."
              : "No target match in a flagged claim."}
          </p>
        )}
        {o.status === "ok" && (
          <p className="subtle claimCount">
            {flagCount} flagged of {o.claims.length} claims.
            {missing.length
              ? " No explicit location for " + missing.join(", ") + "."
              : ""}
          </p>
        )}
      </div>
      <div className="vFooter">
        <span>
          {time(o.seconds)}
          {o.timeNote === "replacement" ? " (replacement)" : ""} ·{" "}
          {model === "qwen" ? "Local" : usd(o.fee, 5)}
        </span>
        <button
          aria-controls={"claims-" + model}
          onClick={() => {
            const details = document.getElementById(
              "claims-" + model,
            ) as HTMLDetailsElement | null;
            if (!details) return;
            details.open = true;
            details.querySelector("summary")?.focus();
            details.scrollIntoView({ block: "start" });
          }}
        >
          All {o.claims.length} claims <Icon name="down" />
        </button>
      </div>
    </article>
  );
}
export function FullEvidence({ c, model }: { c: Product; model: Model }) {
  const o = c.results[model]!;
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const items = o.claims
    .map((claim, index) => ({ claim, index }))
    .filter(
      ({ claim: x }) =>
        (filter === "all" ||
          (filter === "flag"
            ? x.verdict !== "supported"
            : x.verdict === "supported")) &&
        (x.location + " " + x.claim + " " + x.evidence)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  return (
    <details id={"claims-" + model} className="fullEvidence">
      <summary>
        {modelNames[model]} · {o.claims.length} claims <span>{flag(o)}</span>
      </summary>
      <div className="recordBar">
        <span>
          {value(o.input, 0)} input · {value(o.output, 0)} output tokens
        </span>
        <span>
          {o.seconds == null ? "No usable timing" : time(o.seconds)} ·{" "}
          {model === "qwen" ? "No API fee" : usd(o.fee, 6) + " USD"} ·{" "}
          {o.status}
        </span>
      </div>
      {o.attempts?.map((m) => (
        <div className="trace" key={m.attempt}>
          <strong>
            Attempt {m.attempt} ·{" "}
            {m.round === 4 ? "Timing replacement" : "First pass"}
          </strong>
          <p>
            Recorded {time(m.wall)} ·{" "}
            {m.valid
              ? "Clock valid"
              : "Excluded from timing · " + m.reasons.join(", ")}{" "}
            · {m.status}
          </p>
          <p className="subtle">
            {value(m.rss, 0)} MiB peak runner RSS · {m.sampleCount} GPU samples
            · {value(m.loadMs, 0)} ms load · {value(m.promptMs, 0)} ms prompt ·{" "}
            {value(m.generationMs, 0)} ms generation · {value(m.cached, 0)}{" "}
            cached tokens
          </p>
        </div>
      ))}
      <div className="claimTools">
        <label>
          Verdict
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All claims</option>
            <option value="flag">Flagged only</option>
            <option value="supported">Supported only</option>
          </select>
        </label>
        <label>
          Search claims and evidence
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <span aria-live="polite">
          {items.length} of {o.claims.length}
        </span>
      </div>
      {items.map(({ claim: x, index }) => {
        const human =
          model === "sonnet"
            ? c.workflow?.labels.find((v) => v.n === index + 1)
            : null;
        return (
          <div className="claimItem" key={index}>
            <span className={x.verdict !== "supported" ? "rust" : "good"}>
              {index + 1} · {x.verdict.replaceAll("_", " ")}
            </span>
            <div>
              <b>{x.claim}</b>
              <p>{x.evidence}</p>
              {human && (
                <small>
                  Human ·{" "}
                  {human.first === human.final
                    ? human.final
                    : "first " + human.first + ", revised " + human.final}
                </small>
              )}
            </div>
            <code>{x.location}</code>
          </div>
        );
      })}
      {!items.length && <p className="empty">No matching claims.</p>}
      <button
        className="textBtn"
        onClick={(e) => {
          const parent = e.currentTarget.closest("details")!;
          parent.open = false;
          parent.querySelector("summary")?.focus();
        }}
      >
        Close claims <Icon name="up" />
      </button>
    </details>
  );
}
export function Repeated({ c }: { c: Product }) {
  const repeats = data.repeats[c.id];
  const initial = c.results.qwen;
  if (!repeats || !initial) return null;
  return (
    <div className="repetitions">
      <h3>Repeated checks on my Mac</h3>
      {[initial, ...repeats].map((o, i) => (
        <details key={i}>
          <summary>
            Round {o.attempts?.[0]?.round ?? i + 1} · {flag(o)} ·{" "}
            {o.claims.length} claims · {time(o.seconds)}
          </summary>
          <p>
            {o.claims
              .filter((x) => x.verdict !== "supported")
              .map((x) => x.claim)
              .join(" · ") || "No flagged claims returned."}
          </p>
          {o.attempts?.map((a) => (
            <p className="subtle" key={a.attempt}>
              Attempt {a.attempt} ·{" "}
              {a.valid ? "Clock valid" : "Timing excluded"} · {a.input} input ·{" "}
              {a.output} output tokens
            </p>
          ))}
          <pre>{JSON.stringify(o.claims, null, 2)}</pre>
        </details>
      ))}
    </div>
  );
}
export function Evidence({
  c,
  focus,
  topic,
  onSelect,
}: {
  c: Product;
  focus: string;
  topic: Topic;
  onSelect: (t: Topic) => void;
}) {
  const choices = disputed(c);
  const list = models.filter((m) => c.results[m]);
  const adjacent = models.filter((m) => c.results[m]?.passed === false);
  const t =
    topic === "adapter"
      ? "Who mentioned an adapter?"
      : topic === "dimming"
        ? "Did the listing promise dimming?"
        : topic === "source"
          ? "Where did this claim come from?"
          : topic === "sleeve"
            ? "Is there a laptop sleeve?"
            : topic === "coating"
              ? "What does water resistance prove?"
              : c.fault
                ? "What did each model catch?"
                : "How did the models decide?";
  return (
    <div className="verification">
      <div className="claimHead">
        <h2>{t}</h2>
        {choices.length > 1 && (
          <div className="topics" role="group" aria-label="Select claim">
            {choices.map((k) => (
              <button
                key={k}
                aria-pressed={k === topic}
                onClick={() => onSelect(k)}
              >
                {k === "sleeve" ? "Sleeve" : "Coating"}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="ruleLine">
        {c.rules.length ? (
          <>
            <b>Store rules flagged this listing. </b>
            {c.rules.join(" · ")}
          </>
        ) : (
          <>
            <b>The listing passed the store's rules.</b> Each model checked the
            facts separately.
          </>
        )}
      </p>
      <div className={"verdicts m" + list.length}>
        {list.map((m) => (
          <Verdict c={c} model={m} focus={m === focus} topic={topic} key={m} />
        ))}
      </div>
      {topic === "adapter" ? (
        <Note>
          <b>Wrong source.</b> The supplier includes a USB-C adapter. The title,
          bullets, description and attributes never mention one. Qwen treated a
          source note as a listing claim. Both hosted verifiers passed this
          listing.
        </Note>
      ) : topic === "source" ? (
        <Note>
          <b>Check the source.</b> Qwen flagged a claim and gave its location as
          a supplier field. The verifier’s task was to check what the listing
          said. Read the supplier note and the full listing before deciding
          whether to change it.
        </Note>
      ) : topic === "dimming" ? (
        <Note>
          <b>Read the value.</b> The supplier says “N”. The listing says “Not
          dimmable” and the attribute says “no”. Qwen flagged a positive claim
          the listing never made.
        </Note>
      ) : topic === "sleeve" && c.kind === "draft" ? (
        <Note>
          <b>Two separate promises.</b> Check laptop size and sleeve presence
          separately. Open the Sonnet claims to compare the first human label
          with the revision. The Decision step shows what happened after the
          rewrite.
        </Note>
      ) : topic === "sleeve" ? (
        <Note>
          <b>Why it matters.</b> The supplier says what size laptop fits. The
          listing template adds a claim that the bag has a laptop sleeve. A
          model could reasonably question that claim even though the test treats
          the original as correct.
        </Note>
      ) : topic === "coating" ? (
        <Note>
          <b>Why it matters.</b> A supplier may report no water resistance
          without saying whether the fabric has a coating. The test label is
          open to dispute.
        </Note>
      ) : c.fault ? (
        <Note>
          <b>Planted change.</b> {c.fault.detail.replace(/\.$/, "")}.{" "}
          {c.fault.type === "missing_required"
            ? "The rules check the attributes object. Details in prose cannot fill a missing field."
            : c.fault.type === "banned_claim"
              ? "The rules enforce the wording policy. The verifier was instructed to check factual support."
              : "A flag on a different claim does not identify this edit. The method section explains the matching check."}{" "}
          {["P038", "P048"].includes(c.id) &&
            "Sol flagged the coating instead of the planted change."}
        </Note>
      ) : (
        <Note>
          <b>Listing decision.</b>{" "}
          {adjacent.length
            ? adjacent.map((m) => modelNames[m]).join(" and ") +
              " raised at least one concern."
            : "No verifier returned a flagged claim."}{" "}
          A pass describes what a verifier checked. Read the cited locations for
          omissions.
        </Note>
      )}
      <div className="evidenceGroup">
        {list.map((m) => (
          <FullEvidence key={m} c={c} model={m} />
        ))}
      </div>
      <Repeated c={c} />
    </div>
  );
}
