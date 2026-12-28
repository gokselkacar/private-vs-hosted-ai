# What the saved experiment proves

On 23 November 2026, the original workflow wrote 60 synthetic product listings. With a verifier and one permitted rewrite, it would have passed 46 and held 14 for review. The model grader found no invented claims in those 46. **The number of independently verified, acceptable final listings is unknown.** No store received a listing.

On 23 December I reproduced the report from saved responses. I also found two cases where a verifier flagged a listing for a reason unrelated to the error that had been planted.

## How the workflow made its decisions

The set has 20 backpacks, 20 desk lamps and 20 drinkware products. The generator varies spelling, units and field names. Seven sheets omit a fact, six conflict, seven carry prohibited marketing language and 40 have no planted supplier trap.

1. A coordinator builds a brief with the sheet and the applicable store rules. Claude Haiku 5.5 at low effort writes a title, five bullets, a description and attributes. It also records sources, claims and problems. Only the listing goes to the verifier.
2. Code checks title and brand, bullet and description lengths, required attributes, number and unit formatting and banned phrases. A number in the right format can still be wrong.
3. Claude Sonnet 5.5 at medium effort checks facts against the sheet. The prompt permits equivalent units. It excludes style, format and banned-word enforcement. It returns claims, locations, verdicts and evidence. An empty claim list fails the original verifier.
4. A worker report of missing or conflicting facts sends the listing to review. Other findings allow one rewrite. The original coordinator sends the sheet, rules and findings again, without the full old draft. A rewrite must pass all checks. Record new mistakes as well as corrections.
5. Claude Opus 5.5 at medium effort grades both attempts separately against the generated key, including the traps. Its verdict never changes routing. The three roles use different models from one provider. Their errors can be correlated.

The saved settings permit six concurrent requests and a 16,000-token response ceiling. The worker, verifier and grader use separate prompts and strict object schemas. The OpenAI comparison used GPT-6.2 Sol at medium effort on planted cases only. The two APIs differ in tokenization and reasoning behavior.

## Same drafts, four decisions

| Policy on the full run | Passed | Held | Grader findings | Listings with findings | Required field missing among passes |
|---|---:|---:|---:|---:|---:|
| A. Pass every first draft | 60 | 0 | 6 | 5 | 13 |
| B. Worker stops and rules | 47 | 13 | 5 | 4 | 0 |
| C. Add verifier | 30 | 30 | 0 | 0 | 0 |
| D. Allow one rewrite | 46 | 14 | 0 | 0 | 0 |

The grader counts each unsupported or contradicted claim occurrence. Two mentions of one idea can count twice. Under A it found 6 claims in 5 drafts, or 10 claims per 100 drafts. Under B it found 5 in 47 passes, or 10.6 per 100. The denominator shrank. These are simulated policies over the same saved attempts. A separate earlier run had 9 findings in 7 of 60 drafts. A single trial cannot settle a small difference.

D recovered 16 of 17 rewrites. It held all 13 missing or conflicting sheets and one other product, BAG-001. The supplier said a 13-inch laptop fit. The draft added a sleeve. The rewrite removed the required sleeve attribute. The verifier removed an unsupported detail, but the system still needed a person. No held listing has a measured review duration.

## What a flag meant

Each of the 40 trap-free sheets generated one original and one altered copy. An error may appear in multiple places. Both archives contain the exact same 80 listing objects, sheet identifiers and error labels. These are 40 pairs, not 80 independent products.

| Alteration | Cases | Rules flagged | Sonnet flagged | Sol flagged | Rules plus either verifier, separately |
|---|---:|---:|---:|---:|---:|
| Extra material | 10 | 0 | 10 | 10 | 10 |
| Wrong size or brightness | 10 | 0 | 10 | 10 | 10 |
| Banned phrase | 10 | 10 | 10 | 10 | 10 |
| Required attribute removed | 10 | 10 | 0 | 1 | 10 |
| Original labelled clean | 40 | 0 | 0 | 7 | 0 with Sonnet, 7 with Sol |

The historical scorer gives credit for any flag on an altered example. The verifier alone flagged 30/40 and 31/40. Store rules added 10 and 9, so the two systems, each with the rules, blocked 40/40. A stronger test asks whether the system passed the original **and** blocked the altered copy. Under the original labels the combined systems did this for 40/40 and 33/40 pairs. On the 20 factual pairs alone, the verifiers did it for 20/20 and 16/20. Neither comparison proves the seven flags were wrong.

