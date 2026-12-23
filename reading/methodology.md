# How the comparison works

## Question and unit of work

Can a small model verify a listing on one workstation without creating unacceptable factual misses or review work? A verification is one attempt to check a finished listing against a supplier sheet. The model produces atomic claims, where it found them, a judgement and supporting evidence. The verifier is only one part of a possible business workflow.

This study holds the sheet and candidate text fixed. It changes model, platform, context controls, serving software, quantization and date together. It can compare these specific configurations on this task. It cannot assign any observed difference to the act of running locally. A useful future control would run the same weight revision, tokenizer, prompt template, precision, decoding policy and context locally and through a matched service.

The pilot is a retrospective replication and diagnosis. All products, suppliers and listings are synthetic. None passed through a real storefront. The model workers did not have access to private business information.

## Where the inputs came from

The original [historical audit](historical-audit.md) lists the model roles, request counts and prices. The source manifest in the engineering project pins the original source to revision 353c47f968ff4e81b923b2840cf9c3feae003f11. Three archives contribute distinct evidence.

| Source | Use |
|---|---|
| 20261123-231324 | 60 saved first drafts, 17 rewrites, 80 planted cases, worker, rules, verifier and separate grader |
| 20261123-232737-planted-openai_verifier | An alternate hosted verifier on the identical 80 planted cases |
| 20261123-231008-no-verifier | Historical replication of the worker without the verifier. Its drafts differ, so keep them outside the role comparison |

The three reports reproduce byte for byte from isolated scratch copies. This establishes consistency with the saved reports. A separate Python implementation rechecks usage, rule outcomes, verdicts, hand-label joins and denominators. It also regenerates the fixture files.

The 40 original and 40 altered listings are **40 matched products**. Each has exactly one intended edit type. Ten pairs add a material, ten change a measurement, ten add prohibited wording and ten remove a required attribute. A changed value may recur in title, bullets, description and attributes. Give credit at most once per product per edit. The 60 first drafts include the same 40 products and 20 others. Never sum these 140 checks into a 140-product accuracy.

Inputs are constructed from the exact verifier prompt and historical JSON serializer. The supplier sheet ID remains in the original payload. The model never sees the planted ID, pairing, answer, selected stratum, prior decisions, grader feedback or hand labels. The historical external grader alone received the answer key. The local scorer joins labels after inference. The controlled inputs are in a separate hash-addressed directory without the ID map. This is a data-flow separation, not an operating-system security boundary. The runner and scorer execute as the same local user.

## Which controls match

| Setting | Archived hosted | Local |
|---|---|---|
| Role | Claude Sonnet 5.5, GPT-6.2 Sol on the paired set | Qwen3.5 4B on the paired set and first drafts |
| Message | Supplier and candidate reconstructed by the original serializer | Same message bytes, no extra prompt tips |
| Answer | Provider-specific structured output mode | Same object contract in the local format field |
| Reasoning | Medium effort | Thinking requested off. Check the response for returned reasoning |
| Sampling | Historical provider controls | Temperature 0, seed 231226 requested. No bitwise guarantee |
| Limits | Up to 16,000 output tokens | 8,192 context, at most 4,096 generated tokens, 300-second timeout |
| Runtime | Remote, up to six concurrent requests in the saved client | Serial loopback. Apple M4 Pro, 14 CPU and 20 GPU cores, 48 GB shared memory, macOS 27.3, Python 3.12.7, Ollama 0.40.25, MLX |
| Weights | Proprietary. Exact parameters and precision unknown | NVFP4 safetensors, 4.5B reported parameters, 3,973,456,016 bytes in the isolated store |

The older reports contain no wire-level hashes. Matching the serializer cannot prove provider-side tokenization, prompt wrapping, retry behavior or caching. The local prompt budget uses UTF-8 bytes plus a reserved control allowance as a conservative preflight. This is a screening rule for these inputs. It is not a tokenizer-independent proof. Inspect the reported input and finish status too.

