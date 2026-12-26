# Local model results

December 23, 2026 · Apple M4 Pro · 48 GB

Open [What can an AI on my own Mac get right?](Local-model-comparison.html) in a browser. Pick a job and a measure, then select a case to compare the replies. **How I repeat the test** shows the versions, timing and limits. The report works offline. It contains recorded results and runs no models.

## What I would use

I would use Qwen4 to read saved decisions and identify changes in screenshots. I would keep the file checks and have a person review customer replies.

- **Listings.** All three models caught all 20 edits. Qwen3.5 also flagged four originals. Qwen4 and Gemma passed both checks on all 20 pairs under the archived labels. Removing four different pairs with disputed originals leaves scores of 12, 16 and 16 out of 16. A full score means the expected answers. It does not prove that every claim is true.
- **Guide Checker.** Qwen4 correctly identified the change in 28 of 32 image pairs. All four models missed the eight bad exports from images alone. The saved control and file checks improved Qwen4's action from 20 to 32 correct out of 32.
- **Returns Desk.** On the 34 undisputed tickets, Qwen4 chose the expected risk route 34 times. The full workflow chose it 33 times. It let through 8 of 25 drafts a preliminary AI review had flagged. The earlier reviewer let through 3. No one sent any replies or issued refunds in this test.
- **Recall.** The models had the same fictional search results. Qwen3.5 chose the right action and exact sources on 17 of 40 questions, Gemma on 27 and Qwen4 on 36. The test changes who reads the results. The installed search index stayed the same.

Gemma ran out of output space on 26 image checks and all 40 draft reviews. With no finished review, software held every draft and sent every ticket to a person. Those are automatic holds, not decisions by Gemma. I repeated both sets with instructions to give a compact answer and included the exact output format. Usable responses rose from 6 to 72 out of 72. Gemma then held every draft, including all nine preliminarily rated usable on the 34 undisputed tickets. The new result appears separately because I changed the instructions after seeing the failures.

These are small sets of familiar, fictional cases. They show how these versions handled those cases. They cannot predict an error rate for real customers.

## Check the numbers

The [main CSV](Local-model-cases.csv) contains 620 case rows. The [format check](Gemma-format-check.csv) contains 72 follow-up rows. A row can combine two model calls. The [method](Method.md) explains the inputs, scoring and how to repeat the study.

| To reproduce a result | Which columns to use |
| --- | --- |
| Listings | Count `correct` for each model. Filter out `disputed=True` to drop the four disputed pairs. |
| Guide Checker | Use `visual` for the finding, `strict` for the action from images and `guardedCorrect` for the action with saved checks. |
| Returns Desk | Select `project=Returns Desk` and `review=False` for the 34 undisputed tickets. Use `riskCorrect` for the risk reader and `correct` for the full route. Count `badAccepted` among `ratedBad=True` and `goodHeld` among `ratedBad=False`. Check `valid` first. |
| Returns Desk paired reader | The 64 messages per model test the risk reader alone. Keep them separate from the 40 tickets. |
| Recall | Use `correct` for the action and exact source IDs together. `history=True` marks the six answers found only in older records. |

To check the exports locally with Python 3.10 or later, run `python3 -B check_export.py .` from this folder. It compares both files against the report and checks 79 summary counts.

[How the tests worked](Method.md) · [Compare the same tasks with hosted models](../comparison/)
