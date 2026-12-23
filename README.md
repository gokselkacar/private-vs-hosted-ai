# Private vs. Hosted AI

A lamp listing never mentioned an adapter. A model flagged one anyway. It had picked up a detail from the supplier notes. I wanted to know how much extra work those flags would create for a reviewer.

**[Inspect the listings](https://gokselkacar.github.io/how-i-work/private-vs-hosted/)** · [Try the cost calculator](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#costs) · [Watch the walkthrough](walkthrough.mp4)

![The results chart and the lamp listing that a verifier challenged](reading/findings.webp)

## Three ways to read the results

| Study | What stayed fixed | What to look for |
| --- | --- | --- |
| [Original study](reading/case-study.md) | 80 synthetic listings. Hosted runs on 23 November 2026 and a local pilot on 23 December. | Qwen3.5 4B named 20 of 20 altered facts and flagged six original listings. |
| [Local comparison](https://gokselkacar.github.io/how-i-work/local-models/) | 20 matched listing pairs and three other projects. | What changes when the model changes? Inspect the cases, including unfinished responses. |
| [Local and hosted models](https://gokselkacar.github.io/how-i-work/comparison/) | The same four projects. Local Qwen4, hosted DeepSeek and GLM. | All three passed the same 16 undisputed pairs. The other four originals had disputed labels. |

The follow-ups use 40 of the original 80 listings. The same input can lead to different decisions because the model, reasoning settings, serving software and limits also differ. I report scores by task.

[Local data and checker](local-models/) · [Hosted data, request costs and checker](comparison/)

## Inspect the original study

The viewer runs offline with JavaScript enabled. Its findings are saved. Changing a filter, downloading a table or watching the walkthrough runs no model. External policy sources open only if you choose to visit them.

**The finding.** Qwen3.5 4B named all 20 planted material and measurement changes. It challenged six originals. In four of those six cases, Qwen challenged details that appeared only in the supplier notes. In the [lamp case](index.html#cases?id=P073&list=rejected&stage=check&focus=qwen), try switching from the original to the altered copy.

[Executive summary](reading/executive-summary.md) · [Technical case study](reading/case-study.md) · [Methods and limits](reading/methodology.md) · [Historical audit](reading/historical-audit.md)

[Business costs](reading/economics.md) · [Data handling](reading/privacy.md) · [Data paths](reading/data-paths.svg) · [Architecture](reading/architecture.svg) · [Review protocol](reading/review-protocol.md)

The human review covered only part of the writer study. I kept the original and revised judgments in the [historical audit](reading/historical-audit.md).

## Watch the walkthrough

[Briefing with speaker notes](briefing.pptx) · [Captioned video](walkthrough.mp4) · [Transcript](transcript.md)

- 0:00 · Findings
- 0:10 · The lamp
- 0:35 · Model checks
- 0:47 · Review cost
- 1:00 · Data flow
- 1:13 · Evidence

## Build the viewer

The React source is in [viewer](viewer/). With Node 22 and pnpm 10.20.0, run the following in the repository root. The tests need a matching Chromium build and a Python 3.12 interpreter. Set `PYTHON` to its path if needed.

```sh
cd viewer
pnpm install --frozen-lockfile
pnpm run build
pnpm exec playwright install chromium
pnpm test
```

The build reads the synthetic evidence and writes `index.html` in the repository root. The test server listens on the loopback interface. The recorded study, local model comparison and hosted follow-up can all be inspected without an API key. The model runner, private accounts and raw service logs are outside this release.

## Check the evidence

The November 2026 hosted checks came from a saved experiment. The December run tested one verifier on a Mac. The private GPU plan is a cost estimate. No customer data or credentials are included.

The Python checker needs Python 3.12 and its standard library. From this folder run the command below.

```sh
python3 -IB evidence/verify_pilot.py --export evidence/synthetic-study-v1.json
python3 -IB evidence/latency.py evidence/synthetic-study-v1.json
```

The first command recalculates scores from the exported records. The second shows how the timings change when replacement measurements are excluded. The full project retains the original source snapshots and local logs for a separate audit. The file hashes detect changes since this copy was assembled. They do not authenticate its author.

| Evidence | What to check |
|---|---|
| [Decisions](evidence/checks.csv) | One row per model and case, with the role and the store rules distinguished |
| [Local attempts](evidence/attempts.csv) | Smoke tests, first checks, repeated checks and invalid timing records |
| [Hosted pairs](evidence/hosted-pairs.csv) | Compare the original and altered listing in the November archives |
| [Changed facts](evidence/target-matches.csv) | Which model named the changed number or material |
| [Attribute and source flags](evidence/attribute-and-source-alerts.csv) | What the model thought the listing claimed |
| [Repeat trials](evidence/repeats.csv) | Variability on preselected examples |
| [Routing exercise](evidence/simulated-routes.csv) | How alternative checks would have routed these saved inputs |
| [Synthetic records](evidence/synthetic-study-v1.json) | Complete data used by the viewer |
| [Integrity list](SHA256SUMS) | SHA-256 file digests |

To check file digests on macOS, run the command below from this folder.

```sh
shasum -a 256 -c SHA256SUMS
```
