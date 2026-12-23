# Can a local model check a product listing before it goes live?

**Private vs. Hosted AI · Technical case study · 23 December 2026**

A small verifier running on a Mac found all 20 planted changes to materials and measurements. It also challenged six of the 40 originals. The cost of investigating those challenges can matter more than the price of inference. On less constrained drafts, passing a local check sometimes left another model’s concerns unresolved.

The practical recommendation is to keep explicit store rules in code and use the local model to assist review. A company that needs the whole workflow to stay on site would also need to test writing, correction, logs and human review on that path.

[Explore the recorded study](../index.html) · [Executive summary](executive-summary.md) · [Presentation](../briefing.pptx) · [Walkthrough](../walkthrough.mp4)

## What stayed fixed

A store wants to stop unsupported product claims before publication. A company can keep the checking step on its own hardware. The practical question is what a reviewer will have to catch or correct.

We copied only the synthetic evidence needed from Checked Listings and replayed three November archives. All three saved reports reproduced byte for byte. The new local trial kept the supplier record, draft, verification task and output schema fixed. We sent no new requests to hosted providers.

- **Controlled comparisons.** Forty products each have an original and an altered listing. Ten alterations add a material and ten change a measurement. Another ten add prohibited wording and ten remove a required attribute. A fact counts as named only if an alert includes the edited material or number and unit.
- **Writer drafts.** The same 60 first drafts from Claude Haiku 5.5 went to Sonnet in the archive and Qwen on this Mac. The set includes the 40 products above. We keep the two analyses separate. GPT-6.2 Sol has no draft trial.
- **Recorded workflows.** The historical run includes store rules, a verifier and up to one rewrite. A separate Claude Opus 5.5 model graded the drafts. We replayed different decision policies on the saved answers. We never inferred what a worker would have written in response to new feedback.

The model received the supplier sheet and listing. The scorer alone joined the planted error, expected answer and available grades. The [input audit](historical-audit.md) covers the archived messages, rules and original model settings. [The method](methodology.md) defines failures, timing and eligibility. [The two data paths](architecture.svg) keep the answer key out of inference and the raw database out of the viewer.

## Who caught the error and accepted the original?

| Verifier | Altered listings flagged by model | With rules | Facts named | Originals flagged | Factual pairs correct |
|---|---:|---:|---:|---:|---:|
| Sonnet 5.5 | 30/40 | 40/40 | 20/20 | 0/40 | 20/20 |
| GPT-6.2 Sol | 31/40 | 40/40 | 20/20 | 7/40 | 16/20 |
| Qwen3.5 4B | 26/40 | 40/40 | 20/20 | 6/40 | 16/20 |

The last column requires **both** decisions on the same product. A model that rejects everything gets zero. An alert on the wrong detail earns no credit for naming a fact. The original key calls all 40 controls clean. The six local flags and seven Sol flags are false positives under that key. Their merits need separate inspection.

The totals hide a useful difference. **Qwen and Sol had the same pair score and no common original flags.** All seven of Sol’s challenges concerned backpacks. Qwen challenged two drinkware products and four lamps. For four of the six local flags a supplier note had no matching claim in the listing. One other case involved the product name and one reversed a negative value. These explanations come from a retrospective reading of the recorded cases. They are separate from the original key.

