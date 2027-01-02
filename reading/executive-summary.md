# Can a store check AI-written product listings on its own Mac?

**Decision brief · 23 December 2026**

**I'd use the local model to help reviewers. Keep store rules in code and let a person decide what goes live.** In this small test, the model spotted every planted change to a material or measurement. It also flagged six originals, sometimes mistaking supplier notes for promises to shoppers.

## What I measured

Three models checked the same 40 original listings for fictional products and 40 altered copies against supplier sheets. Twenty copies added a material or changed a measurement. The other 20 used banned wording or dropped a required field. I used November recordings for the two hosted verifiers and ran Qwen3.5 4B on one Mac in December.

| Verifier | Changed facts named | Originals flagged | Caught the change and accepted the matching original |
|---|---:|---:|---:|
| Hosted Claude Sonnet 5.5 | 20/20 | 0/40 | 20/20 |
| Hosted GPT-6.2 Sol | 20/20 | 7/40 | 16/20 |
| Local Qwen3.5 4B | 20/20 | 6/40 | 16/20 |

**Qwen and Sol flagged different originals.** Sol questioned backpack wording that could be misleading. Qwen flagged drinkware and lamps. On [one lamp](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#cases?id=P073&list=rejected&stage=check&focus=qwen), only the supplier mentioned a USB-C adapter. Qwen reported that the listing had promised one.

Sonnet flagged 30 of the 40 altered listings, Sol 31 and Qwen 26. Store rules flagged another 10 for Sonnet, 9 for Sol and 14 for Qwen. Each combination flagged all 40. A flag could concern the wrong claim, as Sol's did on P038 and P048.

Across 80 checks per model, median response times were **21.5 seconds** on the Mac, **6.8 seconds** for recorded Sonnet checks and **14.9 seconds** for recorded Sol checks. Both the models and their setups differed, so I can't isolate the effect of running locally.

## What changes for a business?

**Review time can outweigh fee savings.** For 80 checks, Sol's estimated fee was about 11 US cents below Sonnet's. Sol flagged seven originals that Sonnet passed. At an assumed two minutes each and US$30 an hour, those reviews would cost US$7. Qwen had no provider fee. Hardware, power and maintenance still count.

**Review a sample of drafts that pass, too.** Of 60 saved first drafts, 47 reached verification in my simulation. Sending drafts to Sonnet only when Qwen flagged them or a local request failed cut hosted checks from 47 to 8. Two drafts that a separate AI grader questioned still passed. Neither had human labels.

**Local checking protects only that step.** A hosted writer had already received the fictional supplier sheets. Keeping everything on site also requires local writing, review, storage and logging. I estimated costs for a dedicated graphics processor (GPU) but didn't test that setup.

## Before relying on the system

Only 13 of 60 first drafts have human ratings for every claim Sonnet listed. That review could still miss claims Sonnet overlooked. Some ratings changed after model feedback. No one independently reviewed every listing that passed. Test unfamiliar products, record review minutes and agree how costly a missed error would be before automating release.

[Open the study](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#findings) · [Change the cost assumptions](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#costs) · [See where data travels](https://gokselkacar.github.io/how-i-work/private-vs-hosted/#flow) · [Read the case study](case-study.md)
