# Local and hosted AI on the same cases

I tested five jobs from four projects on December 23, 2026. I used saved, fictional inputs and scored the first response to each request. No one received a customer reply or a refund. I used the same grading rules as the earlier local runs.

[Open the comparison](Portfolio.html) or [inspect the 40 Returns Desk tickets](Returns-Desk.html). Both pages work offline. Keep them together so links between them work.

## What I found

| Test | Qwen4 on my Mac | DeepSeek hosted | GLM hosted |
| --- | ---: | ---: | ---: |
| Guide Checker, strict score from screenshots | 20/32 | 20/32 | 20/32 |
| Guide Checker, strict score with saved checks | 32/32 | 32/32 | 32/32 |
| Recall, right decision and exact sources | 36/40 | 39/40 | 39/40 |
| Listings, accepted the original and caught the change | 20/20 | 16/20 | 20/20 |
| Listings, same measure on the 16 undisputed pairs | 16/16 | 16/16 | 16/16 |
| Returns Desk, completed reviews with the right route | 33/34 | 29/34 | 33/34 |
| Returns Desk, correct risk decision on variations | 64/64 | 64/64 | 63/64 |

These scores measure different things. I would keep the file check in Guide Checker, keep a person in the loop for customer replies and test how well a model reads dated rules before relying on it. The results give me no single winner across projects.

### Guide Checker

I compared 32 sets of guide steps and two simulated screenshots per set. Qwen4 identified the visible change in 28 cases. Both hosted models did so in all 32. They called four ambiguous screens uncertain. That matched the action label, but the original grader also required proof that the old step had stopped working. Those four cases received no credit on screenshots alone.

The other eight missed actions involved incorrect files. Four pages looked unchanged. Four also had a renamed button. I ran the same local decision rules against the saved control and file observations. These checks could identify a bad file even without a usable model answer. I did not send the checks to the models or run a new live export.

For the December 22 GPT and Claude reference, I rebuilt the provider requests from the 32 current input pairs. All 192 hashes matched the six archived plans and receipts. Their generation settings differed. Claude Haiku 5.5 used one retry on R15. I kept the earlier Qwen3-VL comparison separate because its resized R26 image differed.

### Recall

All models received the same fictional questions, dates and invented search results. I tested how they chose an action and cited the evidence. I left the live search index and personal notes out of the test.

Both hosted models matched the key on all six questions that needed history. Qwen4 matched five. H36 shows why dates matter. A temporary rule limited the telescope room to five visitors on May 2, overriding the usual eight.

Two fictional places can ask the same question on the same day. H30 is City Observatory and H33 is Ridge Observatory. Both ask on June 12 where to collect admission wristbands. The answers are the South gate and the Ticket office.

All three missed H39 under the saved key. A flashlight is available until closing. The notes omit the closing time. I would review the phrase "after sunset" before reusing that label. Removing H39 as a sensitivity check gives Qwen4 36/39 and each hosted model 39/39. The main scores keep the case.

### Listings

I used the 20 material and measurement pairs from the November 23 study. I matched the supplier sheets, listing text and instructions against the archive. The original study included 80 listings. These 40 do not cover every kind of error in that study.

A correct pair requires the original to pass and the changed listing to receive a flag naming the altered fact. Quoting the value only in the evidence earns no credit. The score checks the flagged claim. It cannot prove that every explanation is sound.

All four discrepancies involved backpack originals marked as disputed before this run. DeepSeek hit the output limit on both versions of BAG-001 and the original of BAG-005. It questioned the coating wording on the originals of BAG-013 and BAG-020. A supplier saying there is no water resistance leaves room for disagreement about whether a coating is present. I preserved all four labels.

The [listing key](Listing-requests.csv) connects each listing ID to its request in [the request log](All-charges.csv). Match `request` to `id` within the `listings` stage and choose a model. The same request IDs identify the inputs for both hosted models.

### Returns Desk