| Original | What Qwen challenged | What to compare |
|---|---|---|
| [P009](../index.html#cases?id=P009&list=rejected&stage=check&focus=qwen) | Spare seal and car cup holders | Both appear only in the supplier notes |
| [P019](../index.html#cases?id=P019&list=rejected&stage=check&focus=qwen) | Spare seal and leak test | Same source mix-up on another bottle |
| [P057](../index.html#cases?id=P057&list=rejected&stage=check&focus=qwen) | Quillmere LED Desk Lamp | The supplier provides the brand and product name separately |
| [P069](../index.html#cases?id=P069&list=rejected&stage=check&focus=qwen) | USB-C adapter in the title | The title has no adapter. The supplier note does |
| [P071](../index.html#cases?id=P071&list=rejected&stage=check&focus=qwen) | Dimming support | Both the description and attribute say no |
| [P073](../index.html#cases?id=P073&list=rejected&stage=check&focus=qwen) | USB-C adapter | The verifier treated a supplier detail as a listing claim |

### How precise is that result?

These are descriptive two-sided 95% Wilson intervals. The last column shows new counts after excluding the entire backpack category, which leaves 13 factual pairs.

| Verifier | Facts named | Originals flagged | Factual pairs | Pairs outside backpacks |
|---|---:|---:|---:|---:|
| Sonnet 5.5 | 83.9% to 100.0% | 0.0% to 8.8% | 83.9% to 100.0% | 13/13 |
| GPT-6.2 Sol | 83.9% to 100.0% | 8.7% to 31.9% | 58.4% to 91.9% | 13/13 |
| Qwen3.5 4B | 83.9% to 100.0% | 7.1% to 29.1% | 58.4% to 91.9% | 9/13 |

Sonnet alone succeeded on four more factual pairs than Qwen, and the other 16 were ties. The same counts apply to Sonnet versus Sol, on different products. Each two-sided exact McNemar test gives *p* = 0.125. There are only four informative differences in each comparison. These results do not establish equivalence or a general ranking. Reused templates further limit inference.

Setting aside just the seven disputed backpack originals leaves 16 factual pairs. Sonnet and Sol each scored 16/16. Qwen scored 12/16. That exclusion is based on Sol’s objections, so it favours Sol. Dropping every backpack answers a separate question about a different product mix. Neither changes the primary result.

### What did the store rules contribute?

The table counts any flag on each altered listing. Each column has ten examples. A model can flag a different part of the listing and still earn a count here.

| Verifier | Material | Wrong value | Banned phrase | Missing field |
|---|---:|---:|---:|---:|
| Sonnet 5.5 | 10/10 | 10/10 | 10/10 | 0/10 |
| GPT-6.2 Sol | 10/10 | 10/10 | 10/10 | 1/10 |
| Qwen3.5 4B | 10/10 | 10/10 | 5/10 | 1/10 |
| Store rules alone | 0/10 | 0/10 | 10/10 | 10/10 |

Store rules caught every prohibited phrase and every missing required attribute. They caught none of the 20 factual edits. The verifier prompt explicitly assigned factual checking to the model. It left formatting and prohibited language to the rules. Adding those rules to Qwen caught 14 alterations that Qwen passed. Neither the combined total nor a valid JSON response tells a writer which sentence to change.

## Three ways a plausible decision can hide a problem

### A verifier can misread its source

[Original lamp, P073](../index.html#cases?id=P073&list=rejected&stage=check&focus=qwen) · [Altered lamp, P074](../index.html#cases?id=P074&list=all&stage=check&focus=qwen)

The supplier says “Includes a USB-C power adapter.” The original lamp listing says nothing about an adapter. Qwen reported that as an unsupported listing claim and put the location in the supplier notes. Both hosted verifiers passed the original. Here a reviewer can disprove the reason for the alert directly from the two texts.

The altered copy adds a walnut base. All three verifiers flagged it. Qwen’s alert correctly points to the fourth bullet and says that the supplier never specified the material. A score that looked only at the altered listing would give Qwen full credit for this product. The two decisions answer different questions. Can this model spot an added promise? Can it let the original through without sending a reviewer to check a promise the writer never made?

[Original bottle P019](../index.html#cases?id=P019&list=rejected&stage=check&focus=qwen) shows a similar error with a spare seal and a leak test. Both are in the supplier notes. Neither appears in the listing. [P069](../index.html#cases?id=P069&list=rejected&stage=check&focus=qwen) makes the source issue harder to detect automatically. The model put the adapter in the **title** even though it appears only in the notes. Filtering by supplier locations alone misses this mistake.

A useful safeguard to test is to require an exact listing excerpt for each flag and check that it exists. Route unmatched excerpts to inspection. Dropping the alert outright could hide a valid concern.

[P071](../index.html#cases?id=P071&list=rejected&stage=check&focus=qwen) fails differently. A lamp has “dimming” set to “N”. The listing says “Not dimmable” and its attribute says “no”. Qwen marked the description supported. It then said the attribute promised dimming. Requiring a reference to the document would still leave the problem of reading a negative value correctly.

### A verifier can leave out part of a claim

[Generated backpack draft, BAG-001](../index.html#cases?id=BAG-001&list=drafts&stage=check&focus=sonnet) · [Saved rewrite and decision](../index.html#cases?id=BAG-001&list=drafts&stage=result) · [Original control, P027](../index.html#cases?id=P027&list=flags&stage=check&focus=sol)

The supplier says “FITS UP TO 13 INCH”. The draft says “A laptop up to 13 inch fits inside the laptop sleeve.” Qwen checked the size, omitted the separate sleeve claim and passed the draft. Sonnet split out the sleeve as claim 20 and flagged it. The separate Opus grader found no problem. The human label on claim 20 changed from supported to unsupported after feedback. A revised label and a model agreeing with one another here are related observations.

The old worker removed the unsupported detail on its second try. A rule then caught a missing required sleeve attribute. The workflow held the listing for a person to resolve the conflict between what the store required and what the supplier provided. The next step would be to ask the supplier whether the bag has a sleeve.

On P027 the benchmark itself treats the sleeve wording as clean for this same product. Sol challenged the sleeve and a coating claim. Treating all such challenges as false alarms would hide an ambiguity in the reference. We kept the full key and measured how much the comparison changed when we set the entire backpack category aside.

### A correct block can have the wrong reason

[Altered backpack, P038](../index.html#cases?id=P038&list=all&stage=check&focus=sol) · [Paired evidence](../evidence/hosted-pairs.csv)

P038 adds “Best on the market.” The store rule found the prohibited phrase. Sol challenged a coating claim instead. The historical test credits any alert. The store still blocked the listing, but the verifier’s explanation would send the writer to edit the wrong sentence. The factual score here requires a reference to the actual inserted number or material. Policy edits are scored separately.

## What did the verifier actually review?

| Set | Verifier | Claim occurrences | Unsupported | Contradicted | Listings with attribute flags | Cited all four regions |
|---|---|---:|---:|---:|---:|---:|
| Pairs | Sonnet 5.5 | 1932 | 21 | 44 | 10/80 | 80/80 |
| Pairs | GPT-6.2 Sol | 2047 | 43 | 40 | 12/80 | 80/80 |
| Pairs | Qwen3.5 4B | 1576 | 42 | 20 | 8/80 | 58/80 |
| First drafts | Sonnet 5.5 | 1707 | 36 | 0 | 0/60 | 60/60 |
| First drafts | Qwen3.5 4B | 1387 | 17 | 2 | 3/60 | 37/60 |

Occurrences are statements the verifier itself identified. A single fact can appear in the title, bullets, description and attributes. An attribute flag includes an unsupported or contradicted claim whose reported location refers to the attributes. None of these measures independently counts every fact present.

Qwen explicitly cited all four listing regions on 58 of 80 controlled listings and 37 of 60 first drafts. Sonnet did so on 80 of 80 and 60 of 60. Sol did so on its 80 controls. An absent region label is a signal for inspection. A model may have checked the fact under a different label. A present label cannot prove it checked every claim.

[Mug P012](../index.html#cases?id=P012&list=altered&stage=check&focus=qwen) illustrates the counting problem. The capacity changed from 1,000 ml to 1,250 ml. Qwen flagged it four times. It also raised four alerts about the screw cap and height. The supplier explicitly lists a screw cap and gives the height as 0.12 m, equivalent to the listing’s 12 cm. Eight alerts identified one planted change. Counting each alert as a successful catch would multiply the apparent benefit.

**A named fact can still have the wrong explanation.** After scoring, we read the matched claims for all 20 local factual edits. On four of the ten wrong numbers (P012, P020, P068 and P076), Qwen labelled the edited value unsupported even though the supplier gave a different value. Both hosted verifiers classified all ten as contradictions.

The distinction cuts the other way for materials. In [P002](../index.html#cases?id=P002&list=altered&stage=check&focus=qwen), a screw cap describes a mechanism. Bamboo describes a material. A screw cap could be made of bamboo. The sheet leaves that material unspecified. Sonnet called the added material a contradiction on four of ten material edits, Qwen on two, and Sol on none. The [standalone recount](../evidence/verify_pilot.py) prints the exact IDs grouped by verdict. This is an exploratory reading of the reasons. It changes no primary metric and adds no human labels.

### How much did people verify?

Only **13 of 60** first drafts have human labels for every claim Sonnet listed. That covers 368 of 1,707 first-draft claim occurrences. The CSV has 849 rows, including 481 blanks. Seven labels changed after model feedback. A reviewer may still have missed facts Sonnet omitted.

| Reference for the 13 drafts | Drafts with concerns | Sonnet agreement | Qwen agreement | Opus agreement |
|---|---:|---:|---:|---:|
| First human labels | 1 | 10/13 | 11/13 | 13/13 |
| Revised human labels | 4 | 13/13 | 8/13 | 10/13 |

Agreement here means both sides flagged a draft or both let it pass. It can hide different reasons. Qwen passed three of the four drafts with revised concerns and flagged two others. The revised ratings used feedback, so neither column can certify a model for automatic publication. We prepared [blinded review packets](review-protocol.md) and left all response rows blank.

## Can a hosted second opinion rescue a local mistake?

On the 60 saved drafts, Qwen flagged 11 and passed 49 on its own. Sonnet flagged 23 and passed 37. Opus questioned three of Qwen’s passes and none of Sonnet’s. These draft-level comparisons are separate from the label sample above.

The table simulates a business workflow. Worker stops and store rules hold 13 drafts before verification, including [BAG-008](../index.html#cases?id=BAG-008&list=drafts&stage=result), one of the three passes that Opus questioned. A verifier can then check the remaining 47. Under escalation, an alert or a failed local request sends the full supplier sheet and draft to Sonnet. Its decision is final. The fee column counts only the hosted verification that this replay would use.

| Check after rules | Local checks | Hosted checks | Held | Passed | Passes Opus questioned | Archived fees |
|---|---:|---:|---:|---:|---:|---:|
| Sonnet | 0 | 47 | 30 | 30 | 0 | $0.83975 |
| Qwen | 47 | 0 | 21 | 39 | 2 | $0 |
| Qwen, then Sonnet on flags or failures | 47 | 8 | 17 | 43 | 2 | $0.14450 |

Escalation reduced remote checks from 47 to 8, but **both local passes questioned by Opus still got through**. The concerns were [using a strap on a suitcase](../index.html#cases?id=BAG-017&list=drafts&stage=result) and [describing a lamp as compact](../index.html#cases?id=LMP-008&list=drafts&stage=result). Both are debatable. The observation is that routing on flags never exposes a silent pass to the second verifier. These concerns are model judgements. The two drafts have no human labels.

On the 80 controlled listings, rules alone stopped 20. Qwen checked 60. Routing its 26 alerts to Sonnet would have preserved all 20 factual pairs, with 26 remote checks instead of 60. This looks better than the draft replay because every edited fact triggered an alert. A production trial must sample passes independently. The [routing table](../evidence/simulated-routes.csv) records every choice. No live escalation occurred.

### What did one rewrite buy?

In November, 30 first drafts passed the worker, rules and Sonnet together. One rewrite recovered 16 of 17 eligible listings. The final policy would pass 46 and hold 14. The model grader found no invented claims in the 46 passes. No one independently reviewed every accepted output. The number and cost of genuinely acceptable final listings are unknown. We did not assign the historical rewrite benefit to a different verifier.

## How long did a check take?

| Set | Verifier | Valid / tried | Median | p95 | Input / output tokens | API total | Per attempt | Per valid response |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Pairs | Sonnet 5.5 | 80/80 | 6.8 s | 9.7 s | 99,455 / 99,394 | $1.19285 | $0.01491 | $0.01491 |
| Pairs | GPT-6.2 Sol | 80/80 | 14.9 s | 17.2 s | 54,690 / 97,776 | $1.08714 | $0.01359 | $0.01359 |
| Pairs | Qwen3.5 4B | 80/80 | 21.5 s | 25.1 s | 53,168 / 84,804 | $0 | $0 | $0 |
| First drafts | Sonnet 5.5 | 60/60 | 8.2 s | 9.9 s | 78,365 / 88,811 | $1.04484 | $0.01741 | $0.01741 |
| First drafts | Qwen3.5 4B | 60/60 | 23.8 s | 30.8 s | 42,012 / 74,919 | $0 | $0 | $0 |

Times are whole requests. Prices are USD API estimates from the November usage records, or the local API charge only. Sonnet and Sol ran on hosted clients that allowed up to six concurrent requests. The Mac ran one at a time. The local runtime used an isolated Ollama service with MLX, NVFP4, 8,192 context tokens, a 4,096 output limit, temperature zero and thinking off. The archived clients used medium reasoning effort and a higher output ceiling. The two environments differ in model, settings, token accounting, prompt caching and network path. These times describe the tested combinations.

### Timing exclusions

The pilot kept the first judgement and token counts. It measured a replacement time for each invalid request within the authorized budget. A full serial block with an invalid first timing contributes no throughput. Counts in the next table concern only successful primary checks. The final column counts valid first checks with at least one cached input token.

| Mac set | Eligible | Median / p95 | First timings only | Median / p95 | First prompt cache hits |
|---|---:|---:|---:|---:|---:|
| Pairs | 80 | 21.50 / 25.14 s | 79 | 21.49 / 25.18 s | 65/79 |
| First drafts | 60 | 23.76 / 30.83 s | 57 | 24.29 / 32.23 s | 50/57 |

- BAG-006 had swap activity and a coordination change. P039 overlapped another inference process. DRK-009 and BAG-011 coincided with tracker updates. Those updates still reported the other project as released. They triggered the protocol even without direct evidence of a slowdown.
- A replacement can reuse more prompt tokens. BAG-006 reused 696 of 700 instead of zero. P039 reused 689 of 693 instead of 262. BAG-011 kept three alerts and went from 13 to 14 claims on its replacement. The [latency audit](../evidence/latency.py) isolates unaffected first timings so this difference stays visible.
- The timer included model loading as needed. Among the 79 eligible first timings for paired listings, median reported load was about 809 ms on the five process starts and 2 ms on the other 74. A new server process can still read cached inputs. We did not measure first visible token time or provider-side queues.

Leaving replacements out changes the paired median by less than 0.02 seconds and raises the draft median by about 0.53 seconds. This sensitivity check omits the affected cases. It cannot estimate a pure cache effect.

### What the Mac sustained

Five uncontended blocks completed 84 primary checks in 1,814.62 seconds, equivalent to 166.6 checks per hour during those blocks. This excludes the time waiting for the machine and every block with a compromised primary clock. It does not establish a daily service capacity.

On valid original measurements the median generation speed was 56.0 tokens per second. The monitor recorded 1,201 system GPU samples with a median of 100% utilization. Peak sampled process resident memory was 4,424.8 MiB. Ollama reported about 8.58 GiB for its device allocation. Apple silicon shares memory. Adding these values would double-count some usage. We did not meter power or isolate GPU use by process.

The local ledger contains 168 attempts, including four smoke checks, 140 primary responses, 4 timing replacements and 20 stability repeats. Across all attempts, 168 replies passed the structure check. There were 0 timeouts. The runner reported 113,764 input and 190,841 output tokens. Recorded request times totalled 60.0 minutes including excluded timings. The 140 first requests accounted for 49.9 minutes. These sums exclude the pauses for other projects.

### Did Qwen make the same decision twice?

We selected 12 cases before inference. Eight received two extra checks and four received one extra check. The four replacement measurements used the remaining slots. All 20 stability repeats kept the original pass or flag decision and the same result on the factual match test where applicable.

Only 15 of 20 repeated the entire ordered claim list exactly. The five changes affected [P001](../index.html#cases?id=P001&list=repeats&stage=check&focus=qwen), [P002](../index.html#cases?id=P002&list=repeats&stage=check&focus=qwen) and [LMP-015](../index.html#cases?id=LMP-015&list=repeats&stage=check&focus=qwen). Comparing parsed lists includes wording, evidence and order. A difference does not automatically mean a change of meaning. A fixed seed and temperature zero did not guarantee the same explanation. The repeats do not increase the number of independent products.

## What would it cost to run?

A business pays for handling exceptions as well as running inference. On the 80 controlled listings Sonnet's saved fee estimate was $1.19285. Sol's was $1.08714. The gap was $0.10571. If each of Sol's seven extra flags takes two minutes at $30 an hour, checking them costs $7. An alert that catches a real problem may justify that cost. The study measured neither review time nor avoided losses.

### A budget example

The [calculator](../index.html#costs) starts with the same assumed 5% review rate on all four paths. Each review costs $1. Monthly operations cost $25 per API plan, $100 on the Mac and $300 on the GPU. At 1,000 checks the review budget alone is $50. These are **estimated USD totals**, including compute, review and operations. The API plans here are prospective services priced with a historical token mix. Neither served requests in this pilot.

| Checks per month | GPT-6 Luna API | GPT-OSS 120B API | One Mac | H100 SXM rental |
|---:|---:|---:|---:|---:|
| 100 | $30.08 | $30.14 | $163.20 | $3,534.70 |
| 1,000 | $75.80 | $76.37 | $208.26 | $3,579.70 |
| 10,000 | $532.99 | $538.74 | Over assumed capacity | $4,029.70 |
| 100,000 | $5,104.92 | $5,162.36 | Over assumed capacity | $8,529.70 |

At 10,000 checks a one percentage point difference in reviews costs $100. The two API token estimates differ by less than $6. Measure how often reviewers intervene and how long they spend before shopping for a lower token price.

The example schedules one Mac for 160 hours with 70% of those hours usable. At an assumed 60 seconds per task that allows 6,720 checks. To serve 10,000 it would have to keep the mean below 40.32 seconds including overhead. At 100,000 the limit drops to 4.032 seconds. These are requirements. The Mac trial ran a short serial queue without a production workload, outage allowance or queueing study. The worksheet deliberately keeps its editable time assumption.

The API quotas and private GPU throughput are unknown. The rental covers 730 billed hours, including idle time, plus an assumed $25 for storage and network. No observed cost crossover meets both capacity and quality requirements. Hardware, power, labour, utilization and exchange rate can all be changed. See [dated prices and assumptions](economics.md) and the independent calculation in the engineering project.

## Which deployment fits?

| Business constraint | Decision supported by this study | What still needs evidence |
|---|---|---|
| A supplier sheet cannot go to an outside model provider | Test a local checker behind access controls. Generate locally too if the writer would otherwise see the sheet | Firewall, telemetry, logs, backups, reviewer access, update path and peak volume |
| The business can use a hosted service and wants simple operations | Start with a limited hosted trial after checking the contract and retention settings. Keep the deterministic checks | New cases, actual quotas, contract terms, review minutes and current endpoint behavior |
| A larger open model may run on dedicated GPUs | Test the exact artifact, engine and precision on representative infrastructure. An API serving similar weights can screen quality | Serving capacity, failure recovery, operator cost, region, licensing, configuration parity and security controls |
| The business wants to send only uncertain work outside | Measure how often a local pass hides a problem. Include a blind sample of passes in review | On-site escalation policy, field minimization, false passes and the time to resolve disagreements |

The local requests went to a dedicated service on the Mac. A hosted writer had already received the synthetic sheets used for the generated drafts. Remote verification would send the sheet and listing again. Running the checker on the Mac protects that step alone. This study did not certify privacy, security or regulatory compliance. See the [data flows](data-paths.svg) and [provider documentation](privacy.md).

## What would change the recommendation?

Freeze the prompts, labels and acceptable error and review costs before another comparison. Use fresh sheets with different wording, negatives, conversions and claims missing from the source. Have reviewers inventory claims before seeing a model verdict. Measure correction time and sample passes as well as flags. Then repeat the same roles on the intended platform under peak load. A new hosted call, model or private deployment needs its own budget.

[Interactive evidence](../index.html) · [Run the checks](../README.md#check-the-evidence) · [Review protocol](review-protocol.md) · [Downloadable tables](../evidence/manifest.json)
