import { useState } from "react";
import { data, models, modelNames, value, routeCase } from "./data";
import { SectionTitle } from "./ui";

type Subset = keyof typeof data.diagnostics.sensitivity;
export function Sensitivity() {
  const [subset, set] = useState<Subset>("all");
  const s = data.diagnostics.sensitivity[subset];
  const select = (
    <label className="uncertaintyControl">
      Include
      <select value={subset} onChange={(e) => set(e.target.value as Subset)}>
        <option value="all">All 40 pairs</option>
        <option value="unresolved">Set aside 7 disputes</option>
        <option value="other">Exclude all backpacks</option>
      </select>
    </label>
  );
  return (
    <>
      <SectionTitle note={select}>
        How much do disputed labels matter?
      </SectionTitle>
      <p className="methodLine">
        The original scores above stay fixed. Here you can set whole pairs
        aside. The seven disputes were identified from Sol’s own flags. This
        favours Sol. Removing the entire backpack category changes the mix of
        products, too.
      </p>
      <div className="tableScroll stacked">
        <table aria-label="Original label sensitivity">
          <thead>
            <tr>
              <th>Verifier</th>
              <th>Originals passed</th>
              <th>Changed facts named</th>
              <th>Factual pairs correct</th>
            </tr>
          </thead>
          <tbody>
            {models.map((m) => {
              const r = s.scores[m];
              if (!r) return null;
              return (
                <tr key={m}>
                  <th scope="row">{modelNames[m]}</th>
                  <td data-label="Originals passed">
                    {r.accepted} / {s.products}
                  </td>
                  <td data-label="Changed facts named">
                    {r.explicit} / {s.facts}
                  </td>
                  <td data-label="Factual pairs correct">
                    {r.pairs} / {s.facts}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <details className="readout">
        <summary>See the matched pairs and uncertainty</summary>
        {models.map((m) => {
          const r = s.paired[m];
          return (
            r && (
              <p key={m}>
                <strong>Sonnet and {modelNames[m]}.</strong> Both succeeded on{" "}
                {r.both} of {r.total} factual pairs. Sonnet alone succeeded on{" "}
                {r.left}. {modelNames[m]} alone succeeded on {r.right}. Neither
                succeeded on {r.neither}.{" "}
                {r.exact === null ? (
                  "No discordant pairs."
                ) : (
                  <>
                    Two-sided exact McNemar p{" "}
                    {r.exact < 0.001 ? "< 0.001" : "= " + value(r.exact, 3)}.
                  </>
                )}
              </p>
            )
          );
        })}
        <p>
          The calculation conditions on discordant outcomes and treats each
          product as independent. Reused templates, ambiguity and multiple
          exploratory slices limit that assumption. Positive evidence on this
          small set cannot establish equivalence or general superiority.{" "}
          <a href="https://www.statsmodels.org/stable/generated/statsmodels.stats.contingency_tables.mcnemar.html">
            Exact test reference
          </a>
          .
        </p>
      </details>
    </>
  );
}

export function Human() {
  const [pass, set] = useState<"first" | "final">("first");
  const h = data.diagnostics.human[pass];
  return (
    <>
      <SectionTitle
        note={
          <label className="uncertaintyControl">
            Human labels
            <select
              value={pass}
              onChange={(e) => set(e.target.value as "first" | "final")}
            >
              <option value="first">First pass, reconstructed</option>
              <option value="final">After model feedback</option>
            </select>
          </label>
        }
      >
        Where did a person agree?
      </SectionTitle>
      <p className="methodLine">
        A person marked at least one unsupported fact on{" "}
        <strong>
          {h.humanFlag} of {h.n}
        </strong>{" "}
        labelled drafts. We compare that yes or no with each model’s own
        assessment. This subset covers only claims Sonnet chose. A shared
        concern does not imply the models flagged the same fact.
      </p>
      <div className="tableScroll stacked">
        <table aria-label="Human agreement">
          <thead>
            <tr>
              <th>Model</th>
              <th>Same decision</th>
              <th>Model alone flagged</th>
              <th>Person alone flagged</th>
              <th>Failed</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(h.models).map(([k, r]) => (
              <tr key={k}>
                <th scope="row">
                  {k === "sonnet"
                    ? modelNames.sonnet
                    : k === "grader"
                      ? "Opus grader"
                      : modelNames.qwen}
                </th>
                <td data-label="Same decision">
                  {r.agree} / {h.n}
                </td>
                <td data-label="Model alone flagged">{r.extra}</td>
                <td data-label="Person alone flagged">{r.miss}</td>
                <td data-label="Failed">{r.fail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">
        Rule decisions are excluded. The reconstruction uses seven edit notes.
        The revised labels reflect feedback from a model and are unsuitable as
        an independent test.{" "}
        <a href={routeCase("BAG-001", "drafts", "check", "sonnet")}>
          Inspect revised labels
        </a>{" "}
        in Sonnet’s full claim list.
      </p>
    </>
  );
}
