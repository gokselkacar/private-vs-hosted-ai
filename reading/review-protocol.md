# Independent review of the synthetic listings

The original human labels cover 13 first drafts and only the claims the historical verifier chose. To test for missing claims or mislabeled originals, a reviewer needs the actual text before seeing any model answer. The local packets contain no model output, verdict, product code, answer key, planted edit description or benchmark score.

## Separate the reviewers

A and B each contain one listing for each of the 40 matched products. Packet B contains the opposite version in a different order. Packet C contains all 60 first drafts. Each group needs its own reviewers. Each paired packet balances the four alteration types and the number of originals.

The packets and the private map stay in the engineering workspace. This copy reveals the answers and cannot be used for blind review. A reviewer should receive only one unmarked packet before seeing any model evidence.

## Read the claims first

1. Read the title, bullets, description and all attributes. Write down every independently checkable proposition. Include negative claims. “No coating” is a statement too.
2. Check each proposition against the seller's actual words, numbers and units. Keep a quote, location and source reference. Exact equivalent units count as supported. A plausible addition without support is unsupported. A directly incompatible value is contradicted. If the seller supplied two conflicting values, route the issue to a person.
3. Record uncertainty when the supplier’s wording allows more than one defensible interpretation. Describe what information would settle it. Avoid using unstated product knowledge to decide an ambiguity.
4. Independently check the store rules after the factual check. A fact stated correctly in prose cannot supply a missing structured attribute.
5. Keep the first assessment unchanged. Another sheet or file can record a later resolution, who resolved it by role, the date, the evidence and why the assessment changed. Do not identify the reviewer in the packet or record private information.

For each listing, record the strongest unambiguous concern. Use contradicted before unsupported. If the assessment depends on interpretation, use unclear. Record supported only when all listed facts have support. The CSV records a listing-level finding, not a full inventory of claims. Keep the separate claim inventory if claim coverage will be measured. Elapsed seconds are optional. Keep unreviewed rows blank.

Keep the originals and any revisions separate. The 140 blank response rows prepared for this experiment add no human evidence. A review of these same products is retrospective. A tuned procedure needs a separate test on unfamiliar products.