The local tag selected an MLX submanifest. The runner checks its digest, the compatibility manifest, configuration, template, runner and precision. They identify the weights more precisely than a tag. Model defaults can be printed in a different order between process starts. The first smoke result uses the original plan, then the remaining calls compare the sorted lines with duplicates preserved. No model prompt or decoding setting changed. See [reproduction notes](../README.md#check-the-evidence).

## What earns credit

1. **Delivered response.** A normal stop, correct model, assistant role, no refusal or tool call, one valid JSON object, a non-empty list of claims, required fields, non-blank strings, recognized verdicts, no duplicate keys or extra fields. Request failures and malformed records cannot earn a pass. Valid structure alone cannot prove full reading or factual accuracy.
2. **Model alert.** An unsupported or contradicted claim flags the listing. A pass means every returned claim was marked supported. The model chooses which claims to report. It can pass a listing by missing the crucial fact.
3. **Rules.** Independent code checks required fields, banned phrases, number formats, brand and length. A valid response plus rules passes only when both pass. For a failed model call the combined comparison reports a failed check separately. It never credits the model for a rule catch.
4. **Any change flagged.** Count all alerts on altered listings out of 40. This reproduces the historical rule. A complaint about an unrelated fact still counts here.
5. **Fact named.** On the 20 actual factual edits require a flagged proposition containing the planted material noun or the changed number and unit. Accept common spellings of millilitres, litres and lumens. A number in another unit, the same text inside evidence alone, or a supported claim does not qualify. Count a failed case as unresolved. A text match can miss a paraphrase or a valid conversion. It does not prove that the explanation is correct.
6. **Factual pair.** Pass the original and meet the fact-named test on its altered twin. This protects against a model that flags nearly everything. A separate broad pair measure accepts any alert on the twin over all 40 products.
7. **Original flags.** Under the original key these are false positives. Some originals make debatable claims, particularly about backpack coatings and sleeves. Call the observations flags or possible review work. A human must resolve whether each one is a mistake. A flag never establishes measured review time.
8. **First drafts.** Compare pass, flag and failure counts for each verifier on the 60 frozen Haiku drafts. Report how many passing drafts the separate Opus grade considered problematic. That model is a second opinion. A draft-level match can involve different individual claims.
9. **Completeness.** Count a region only if it appears in a claim location. The four regions are title, bullets, description and attributes. A region hit shows some coverage. A missing location may mean different terminology or an omission. Neither establishes the fraction of true claims checked.

## Execution and failure handling

The four smoke inputs are new products outside both evaluation sets. They check one example per planted fault type. A deterministic hash order then schedules the 140 first attempts. Further rounds use the [preselected 12 cases](selection-v1.json) on eight sheets, including four pairs and four first drafts. Repeated requests use the same input and a new conversation. Process and prompt cache state can differ. Count a repeat as variability evidence only.

Every dispatch is durably reserved before sending. Never reissue an uncertain primary call to fill a gap. Preserve timeouts, HTTP errors, response errors, invalid syntax, blank fields, truncation, missing attempts and unexpected identities. Stop the block after an error. Identity or configuration discrepancies need investigation before any new dispatch. Status counts cover all reservations.

Only 168 local attempts were authorized. Each necessary timing replacement takes a slot from the end of the planned repeats. The first judgement and token counts stay fixed. The call's time comes from the first valid successful timing for the same request, labelled original or replacement. If no eligible measurement exists, latency is unavailable. We do not choose the fastest time. Keep the originally recorded duration and exclusion reason available on the case.

## Time, utilization and cost

The timing unit is one complete request, including local service processing and model load where applicable. The timer is monotonic. The monitor samples about every three seconds plus before and after the request. It records process RSS, system GPU activity, system memory, power, swap, CPU, competing runners, TCP endpoints and hashes of resource notes. The script checks a quiet baseline before each finite block.

A timing is excluded on an observation error, a gap above eight seconds, high median system CPU above 80% with at least two intervals, a coordination change, loss of AC, thermal warning, unexpected TCP connection, another model process above 15% CPU, a memory free indicator below 28%, more than 32 MiB extra swap used or more than 2,048 additional page-outs since the baseline. The preflight requires at least 40% on the memory indicator and a median GPU reading no higher than 45%. These are study controls. They cannot detect every possible source of contention.

The initial proposal described replacing a whole affected timing block. In the pilot the unit for latency is one request. Replacing every call in a process block could exceed the 168-attempt limit. We replace only the affected request and never repair a throughput block by stitching together results from different sessions. Any whole process block containing an invalid primary timing is excluded from throughput, including its valid neighbors. A throughput observation is completed checks divided by elapsed seconds from first start to last finish in uncontended serial blocks. It includes gaps between calls in a block. It excludes setup before the first call, shutdown, pauses between blocks and time spent waiting for a shared device. No simulated concurrency, production queue or private GPU measurement follows from this.

A replacement can benefit from cached input, even across server restarts. The [latency check](../evidence/latency.py) also reports uncontended first attempts alone, with separate counts for cached prompts and for missing cache data. It splits out the first request of each server process. A process restart does not prove that file or prompt caches were empty. The first-only subset omits affected cases and can have a different mix. These additional figures are descriptive checks chosen after discovering cache reuse. They leave the main result unchanged.

Report the median response time and the observation at rank ceiling(0.95 × n). Keep draft and paired arms separate. Decode speed divides the model's generated token count by its generation time. Backend tokenizers and prompt caches differ. Resident set size, engine allocation and system GPU readings can overlap. Avoid adding them. GPU percentage is not an electricity measurement. We recorded no wall-meter energy, hardware invoice or production utilization.

The [economic worksheet](economics.md) separates published rates, archived usage and assumptions. Divide attributable fees by attempts and by valid completions separately. A local API fee of zero leaves equipment, power, labor and oversight costs. No independently verified acceptable-output denominator exists in this pilot. Pricing per verified acceptable listing remains unavailable.

## Uncertainty and human review

Use a two-sided 95% Wilson score interval within each binary stratum. Descriptive matched comparisons count both correct, one alone correct or both incorrect on the same products. Conditional on discordant pairs, the two-sided exact McNemar calculation doubles the smaller binomial tail with success probability one half, capped at one. With no discordance show no test. Shared templates, small samples, related drafts, model-selected claims and multiple exploratory comparisons limit these calculations. A tied or nonsignificant result is not evidence of equal models.

Keep the complete original-key score. Two sensitivity views set aside the seven disputed pairs or all thirteen backpack pairs. The former depends on what Sol flagged and consequently favours Sol. The latter changes category mix. Neither relabels the data. The hand-labelled subset has only 13 first drafts. Compare only the presence of at least one concern on each draft. Do not align different models' claim lists by ordinal position.

For genuinely independent review, use the [blind review protocol](review-protocol.md). Human judgements were not invented for this study. No existing result is a held-out confirmation. The original experiment design describes a future split, including unseen product families and separate label review. A new trial, hosted endpoint, private deployment or rewrite must preserve its own conditions and budget.

## References for the statistical choices

The [NIST description of binomial intervals](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm) covers the Wilson method. The [statsmodels exact McNemar reference](https://www.statsmodels.org/stable/generated/statsmodels.stats.contingency_tables.mcnemar.html) documents the paired test. Individual trial outcomes, prompts and IDs remain the primary evidence.
