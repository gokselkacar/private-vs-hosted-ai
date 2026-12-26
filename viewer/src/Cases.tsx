import { useState, useRef, useEffect, useLayoutEffect } from "react";
import {
  data,
  products,
  models,
  modelNames,
  originals,
  drafts,
  historicalFlags,
  sourceExamples,
  sourceDrafts,
  sourceAlerts,
  altered,
  variants,
  typeLabels,
  otherVersion,
  routeCase,
  flag,
  go,
  usd,
  type Product,
  type Category,
} from "./data";
import { Arrow, Icon, Note } from "./ui";
import { disputed, topicText, Evidence, type Topic } from "./ClaimEvidence";
import "./cases.css";

const groups: Record<string, { label: string; rows: Product[] }> = {
  flags: { label: "Hosted models disagreed", rows: historicalFlags },
  originals: { label: "All originals", rows: originals },
  altered: { label: "Changed listings", rows: altered },
  passedPlain: {
    label: "Mac AI accepted a changed listing",
    rows: altered.filter((c) => c.results.qwen?.passed === true),
  },
  passedCombined: {
    label: "Mac AI and store rules let a changed listing through",
    rows: altered.filter(
      (c) => c.results.qwen?.passed === true && !c.rules.length,
    ),
  },
  misses: {
    label: "Changed facts the local model didn't name",
    rows: altered.filter((c) => c.results.qwen?.matches?.length === 0),
  },
  compare: {
    label: "Models disagreed",
    rows: products.filter(
      (c) => new Set(Object.values(c.results).map((o) => o?.passed)).size > 1,
    ),
  },
  rejected: {
    label: "Originals flagged locally",
    rows: originals.filter((c) => c.results.qwen?.passed === false),
  },
  sources: { label: "Supplier alerts in pairs", rows: sourceExamples },
  sourceDrafts: { label: "Supplier alerts in drafts", rows: sourceDrafts },
  drafts: { label: "First drafts", rows: drafts },
  held: {
    label: "Held for review",
    rows: drafts.filter((c) => c.workflow?.route === "human_review"),
  },
  rewrites: {
    label: "Rewrites",
    rows: products.filter((c) => c.kind === "retry"),
  },
  missing: {
    label: "No local attribute citation",
    rows: products.filter(
      (c) =>
        c.results.qwen?.status === "ok" && !c.results.qwen.regions.attributes,
    ),
  },
  repeats: {
    label: "Repeated checks",
    rows: products.filter((c) => data.repeats[c.id]),
  },
  failed: {
    label: "Request failures",
    rows: products.filter((c) => c.results.qwen?.passed === null),
  },
  excluded: {
    label: "Invalid first timings",
    rows: products.filter(
      (c) => c.results.qwen?.attempts?.[0]?.valid === false,
    ),
  },
  all: { label: "All saved listings", rows: products },
};
const stages = [
  ["sheet", "Supplier"],
  ["listing", "Listing"],
  ["check", "Answers"],
  ["result", "Decision"],
];
const kinds: Category[] = ["original", "altered", "draft", "retry"];
function fieldValue(x: unknown) {
  return typeof x === "object" ? JSON.stringify(x) : String(x);
}
function Fields({
  items,
  target,
}: {
  items: [string, string][];
  target?: string;
}) {
  return (
    <dl className="fields">
      {items.map(([name, v]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>
            {name === target ? <mark>{fieldValue(v)}</mark> : fieldValue(v)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
function Supplier({
  c,
  topic,
  full = false,
  list = "all",
  focus = "",
}: {
  c: Product;
  topic: Topic;
  full?: boolean;
  list?: string;
  focus?: string;
}) {
  const sheet = data.sheets[c.sheet];
  const entries = Object.entries(sheet.fields);
  const signal =
    topic === "dimming"
      ? /dimming/i
      : topic === "sleeve"
        ? /laptop/i
        : topic === "coating"
          ? /weather|water/i
          : c.fault?.type === "invented_material"
            ? /mat|body|finish/i
            : c.fault?.type === "wrong_size"
              ? /vol|cap|bright|lumen|light output|size/i
              : null;
  const target = signal
    ? entries.find(([k]) => signal.test(k))?.[0]
    : undefined;
  const subset = entries.slice(0, 4);
  if (target && !subset.some(([n]) => target === n))
    subset[3] = entries.find(([k]) => k === target)!;
  return (
    <div className="sourcePaper">
      <div className="miniHeading">
        <b>Supplier sheet</b>
      </div>
      <Fields items={full ? entries : subset} target={target} />
      {(topic === "adapter" || sourceAlerts.includes(c)) && !full && (
        <p className="quoted">
          <b>Supplier note</b> <mark>{sheet.supplier_notes}</mark>
        </p>
      )}
      {full ? (
        <div className="supplierNotes">
          <h3>Supplier notes</h3>
          <p>{sheet.supplier_notes}</p>
          <p className="subtle">
            {sheet.supplier} · {sheet.category.replaceAll("_", " ")}
          </p>
        </div>
      ) : (
        <a className="textBtn" href={routeCase(c.id, list, "sheet", focus)}>
          View all {entries.length} fields and notes
        </a>
      )}
    </div>
  );
}
function Annotate({
  text,
  c,
  topic,
}: {
  text: string;
  c: Product;
  topic: Topic;
}) {
  const token = topicText(c, topic);
  const at = token ? text.toLowerCase().indexOf(token.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + token.length)}</mark>
      {text.slice(at + token.length)}
    </>
  );
}
function ProductText({
  c,
  topic,
  full = false,
  list = "all",
  focus = "",
}: {
  c: Product;
  topic: Topic;
  full?: boolean;
  list?: string;
  focus?: string;
}) {
  const item = c.listing;
  const change =
    c.fault?.type === "invented_material"
      ? item.bullets.find((b) =>
          b.toLowerCase().includes(c.fault!.detail.toLowerCase()),
        )
      : null;
  return (
    <div className="listingPaper">
      <div className="miniHeading">
        <b>{full ? "Listing" : "Listing description"}</b>
        {full && <span className="eyeline">{variants[c.kind]}</span>}
      </div>
      {full && <h3>{item.title}</h3>}
      {full && (
        <ul>
          {item.bullets.map((b, i) => (
            <li key={i}>
              <Annotate text={b} c={c} topic={topic} />
            </li>
          ))}
        </ul>
      )}
      <p className="listingText">
        <Annotate text={item.description} c={c} topic={topic} />
      </p>
      {topic === "dimming" && !full && (
        <p className="quoted">
          <b>Listing attribute</b>　dimmable　
          <mark>{item.attributes.dimmable}</mark>
        </p>
      )}
      {topic === "adapter" && !full && (
        <p className="quoted">
          The listing never mentions an adapter. Open the full text to check all
          four sections.
        </p>
      )}
      {!full && change && (
        <p className="quoted">
          <b>Changed bullet</b> <Annotate text={change} c={c} topic={topic} />
        </p>
      )}
      {full ? (
        <>
          <h3>Attributes</h3>
          <Fields
            items={Object.entries(item.attributes)}
            target={topic === "dimming" ? "dimmable" : undefined}
          />
        </>
      ) : (
        <a className="textBtn" href={routeCase(c.id, list, "listing", focus)}>
          Read the full listing
        </a>
      )}
      {c.fault?.type === "missing_required" && (
        <p className="quoted">
          <b>Missing attribute</b> <mark>{c.fault.detail.split(" ")[1]}</mark>
        </p>
      )}
    </div>
  );
}
function Decision({ c }: { c: Product }) {
  const w = c.workflow;
  if (!w)
    return (
      <>
        <h2>Would the checks block it?</h2>
        <p className="lede">
          This {c.kind === "original" ? "original" : "altered copy"} came from a
          template. There was no live publishing decision, worker rewrite or
          human judgement.
        </p>
        {c.fault && (
          <p>
            <b>{typeLabels[c.fault.type]}</b> · {c.fault.detail}
          </p>
        )}
        <p className="ruleLine">
          Rules · {c.rules.length ? c.rules.join(", ") : "Passed"}
        </p>
        {models.map((m) => {
          const o = c.results[m];
          return (
            <div className="routeLine" key={m}>
              <b>{modelNames[m]}</b>
              <span>Verifier · {flag(o)}</span>
              <strong>
                {!o
                  ? "No result"
                  : o.passed === null
                    ? "Failed check"
                    : o.passed && !c.rules.length
                      ? "Pass with rules"
                      : "Block with rules"}
              </strong>
            </div>
          );
        })}
        <Note>
          This is the planted-case test. See the{" "}
          <a href={routeCase(c.sheet, "drafts", "result")}>
            generated listing for this product
          </a>{" "}
          to follow the historical workflow.
        </Note>
      </>
    );
  const first = data.cases[c.sheet],
    retry = data.cases[c.sheet + "-R"];
  return (
    <>
      <h2>
        {w.route === "human_review"
          ? "Held for a person"
          : "Passed automatically"}
      </h2>
      <p className="lede">
        Saved Haiku worker and Sonnet verifier workflow · {w.reason}. No listing
        was published.
      </p>
      {[first, retry].filter(Boolean).map((v) => (
        <section className="workflowRow" key={v.id}>
          <h3>
            {variants[v.kind]}{" "}
            <a href={routeCase(v.id, "all", "check")}>Inspect</a>
          </h3>
          <p>
            Rules · {v.rules.length ? "Flagged" : "Passed"}　 Verifier ·{" "}
            {flag(v.results.sonnet)}　 Worker fee ·{" "}
            {usd(v.workflow?.workerPrice, 5)}
          </p>
          {v.workflow!.problems.map((x, n) => (
            <p key={n}>
              <b>{x.field}</b> · {x.note}
            </p>
          ))}
          <ul>
            {v.workflow!.findings.map((f, n) => (
              <li key={n}>{f}</li>
            ))}
          </ul>
          <p>
            <b>Separate Opus grade</b> · {v.workflow!.invented} unsupported or
            contradicted claim occurrences
          </p>
          {v.workflow!.graderFlags.map((x, n) => (
            <p key={n}>
              {x.claim} · {x.evidence}
            </p>
          ))}
          <p className="subtle">
            {v.workflow!.labels.length
              ? v.workflow!.labels.length +
                " claims have a human label. See the Sonnet claim list."
              : "No human claim labels for this attempt."}
          </p>
        </section>
      ))}
      <Note>
        The grader had the answer key. Its verdict did not change routing. Qwen
        checked only the frozen first draft and had no role in this historical
        decision.
      </Note>
    </>
  );
}
function Detail({
  c,
  stage,
  focus,
  list,
}: {
  c: Product;
  stage: string;
  focus: string;
  list: string;
}) {
  const [topic, setTopic] = useState<Topic>(
    disputed(c)[0] ?? (c.fault ? "edit" : "other"),
  );
  if (stage === "sheet")
    return (
      <div className="paper full">
        <Supplier c={c} topic={topic} full />
      </div>
    );
  if (stage === "listing")
    return (
      <div className="paper full">
        <ProductText c={c} topic={topic} full />
      </div>
    );
  if (stage === "result")
    return (
      <div className="routePaper">
        <Decision c={c} />
      </div>
    );
  return (
    <>
      <div className="paper">
        <Supplier c={c} topic={topic} list={list} focus={focus} />
        <ProductText c={c} topic={topic} list={list} focus={focus} />
      </div>
      <Evidence c={c} focus={focus} topic={topic} onSelect={setTopic} />
    </>
  );
}
function Rail({
  c,
  stage,
  list,
  items,
  onPick,
}: {
  c: Product;
  stage: string;
  list: string;
  items: Product[];
  onPick: (v: string) => void;
}) {
  const parent = useRef<HTMLDivElement>(null);
  const [term, setTerm] = useState("");
  const filtered = items.filter((o) =>
    [
      o.id,
      o.sheet,
      data.sheets[o.sheet].brand,
      data.sheets[o.sheet].product_name,
      o.fault?.detail,
    ]
      .join(" ")
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  useEffect(() => {
    const box = parent.current;
    const child = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && child) box.scrollTop = child.offsetTop - box.offsetTop - 12;
  }, [c.id, list]);
  return (
    <div className="rail">
      <h2>Every saved listing</h2>
      <div className="selectors">
        <select
          aria-label="Case group"
          value={list}
          onChange={(e) => {
            setTerm("");
            onPick(e.target.value);
          }}
        >
          {Object.entries(groups).map(([name, g]) => (
            <option key={name} value={name} disabled={!g.rows.length}>
              {g.label} ({g.rows.length})
            </option>
          ))}
        </select>
        <select
          aria-label="Selected listing"
          className="smallSelect"
          value={c.id}
          onChange={(e) => go(routeCase(e.target.value, list, stage))}
        >
          {items.map((v) => (
            <option key={v.id} value={v.id}>
              {data.sheets[v.sheet].product_name} ({v.id})
            </option>
          ))}
        </select>
      </div>
      <input
        aria-label="Search this group"
        type="search"
        value={term}
        placeholder="Name or number"
        onChange={(e) => setTerm(e.target.value)}
      />
      <button
        className="skip"
        onClick={() => document.getElementById("chosenListing")?.focus()}
      >
        Skip to selected listing
      </button>
      <div className="railList" ref={parent}>
        {filtered.map((v) => (
          <a
            key={v.id}
            href={routeCase(v.id, list, stage)}
            aria-current={c.id === v.id ? "page" : undefined}
          >
            <strong>{data.sheets[v.sheet].product_name}</strong>
            <span className="eyeline">
              {v.id}
              {v.id !== v.sheet && " · " + v.sheet}
            </span>
            {c.id === v.id && (
              <span aria-hidden="true" className="pointer">
                <Icon name="chevron" />
              </span>
            )}
          </a>
        ))}
        {!filtered.length && (
          <div className="empty">
            <p>No matches in this group.</p>
            <button className="textBtn" onClick={() => setTerm("")}>
              Clear search
            </button>
          </div>
        )}
      </div>
      <div className="railEnd">
        {list === "flags" ? (
          <>
            <b>7 of 40 originals</b>
            <p>
              The two models on company servers disagreed about seven original
              listings that the test treated as correct.
            </p>
          </>
        ) : (
          <b>
            {filtered.length} of {items.length} in this group
          </b>
        )}
      </div>
    </div>
  );
}

export function Cases({ query }: { query: URLSearchParams }) {
  const id = query.get("id") || "P027";
  const c = Object.hasOwn(data.cases, id) ? data.cases[id] : data.cases.P027;
  const requested = query.get("list") || "flags";
  const list =
    Object.hasOwn(groups, requested) && groups[requested].rows.includes(c)
      ? requested
      : "all";
  const items = groups[list].rows,
    index = items.indexOf(c);
  const stage = stages.find(([k]) => k === query.get("stage"))?.[0] ?? "check";
  const focus = query.get("focus") || "";
  const sheet = data.sheets[c.sheet];
  const ix = stages.findIndex(([k]) => k === stage);
  const step = (n: number) =>
    routeCase(
      items[(items.length + index + n) % items.length].id,
      list,
      stage,
      focus,
    );
  const next = (n: number) => routeCase(c.id, list, stages[n][0], focus);
  const heading = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const top = heading.current?.getBoundingClientRect().top;
    if (top != null && top < 0)
      heading.current?.scrollIntoView({ block: "start" });
  }, [c.id, stage]);
  const available = kinds
    .map((k) => otherVersion(c, k))
    .filter((r): r is Product => !!r);
  return (
    <div className="caseFrame">
      <Rail
        c={c}
        stage={stage}
        list={list}
        items={items}
        onPick={(name) => go(routeCase(groups[name].rows[0].id, name, stage))}
      />
      <div className="caseBody">
        <div className="caseHead" ref={heading}>
          <span className="eyeline">
            Compare the supplier's facts with the listing, then read what each
            model said.
          </span>
          <div className="arrows">
            {index + 1} of {items.length}
            {items.length > 1 && (
              <>
                <a aria-label="Previous listing" href={step(-1)}>
                  <Arrow back />
                </a>
                <a aria-label="Next listing" href={step(1)}>
                  <Arrow />
                </a>
              </>
            )}
          </div>
        </div>
        {id !== c.id && (
          <p className="rust">That listing does not exist. Showing P027.</p>
        )}
        <div className="caseName" aria-live="polite">
          <div>
            <h1 id="chosenListing" tabIndex={-1}>
              {sheet.product_name}
            </h1>
            <p>
              {sheet.brand} · {c.sheet} ·{" "}
              {c.id === c.sheet ? variants[c.kind] : c.id}
            </p>
          </div>
          <div className="switcher" aria-label="Listing versions">
            {available.map((p) => (
              <a
                key={p.id}
                aria-current={c.id === p.id ? "page" : undefined}
                href={routeCase(
                  p.id,
                  groups[list].rows.includes(p)
                    ? list
                    : p.kind === "altered"
                      ? "altered"
                      : p.kind === "original"
                        ? "originals"
                        : p.kind === "retry"
                          ? "rewrites"
                          : "drafts",
                  stage,
                  focus,
                )}
              >
                {variants[p.kind]}{" "}
                {p.kind === "original" || p.kind === "altered" ? p.id : ""}
              </a>
            ))}
          </div>
        </div>
        <nav aria-label="Replay stage" className="steps">
          {stages.map(([key, title], i) => (
            <a
              href={next(i)}
              key={key}
              aria-current={key === stage ? "step" : undefined}
            >
              <span>{i + 1}</span>
              {title}
            </a>
          ))}
        </nav>
        <div className="stage" key={c.id + "/" + stage}>
          <Detail c={c} stage={stage} focus={focus} list={list} />
        </div>
        <p className="subtle savedOn">
          {c.results.qwen
            ? "Saved answers. Hosted models ran on 23 Nov 2026, the Mac on 23 Dec 2026."
            : "Saved hosted answers from 23 Nov 2026."}
        </p>
        <div className="stepFoot">
          {ix > 0 ? (
            <a href={next(ix - 1)}>
              <Arrow back /> {stages[ix - 1][1]}
            </a>
          ) : (
            <span />
          )}
          {ix < 3 ? (
            <a className="cta" href={next(ix + 1)}>
              {stages[ix + 1][1]} <Arrow />
            </a>
          ) : (
            <a className="cta" href={next(0)}>
              Replay from supplier <Arrow />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
