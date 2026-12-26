# Local model comparison

This study changes one model role at a time. It uses fictional data, a single Mac, and the first response to each request. It does not change any app, send a message or replace the installed Recall engine. The original listings study and the later comparisons keep separate records.

## Cases and scores

| Task | Cases | What counts |
| --- | --- | --- |
| Listings | 20 originals and 20 edits | Accept the archived original and flag the specific changed fact in its counterpart. Repeat the count without the four disputed originals. |
| Guide Checker | 32 image pairs | Compare the visual finding, then the action under the original strict rule. Apply the saved control and file checks to the same reply as a separate analysis. |
| Returns Desk | 40 practice messages and the same 40 saved drafts | Score the independent reader and the complete decision separately. Keep the 34 undisputed tickets primary and six disputed tickets visible. |
| Returns Desk variations | 64 messages from eight situations | Compare risk and tone changes separately in each language. Use one risk call per message. This extra test covers no draft. |
| Recall | 40 previously used questions | Select the right action and exact sources using the full archived search results and the date. Six single-source answers appear only in history. Five questions have no answer. |

The 256 requests for a full model consist of 40 listings, 32 image-pair requests, 80 standard Returns Desk calls, 64 additional risk calls, and 40 Recall calls. The listing inputs came from the original study. I ran Qwen4 on those inputs in a follow-up and reused those answers in this comparison. The four setup checks never enter the comparison. No model receives a case key. The generation script reads only the sealed request files. Hash checks tie each request to a receipt before a reply receives credit.

## Evidence

I matched 40 listings to the [original study](../evidence/synthetic-study-v1.json) and checked the saved cases before scoring. The original study covers 80 listings. The matched comparison uses 20 pairs with one altered fact each.

The Returns Desk writer stays Qwen3.5. Its unchanged proposal goes through the original deterministic checks, a separate risk read and a sentence review. The original draft ratings came from an AI assistant. Passing the wording check means eligible for review. No draft was sent to a customer. Every failed decision goes to a person operationally and counts as incomplete in the accuracy score.

The 64-message variation test compares the independent risk reader alone. For context, the offline report shows the original writer and completed workflow from those same 64 records. The whole workflow changed the route on seven of 32 tone pairs. Its risk reader changed the route on two. The two counts answer different questions. The 64 examples had been used before this comparison, so this is an exploratory follow-up.

The Recall test presents the same full list of fictional results to each reader. The exact query and requested date come from the published fixture. The model gets no project validity table or answer key. The score checks the action and cited IDs. Search ranking, answer wording and production reliability are different questions.

## Repeating the evaluation

The scores describe the checkpoints I ran in December 2026. The test is the part I can reuse. When a new model arrives, I keep the old results and follow the same steps.

1. **Preserve the inputs.** Verify the source manifest and both request indexes. Keep the text, images, order, dates, drafts, scoring keys and disputed cases fixed. A new case set needs its own version.
2. **Check compatibility.** Record the full model digest, runtime, precision and chat template under a new model key. Check that the model accepts each required input, including both images for Guide Checker. Verify structured output and the requested reasoning setting. A text model can only cover the text tasks. The current local runner expects Ollama with MLX and NVFP4. Another runtime needs a separate adapter and verification.
3. **Test the setup before scoring.** Use separate practice inputs for any tuning. Reserve one fresh run for each model and configuration. Keep the first answer, including a timeout, invalid output or refusal. Resume only undispatched inputs. Keep changed settings in a separate result.
4. **Compare case by case.** Show which failures disappeared and which new ones appeared. Check the examples where the models agree and both get it wrong. Reapply the same file and policy checks separately. Report elapsed time only for comparable calls.
5. **Keep the evidence.** Archive the model versions, schedules, outputs and scoring code alongside the dated report. Run the offline tests below and reconcile the case export with the scores. Repeated exposure makes these examples useful for regression testing. A broader accuracy claim would need new, unseen cases.

The report shows model tags, abbreviated digests and settings from the recorded requests. The local copy keeps the full identifiers. The report and CSV alone cannot run inference.

## Runtime

The runs used one local model at a time. A response that reached its output limit stayed in the original results.

The original generation settings, including token ceilings, stay fixed within each task. A model that rejects a required option gets a separate compatibility record. Timing includes the call and any model loading it triggers. Clock readings affected by memory pressure, monitor gaps, power or thermal changes, or another computation are excluded. The original Qwen measurements used the runtime's default disk cache. On 23 December I disabled the disk cache in the isolated servers for subsequent runs. Loading and cache behaviour both affect latency. Runs happen on a shared desktop. Model size, architecture, quantization, runtime and training change together.

## Separate formatting check

The first Gemma replies on two tasks sometimes stopped in the middle of the JSON object. The final part of the reply was a long run of whitespace. The first three image and draft reviews each reached their output limit. I kept every first response in its original score.

I added one follow-up after seeing these failures. On all 32 image pairs and all 40 draft reviews, the system message also asks for a compact object and includes the exact response schema. I kept the same schema constraint, image data, instructions about the task, drafts, seed, token budget, scoring rules and order. I reused the original 40 risk decisions. I kept the follow-up receipts separate. The [format check](Gemma-format-check.csv) records the outcomes. The new wording was chosen after seeing failures. These results describe a change to the instructions on known cases. They do not estimate performance on new cases.

## Verify the export

Run `python3 -IB check_export.py .` in this folder. The checker reads the saved interactive report and both CSV files. It does not rerun models or prove the identities of the original providers.