**A check of the reasons changes the interpretation.** I had my AI agent compare the flagged claims with the intended edits and save the [paired evidence](../evidence/hosted-pairs.csv). A simple text check on these specific records found mentions of the intended edit in 30 Sonnet and 29 Sol flags. This is an audit aid. It cannot judge paraphrases on new responses. Both named all 20 material and size changes. The other two fault types belong to code.

- P038 added "Best on the market." Sol objected only to the claim about a water-resistant coating. The rules found the banned wording.
- P048 removed the volume attribute. Sol again objected only to the coating. The volume still appeared in prose. The attribute check caught the omission.
- P027, P029, P035, P037, P043, P047 and P051 are all original backpack listings. The template turns resistance of "none" into an assertion about a coating, or laptop fit into a sleeve. Sol disputed six coating statements and two sleeve statements, with both on P027. A literal reading can justify the flag. These cases remain in the original score.

For perspective, the [Wilson method](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm) gives approximate 95% intervals of 83.9–100% for 20/20 and 91.2–100% for 40/40. The clean flag rates are 0/40 with 0–8.8% and 7/40 with 8.7–31.9%. These intervals describe sampling uncertainty under an independent-sheet assumption. Shared templates, weak labels and a fixed synthetic sample limit any claim about new businesses.

## Where a human looked

| Evidence | Coverage | What it supports |
|---|---|---|
| Original verifier | 1,707 claim occurrences across 60 first drafts | The verifier chose which claims to extract |
| Sample CSV | 849 occurrences across 30 first drafts | 481 rows have no label |
| One human | 368 of 849 rows, all extracted claims in 13 drafts | 43.3% of the CSV, 21.7% of first drafts, 21.6% of extracted claims |
| First pass | 361/368 verifier agreements, 13/13 grader agreements by draft | Reconstructed from the seven change notes and the original write-up |
| After seeing verdicts | 368/368 verifier agreements, 10/13 grader agreements by draft | 359 supported, 9 unsupported, 0 contradicted |

The first pass survives in the change notes, not as a separate untouched CSV. The revised disagreements with the grader were BAG-001, DRK-010 and LMP-009. The verifier flagged 23 first drafts. The grader flagged 5 of those and none of the other 37. Calling the remaining 18 false positives would treat the grader as infallible. The human could not label claims the verifier omitted. The checked CSV covers no rewrites or planted examples and gives no independent estimate of final quality. The blank rows stay blank.

## Cost and elapsed time

| Work | Recorded calls | Input tokens | Output tokens | Estimated USD using saved prices |
|---|---:|---:|---:|---:|
| Worker, including rewrites | 77 | 130,248 | 136,258 | 0.081154 |
| Verifier, including rewrites | 77 | 100,730 | 114,519 | 1.346650 |
| Grader | 77 | 97,054 | 110,788 | 2.603976 |
| Sonnet planted set | 80 | 99,455 | 99,394 | 1.192850 |
| Full archive | 311 | 427,487 | 460,959 | 5.224630 |
| Separate Sol planted set | 80 | 54,690 | 97,776 | 1.087140 |

The workflow alone cost $1.4278038 by the saved price schedule. That is $0.02380 per attempted and completed workflow, including holds, and $0.03104 per automatic pass. The grading and planted sets are research costs. Usage records support these estimates. Provider invoices, hidden transport retries and unreturned calls are unverified. None of the three rescored runs contains a recorded run error.

Worker and verifier calls summed to 1,212.92 seconds, or 20.22 seconds per product. The full archive clock spans 469.33 seconds including grading and planted cases with concurrency. Neither figure measures a serial business workflow. For the 80 planted calls Sonnet recorded median 6.84 s and p95 9.66 s, Sol 14.89 s and 17.24 s. These are client call durations with different providers and times. We lack first-token, power, memory and independent throughput measurements.

## How to check the numbers

The full engineering project kept the three original archives separate and reproduced their reports byte for byte. This copy includes the controlled outcomes, first drafts, rewrites, and per-verifier checks. The [export check](../README.md#check-the-evidence) recounts the recorded comparisons without access to the source repositories or a model.
