import { useState } from "react";
import { models, data, modelNames, usd, ready, value, routeCase } from "./data";
import { SectionTitle } from "./ui";
import "./tradeoff.css";

export function Tradeoff({ mode }: { mode: "plain" | "combined" }) {
  const [seconds, update] = useState(120);
  const [measure, setMeasure] = useState("review");
  const review = measure === "review";
  const labour = (30 * seconds) / 3600;
  const results = models
    .filter((m) => m !== "qwen" || ready)
    .map((m) => {
      const score = data.scores[m][mode];
      const api = data.scores[m].planted.fees!;
      const extra =
        score.originalFlag.count +
        data.scores[m].planted.failed +
        score.alteredFlag.count;
      return {
        m,
        api,
        extra,
        dollars: api + (review ? extra * labour : 0),
        points: score.factPair.count,
      };
    });
  const max = Math.max(...results.map((p) => p.dollars)) * 1.08;
  const [sonnet, sol] = results;
  const diff = sonnet.api - sol.api;
  const delta = sol.extra - sonnet.extra;
  return (
    <section className="tradeoff">
      <SectionTitle note="80 paired-set checks · USD · no hardware allocation">
        What does a stronger result cost?
      </SectionTitle>
      <div className="tradeControls">
        <label>
          Count towards cost
          <select value={measure} onChange={(e) => setMeasure(e.target.value)}>
            <option value="review">API fees + review estimate</option>
            <option value="fees">API fees only</option>
          </select>
        </label>
        {review && (
          <label htmlFor="seconds">
            Seconds per flag at $30/h <strong>{seconds} s</strong>
            <input
              type="range"
              id="seconds"
              value={seconds}
              min="0"
              max="300"
              step="1"
              onChange={(e) => update(+e.target.value)}
            />
          </label>
        )}
      </div>
      <div className="tradeGrid">
        <figure className="qualityPlot">
          <figcaption>
            Factual pairs correct, out of 20 (higher is better)
          </figcaption>
          <div className="scatter">
            {[0, 5, 10, 15, 20].map((n) => (
              <span className="guide" key={n} style={{ bottom: n * 5 + "%" }}>
                <span>{n}</span>
              </span>
            ))}
            {results.map(({ m, dollars, points }) => (
              <div
                className={"plotDot " + m}
                aria-hidden="true"
                key={m}
                style={{
                  bottom: points * 5 + "%",
                  left: (dollars / max) * 100 + "%",
                }}
              />
            ))}
            <div className="tickLabels">
              {[0, 0.5, 1].map((n) => (
                <span key={n}>{usd(n * max)}</span>
              ))}
            </div>
          </div>
          <figcaption>
            {review ? "API and review estimate" : "Recorded API fee estimate"}{" "}
            in USD
          </figcaption>
        </figure>
        <div className="costRank">
          {results.map(({ m, dollars, points, extra, api }) => (
            <div key={m}>
              <span className={"plotDot " + m} aria-hidden="true" />
              <strong>{modelNames[m]}</strong>
              <b>{points} / 20</b>
              <b>{usd(dollars)}</b>
              <span className="subtle">
                {usd(api, 4)} in API fees
                {review &&
                  " + " + extra + " flags or failures × " + usd(labour)}
              </span>
            </div>
          ))}
        </div>
      </div>
      <p className="note">
        <strong>Only this test mix.</strong> A factual pair needs a clean
        original and the right finding. The horizontal axis counts all 80 calls.{" "}
        {review
          ? "Each flag or failed request gets one review. Time and wages are assumptions."
          : "No review time is included."}{" "}
        The Mac incurs real operating costs outside this chart.{" "}
        <a href="#costs">Explore ownership costs</a>.
      </p>
      {delta > 0 && (
        <p className="note">
          The hosted API fee difference is {usd(diff, 5)}. At $30 an hour, about{" "}
          <strong>{value((diff * 3600) / (30 * delta))} seconds</strong> on each
          of {delta} extra checks would offset Sol’s fee advantage.{" "}
          {mode === "combined" && (
            <>
              All seven are{" "}
              <a href={routeCase("P027", "flags")}>disputed originals</a>.
            </>
          )}{" "}
          A useful correction could be worth more than its review cost.
        </p>
      )}
    </section>
  );
}