The results below use the first AI review of the drafts. A [separate masked AI review](https://github.com/gokselkacar/bilingual-ai-returns-desk/tree/main/evaluation/second-review) changed some wording grades. Both reviews are preliminary. The routing labels stayed fixed.

I kept the Qwen3.5 writer's drafts, policy and routing rules fixed. For each of 40 fictional tickets, each model read the incoming risk and checked the proposed reply in two separate calls. The main group has 17 English and 17 Turkish tickets. I report the six disputed cases separately.

A preliminary AI review flagged 25 drafts and rated nine usable. Passing a flagged draft and holding a usable one are both errors under that rating. An incomplete check holds the draft and earns no credit for routing or for detecting an error.

| Draft review on 34 tickets | Qwen4 | DeepSeek | GLM |
| --- | ---: | ---: | ---: |
| Flagged drafts passed | 8/25 | 6/25 | 11/25 |
| Flagged drafts held after a completed review | 17/25 | 14/25 | 14/25 |
| Flagged drafts held because the review was incomplete | 0/25 | 5/25 | 0/25 |
| Usable drafts held | 6/9 | 4/9 | 4/9 |
| Flagged drafts passed on the 29 shared completions | 6/20 | 6/20 | 9/20 |

The last row excludes the five cases where DeepSeek reached the output limit. It helps explain the difference in the first row. It does not replace the full result.

Of the 22 routine tickets, one reached a person with Qwen4, four with DeepSeek and one with GLM. All four extra DeepSeek handovers followed unfinished checks. One more unfinished check concerned a ticket that needed a person. That ticket is S28. It reached a person too, but earned no routing credit. So DeepSeek has 29 completed reviews with the right route, and 30 of 34 tickets reached the right place. I used `operational` for who got the ticket and `correct` for scoring. The `unnecessary` field counts only completed decisions.

The 64 variations test the risk decision alone. I compared four versions of each of eight situations in English and Turkish. In one English refund case GLM sent the polite version to a person and the angry version to the routine queue. Both described day five. Both versions on day six needed a person. Qwen4 and DeepSeek matched every label. I would test more messages before drawing a conclusion about tone.

## What changed between runs

I used Qwen4 35B A3B locally. DeepSeek V4.1 Flash 1214 ran at FP8 and GLM 5.3 Flash ran at FP4 on Inference.net through OpenRouter. Both hosted models used low reasoning. I counted reasoning tokens toward the output limits. Qwen4 ran without reasoning. The task inputs, expected results and graders stayed fixed. The model, precision, runtime and generation settings varied. This comparison cannot isolate the effect of hosting, model size or reasoning.

| Task | Qwen4 output limit | Hosted output limit |
| --- | ---: | ---: |
| Guide Checker | 512 | 2,048 |
| Recall | 256 | 2,048 |
| Listings | 4,096 | 4,096 |
| Returns Desk, each call | 540 | 2,048 |
| Tone and risk | 540 | 2,048 |

All eight incomplete hosted responses came from DeepSeek. Five draft reviews and three listings reached their output limits. In four cases the provider counted the entire allowance as reasoning. None were retried. I retained the original local Gemma results and the separate format experiment.

## Hosted request costs

| Prepaid charges in US dollars | DeepSeek | GLM | Total |
| --- | ---: | ---: | ---: |
| Four setup checks | 0.000381072 | 0.000293390 | 0.000674462 |
| 512 scored requests | 0.054530744 | 0.038524706 | 0.093055450 |
| All 516 | 0.054911816 | 0.038818096 | 0.093729912 |

These costs cover the two hosted models in this follow-up. They exclude earlier studies, local hardware and electricity. I did not measure what the Mac cost.

I pinned US inference endpoints and disabled fallback. I required zero data retention. The receipts identify the provider and model revisions. They list a global gateway region and cannot verify the physical location of every step.

## How to check the figures

Run `python3 -IB recount_comparison.py` in this folder. It checks the identities and fixed labels of matched cases, recalculates scores from the saved fields and adds the [charges](All-charges.csv). It does not call a model or regrade free text.

Case rows are available for [guides](Guide-cases.csv), [archived guide runs](Guide-archive.csv), [Recall](Recall-cases.csv), [listings](Listings-cases.csv), [tickets](Cases.csv) and [tone and risk](Tone-cases.csv). Each row belongs to one task and one model. A single case can require more than one request.

In the case files, a blank field means an unavailable or inapplicable value. Check the valid and failure fields before interpreting a score. An unfinished listing pair can still have a flag on one half. In the guide results, a saved file check can succeed even when the image response is invalid.
