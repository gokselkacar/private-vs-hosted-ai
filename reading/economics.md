# Prices and assumptions

23 December 2026 · All provider prices are planning estimates in USD. These newer endpoints did not supply the recorded results. A local API charge of zero excludes hardware, electricity, support and review time.

**API arithmetic.** Published standard text prices are USD per million. No discount, caching or credit balance assumed. The middle column uses Sonnet's token counts only to size requests. Real tokens vary. The last column prices 168 attempts each at a maximum of 3,000 input and 4,096 output tokens. This is a planning envelope only until input bounds and all chargeable features are verified.

| Candidate | Input / output | 140 historical-size checks | 168 attempts at the envelope |
|---|---:|---:|---:|
| [OpenAI GPT-6 Luna](https://developers.openai.com/api/docs/pricing/) | $0.10 / $0.50 | $0.112 | $0.3945 |
| [Groq GPT-OSS 120B](https://console.groq.com/docs/model/openai/gpt-oss-120b) | $0.33 / $0.71 | $0.192 | $0.6549 |
| [Anthropic Sonnet 5.6](https://platform.claude.com/docs/en/about-claude/pricing) | $2 / $10 | $2.238 | $7.8893 |
| [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite) | $0.30 / $2.50 | $0.524 | $1.8715 |

## Workload sensitivity

One task in the pricing worksheet is **one listing verification**, excluding a worker, grading and content rewrites. The workflow costs in the historical audit have different denominators. Published unit rates and a recorded token mix produce estimates, never an observed production bill.

| Verifications per month | Luna API usage | Groq 120B API usage | One H100 SXM running 730 h | Required sustained tasks/h at 70% of 730 h |
|---:|---:|---:|---:|---:|
| 100 | $0.08 | $0.14 | $3,204.70 | 0.20 |
| 1,000 | $0.80 | $1.37 | $3,204.70 | 1.96 |
| 10,000 | $7.99 | $13.74 | $3,204.70 | 19.57 |
| 100,000 | $79.92 | $137.36 | $3,204.70 | 195.69 |

The H100 column is one **rental quote multiplied by hours**. It excludes storage, networking, backups, uptime coverage and labour. It does not establish how much traffic the card can serve. [Runpod Secure Cloud](https://www.runpod.io/pricing) lists $4.39/hour for H100 SXM and $2.89/hour for H100 PCIe. The first choice gives a comparable 80 GB class for a sizing exercise. Four billed hours would be $17.56 before extras. Price and availability require a fresh check. No machine was rented. Idle but allocated GPU hours still cost money.

At the assumed token mix, matching only the 120B API token fee to a constantly rented $3,204.70 GPU takes about 2.33 million checks a month. At 70% useful hours the device would need about 4,566 checks/hour. That arithmetic is a feasibility test, not a break-even finding. Neither the endpoint configuration nor equivalent private throughput or quality is proven. Do not claim that this machine can do it.

## Where a business can lose money

The archived Sol verifier saved $0.10571 relative to Sonnet on the planted set. Its seven extra flags would erase the entire fee difference if each took about 1.8 seconds to inspect at an assumed USD $30/hour. A two-minute review of each would cost $7. This compares workload, not correctness. A genuine unsupported detail can be worth catching. No actual reviewer time, incident cost or revenue loss was measured.

Use [Costs in the offline viewer](../index.html#costs) to test a different case mix. Starting inputs include an illustrative CAD $3,000 purchase, 36 months of use, zero residual, CAD $0.127/kWh, 50 W running and 8 W idle. Hardware price and wattage are assumptions. The [BC Hydro flat residential rate](https://www.bchydro.com/accounts-billing/rates-energy-use/electricity-rates/residential-rates/flat.html) is an energy-only example, not a business tariff. The [Bank of Canada FXUSDCAD series](https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?recent=5) showed 1 USD = 1.4347 CAD for 22 December. The live link rolls forward. The [dated observation](fx-2026-12-22.json) records the value used here. It is indicative and excludes conversion fees.

- Monthly cash outlay and accounting cost differ. For an existing Mac, set acquisition and idle watts to zero to see incremental operating costs. Keep opportunity cost separate if it displaces other work.
- Monthly infrastructure = allocated depreciation + electricity + billed GPU hours + storage and network + operating hours × labour rate. Include model updates, monitoring, backups, testing and security reviews. Include cloud administration on hosted paths too.
- Add expected review and correction time per attempted listing for each path. Show how a one percentage point change affects the whole decision. For a workflow add the worker fee, expected retry cost and any escalations once. Never apply a review rate to an already reviewed subgroup.
- Weekly peaks, outages and queue delays matter. Required throughput = tasks / (scheduled hours × usable fraction). Capacity is unknown until measured under comparable sustained load. If a device cannot fit the requested volume, do not report a feasible cost for a single device. Reprice more capacity or leave the scenario unresolved.
- Optional monthly API limits should reflect both account quotas and measured throughput under the planned schedule. Unknown limits stay blank. A price curve can still cross on paper when capacity is unknown. Read this only as a required volume.
- Compare fixed plus variable costs only inside a feasible region. For two linear plans the candidate volume is (fixed B − fixed A) / (variable A − variable B). Reject a nonpositive or undefined crossing. Recalculate at each extra-device step. Report a business break-even only after similar quality, data handling, service levels and measured capacity have been established.

## Three costs for one workload

The viewer can divide the same scenario total by each of three counts. Let (T) be the monthly cost of the attempted checks, including paid failures, infrastructure, operations and expected review. Let (N) be the number attempted, (C) the number completed with usable data and (A) the number independently confirmed acceptable among those completions.

| Unit | Calculation | Interpretation |
|---|---|---|
| Attempt | T / N | Includes all attempts |
| Completion | T / C | Allocates failure costs to the usable results |
| Independent acceptance | T / A | Allocates every cost to acceptable results only |

Require 0 ≤ A ≤ C ≤ N. Blank and zero denominators give no price. A result beyond assumed capacity has no monthly or unit price. The optional counts apply to a specific plan at one volume. Changing either clears them. Each export includes the assumed counts. These are what-if inputs. No observed acceptance rate is inferred from model passes or an incomplete human sample. If the review covers only a sample, leave acceptance blank until a defensible estimate for the full cohort is available.
