# Private vs. Hosted AI

Can an AI spot one wrong fact in a product listing? And does it have to run on a company's servers, or can it run on my own Mac?

I asked seven AI models to check 20 pairs of invented product listings against the supplier's facts. Each pair has an original and a copy with one fact changed. To pass, a model must accept the original and spot the change. A wrong fact misleads buyers. A false alarm wastes someone's time.

**[Open the listings](https://gokselkacar.github.io/how-i-work/private-vs-hosted/)** · [Five tasks](https://gokselkacar.github.io/how-i-work/comparison/) · [On my own Mac](https://gokselkacar.github.io/how-i-work/local-models/) · [Monthly costs](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#costs)

All products, messages and notes are invented. The pages show saved answers and run no models.

**My part.** I wanted to compare AI on my own Mac with models that run on company servers. I chose Qwen4 for the Mac, and DeepSeek and GLM for the servers. For the original study, I labelled the claims in 13 draft listings by hand. I chose the design and approved the test runs. I direct the AI agents that built the pages, ran the tests and counted the results.

## What I found

Sol, DeepSeek and Qwen4 passed all 16 clear pairs. The other four originals are disputed, because the supplier's wording leaves room for doubt. The page shows these three models first. **Show all 7** adds the others.

| Model shown first | Ran on | Clear pairs passed | Four disputed originals |
| --- | --- | ---: | --- |
| GPT-6.2 Sol | Company servers | 16 of 16 | Flagged all four |
| DeepSeek V4.1 Flash | Company servers | 16 of 16 | Flagged two, did not finish two |
| Qwen4 35B | My Mac | 16 of 16 | Accepted all four |

I would let an AI do the first check and ask a person to settle cases like those four.

## What this does not prove

- 20 pairs of invented listings cannot say which AI is best, or how much time a shop would save.
- I used different models on my Mac and on company servers. The scores can't tell us how much difference the choice of computer made.
- The four pairs count as disputed because Sol questioned them. The score on the clear pairs therefore favours Sol.

## Four pages, in reading order

| Page | What was tested | What to look for |
| --- | --- | --- |
| [The listings](https://gokselkacar.github.io/how-i-work/listings/) | Seven models on 20 pairs from the original study. | The three models shown first passed all 16 clear pairs. Four originals are disputed. |
| [Five tasks](https://gokselkacar.github.io/how-i-work/comparison/) | Qwen4 on my Mac and DeepSeek and GLM on company servers did the same five tasks. | Qwen4 tied for best on four jobs. It fell behind on finding the right rule for a date. |
| [On my own Mac](https://gokselkacar.github.io/how-i-work/local-models/) | Local models on the listings and three other projects. | On its first run, Gemma didn't finish reviewing any drafts. The software automatically held those drafts for review. |
| [The original study](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#findings) | 80 listings. Hosted runs on 23 November 2026, a local run on 23 December. | Qwen3.5 4B named 20 of 20 changed facts and flagged six of 40 originals. |

The follow-ups use 40 of the original study's 80 listings. The models, settings, software and limits changed between runs, so I report scores separately for each task.

[Local data and checker](local-models/) · [Hosted data, request costs and checker](comparison/)

## The original study

![The original study. A grid shows which of the 40 original listings each AI passed. Claude Sonnet 5.5 passed 40, GPT-6.2 Sol 33 and Qwen3.5 4B on my Mac 34.](reading/findings.webp)

[Open the study](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#findings), or open `index.html` from this folder in a browser. It works offline and needs JavaScript.

**The finding.** Qwen3.5 4B named all 20 planted material and measurement changes. It challenged six originals. In four of those six cases, the detail appeared only in the supplier notes. In the [lamp case](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#cases?id=P073&list=rejected&stage=check&focus=qwen), Qwen flagged a power adapter that the listing never mentioned. Select **Altered P074** to compare the changed copy.

**What the store rules caught.** Of the 40 changed listings, Sonnet flagged 30, Sol 31 and Qwen3.5 4B 26. The store rules caught another 10 for Sonnet, 9 for Sol and 14 for Qwen3.5 4B. With the rules, each model's checks flagged all 40 listings. This count includes flags for the wrong reason. For example, Sol flagged P038 and P048 over a different claim.

[Executive summary](reading/executive-summary.md) · [Technical case study](reading/case-study.md) · [Methods and limits](reading/methodology.md) · [Historical audit](reading/historical-audit.md)

[Business costs](reading/economics.md) · [Data handling](reading/privacy.md) · [Data paths](reading/data-paths.svg) · [Architecture](reading/architecture.svg) · [Review protocol](reading/review-protocol.md)

One person reviewed 368 of 849 claim rows across 13 of 60 first drafts. I kept the original and revised judgments in the [historical audit](reading/historical-audit.md).

## Video and slides

- [Watch the video](https://gokselkacar.github.io/how-i-work/private-vs-hosted/walkthrough.mp4) or [read the transcript](transcript.md). The video shows the current page and the test with 20 pairs of listings. I recorded it on 26 December 2026. It runs for 67 seconds and has captions and no sound.
- [Read the slides and speaker notes](briefing.pptx) from the original study of 40 listings and 40 changed copies. I made the slides on 23 December 2026 with an earlier design. The results of that study are unchanged. The speaker notes name some files from the original project that aren't here. You can find the matching data in [evidence](evidence/).

## Build the viewer

The React source is in [viewer](viewer/). With Node 22 and pnpm 10.20.0, run the following in the repository root. The tests need a matching Chromium build and a Python 3.12 interpreter. Set `PYTHON` to its path if needed.

```sh
cd viewer
pnpm install --frozen-lockfile
pnpm run build
pnpm exec playwright install chromium
pnpm test
```

The build reads the saved study records and creates `index.html` in the project's top folder. The test server accepts connections only from your computer. You can read all the results without an API key. This repository does not include the program that ran the models or the raw service logs.

## Check the evidence

I used saved results from the November 2026 checks on company servers. I ran one model on a Mac in the original study. In December, I ran follow-up tests with three local models. I estimated the cost of renting a dedicated graphics processor (GPU). No customer data or credentials are included.

The Python checker needs Python 3.12 and its standard library. From this folder run the command below.

```sh
python3 -IB evidence/verify_pilot.py --export evidence/synthetic-study-v1.json
python3 -IB evidence/latency.py evidence/synthetic-study-v1.json
```

The first command recalculates scores from the exported records. The second shows how the timings change when replacement measurements are excluded. The full project retains the original source snapshots and local logs for a separate audit. The file hashes let you check whether files have changed since I assembled this copy. They cannot prove who created it.

| Evidence | What to check |
|---|---|
| [Decisions](evidence/checks.csv) | One row per model and case, with the role and the store rules distinguished |
| [Local attempts](evidence/attempts.csv) | Initial tests to see whether the software worked, first checks, repeated checks and invalid timing records |
| [Hosted pairs](evidence/hosted-pairs.csv) | Compare the original and altered listing in the November archives |
| [Changed facts](evidence/target-matches.csv) | Which model named the changed number or material |
| [Attribute and source flags](evidence/attribute-and-source-alerts.csv) | What the model thought the listing claimed |
| [Repeat trials](evidence/repeats.csv) | How results varied when I repeated checks on examples chosen in advance |
| [Routing exercise](evidence/simulated-routes.csv) | Where different checking rules would have sent each saved case |
| [Synthetic records](evidence/synthetic-study-v1.json) | Complete data used by the viewer |
| [Integrity list](SHA256SUMS) | SHA-256 file digests |

To check file digests on macOS, run the command below from this folder.

```sh
shasum -a 256 -c SHA256SUMS
```
