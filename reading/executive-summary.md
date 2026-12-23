# Can a store check AI listings on its own Mac?

**Decision brief · 23 December 2026**

**Use the small local model to help reviewers. Keep store rules in code and leave publication with a person.** The local model caught every planted factual change in this small test. It also sent six originals for review. It sometimes checked details from the supplier’s notes that the listing never claimed.

## What we measured

We gave three verifiers the same 40 original listings and 40 altered copies. Twenty edits changed a material or measurement. The other 20 involved store rules. All products were synthetic. The two hosted results came from November recordings. We ran Qwen3.5 4B on one Mac in December.

| Verifier | Changed facts named | Originals flagged | Caught the change and accepted the matching original |
|---|---:|---:|---:|
| Hosted Claude Sonnet 5.5 | 20/20 | 0/40 | 20/20 |
| Hosted GPT-6.2 Sol | 20/20 | 7/40 | 16/20 |
| Local Qwen3.5 4B | 20/20 | 6/40 | 16/20 |

Qwen and Sol challenged **different products**. Sol questioned backpack wording that could be misleading. Qwen flagged drinkware and lamps. On [one lamp](../index.html#cases?id=P073&list=rejected&stage=check&focus=qwen), only the supplier mentioned a USB-C adapter. Qwen reported that the listing had promised one.

Store rules plus each verifier caught all 40 alterations. Qwen alone flagged 26. Median response time across the 80 checks was **21.5 seconds** on the Mac, **6.8 seconds** for recorded Sonnet and **14.9 seconds** for recorded Sol. The models and serving conditions differed. This comparison cannot isolate the effect of moving a model in-house.

## What changes for a business?

**Review time can dominate the bill.** The hosted fee estimates differed by about 11 US cents for 80 checks. Seven two-minute reviews would cost US$7 at US$30 an hour. Those times and wages are assumptions. The local verifier incurred no API fee. Hardware, power and maintenance still count.

**Sending only flags outside can miss problems.** On 60 saved writer drafts, a simulated route reduced hosted verification from 47 checks to 8 after early stops. Two passes that a separate grader questioned still got through. A company should sample accepted work as well as alerts.

**The verifier controls only one step.** A hosted writer already received these synthetic supplier sheets. A fully on-site process also needs local writing, review, storage and logging. We did not test a dedicated GPU deployment. Its costs are estimates.

## Before relying on the system

Only 13 of 60 writer drafts have full human labels for the claims listed by the original verifier. Some labels changed after feedback. No one independently approved every accepted listing. Test unfamiliar products, record review minutes and agree how costly a missed error would be before automating release.

[Open the study](../index.html) · [Change the cost assumptions](../index.html#costs) · [See where data travels](../index.html#flow) · [Read the case study](case-study.md)
