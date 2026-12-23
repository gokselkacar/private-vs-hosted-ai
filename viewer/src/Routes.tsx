import { useState } from "react";
import {
  data,
  routeCase,
  usd,
  modelNames,
  variants,
  type Policy,
} from "./data";
import { Arrow, SectionTitle } from "./ui";

const paths: Record<Policy, string> = {
  hosted: "Sonnet alone",
  local: "Qwen alone",
  escalate: "Qwen, then Sonnet on flags",
};
const steps = {
  rules: "Store rules",
  worker: "Worker stop",
  qwen: modelNames.qwen,
  sonnet: modelNames.sonnet,
};

export function Routes({ arm }: { arm: "planted" | "drafts" }) {
  const [policy, setPolicy] = useState<Policy>("escalate");
  const [selected, setSelected] = useState("");
  const [filter, setFilter] = useState("disagree");
  if (!data.routes) return null;
  const scores = data.routes[arm];
  const planted = arm === "planted";
  const totals = scores[policy];
  const rows = Object.entries(totals.outcomes).filter(([id, r]) => {
    if (filter === "disagree")
      return (
        scores.local.outcomes[id].decision !==
        scores.hosted.outcomes[id].decision
      );
    if (filter === "exit") return r.remote;
    if (filter === "stop") return ["worker", "rules"].includes(r.by);
    if (filter === "miss") {
      const c = data.cases[id];
      return planted
        ? c.results.sonnet?.matches != null && !r.identified
        : r.decision === "pass" && !!c.workflow?.invented;
    }
    return true;
  });
  const id = rows.find(([k]) => selected === k)?.[0] ?? rows[0]?.[0];
  const c = id ? data.cases[id] : null;
  const decision = id ? totals.outcomes[id] : null;
  return (
    <section className="routeTest">
      <SectionTitle note="Offline simulation · saved responses only">
        Would escalation help?
      </SectionTitle>
      <p className="methodLine">
        {planted
          ? "Run store rules first and hold the 20 policy changes."
          : "Respect the original worker’s missing or conflicting field stops, then run store rules."}{" "}
        For the rest, choose a verifier. In the escalation scenario Qwen checks
        first. Only flags and failures go to Sonnet, whose saved decision is
        final. We simulated no new rewrite or live API request.
      </p>
      <div className="tableScroll stacked">
        <table aria-label="Simulated routing">
          <thead>
            <tr>
              {[
                "After store rules",
                "Local calls",
                "Sent to API",
                "API fees",
                "Passed",
                "Held",
                ...(planted ? ["Factual pairs"] : ["Passed with concerns"]),
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(paths) as Policy[]).map((key) => {
              const r = scores[key];
              return (
                <tr key={key} className={key === policy ? "localRow" : ""}>
                  <th scope="row">
                    {paths[key]}
                    <span className="rowDetail">
                      {r.failed} failures · {r.stopped} early holds
                    </span>
                  </th>
                  <td data-label="Local calls">{r.local}</td>
                  <td data-label="Sent to API">
                    {r.remote} / {r.n}
                  </td>
                  <td data-label="API fees">{usd(r.api, 4)}</td>
                  <td data-label="Passed">
                    {r.pass} / {r.n}
                  </td>
                  <td data-label="Held">
                    {r.held} / {r.n}
                  </td>
                  <td
                    data-label={
                      planted ? "Factual pairs" : "Passed with concerns"
                    }
                  >
                    {planted
                      ? r.pair + " / 20"
                      : r.passedConcerns?.length + " / " + r.pass}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">
        Amounts use the saved verifier fees alone.{" "}
        {planted
          ? "The pair score requires a passed original and the intended finding on its twin."
          : "Concerns come from the separate Opus grade. The original hosted worker already saw these sheets. Only additional verifier disclosures are counted."}{" "}
        A bad local pass never escalates. A hosted override can dismiss a good
        local warning.
      </p>
      <details className="readout routeRead">
        <summary>Trace a simulated decision</summary>
        <div className="routeSelect">
          <label>
            Verifier plan
            <select
              value={policy}
              onChange={(e) => setPolicy(e.target.value as Policy)}
            >
              {Object.entries(paths).map(([key, name]) => (
                <option value={key} key={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Show
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="disagree">Different decisions</option>
              <option value="exit">Sent to API</option>
              <option value="stop">Early holds</option>
              <option value="miss">
                {planted ? "Unmatched facts" : "Grader concerns passed"}
              </option>
              <option value="all">All cases</option>
            </select>
          </label>
          <label>
            Listing · {rows.length} matches
            <select
              value={id ?? ""}
              onChange={(e) => setSelected(e.target.value)}
              disabled={!id}
            >
              {!id && <option value="">No matching case</option>}
              {rows.map(([k]) => (
                <option key={k} value={k}>
                  {k} · {data.sheets[data.cases[k].sheet].product_name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {decision && c ? (
          <div className="simResult">
            <div>
              <b>
                {id} · {variants[c.kind]}
              </b>
              <p>
                {decision.local ? "Qwen checked first. " : ""}
                {decision.remote
                  ? "A hosted check would receive the supplier sheet and finished listing."
                  : "No external verifier request in this scenario."}
              </p>
            </div>
            <div>
              <b>
                {steps[decision.by]} · {decision.decision}
              </b>
              <p>{usd(decision.api, 5)} USD verifier fees</p>
            </div>
            <a
              href={routeCase(
                id,
                "all",
                "check",
                decision.by === "qwen" ? "qwen" : "sonnet",
              )}
            >
              Inspect evidence <Arrow />
            </a>
          </div>
        ) : (
          <p>
            No cases fit these filters. Choose another view to inspect a
            decision.
          </p>
        )}
        <p>
          Each escalation would send identifiers, supplier fields, notes, title,
          bullets, description and attributes. Policy and reference answers stay
          local. <a href="#flow?route=escalate">See what travels</a>.
        </p>
      </details>
    </section>
  );
}
