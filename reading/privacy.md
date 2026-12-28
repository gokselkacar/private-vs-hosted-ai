# Who can see a listing?

I checked drafts on a Mac, but a hosted writer had already received the fictional supplier sheets. Start by deciding who may see each record and checking the contract.

Open weights let you run a model yourself. If a provider runs it for you, it still receives your requests. Even a private connection that avoids the public internet can lead to a cloud service that processes the data.

![Five deployment paths and what crosses the device boundary](data-paths.svg)

The picture shows five setups. The table below adds a local router and lists the two kinds of private cloud separately.

## Data that moves

All examples are fictional. The writer (called the worker below) drafts the listing. The verifier checks it against the supplier sheet. A router decides where to send each case.

In the new test, each model received instructions for its role and a required answer format. I excluded expected answers, human labels, past verdicts and routing decisions. Outside providers also see account and connection details. A gateway or router can add another recipient.

| Configuration | What leaves this device for inference | Who may handle it |
|---|---|---|
| Local worker, local verifier, local rules | Nothing during intended offline execution. Model acquisition is separate. | Device administrators, authorized local users and any configured logging, backup or endpoint software |
| Local worker, hosted verifier | Complete synthetic sheet including notes, identifiers and units, plus the shopper-facing title, bullets, description and attributes. No worker source map, private problems or grading key. Repeat on a rewrite. | Verifier service and relevant subprocessors |
| Hosted worker, local verifier | Full supplier sheet, category, brand, required fields, format and banned terms. A rewrite sends the findings too, which can quote the listing and supplier. | Worker service and relevant subprocessors. Local checking cannot reverse the disclosure |
| Both hosted | Each service receives the role-specific material above. The coordinator and rule checks stay local. | One or two providers, depending on the selected roles, plus any intermediary |
| Local router, hosted escalation | Nothing for routine cases. Selected cases send exactly the worker brief or verifier payload above. Log the triggering rule and fraction sent. | The selected endpoint sees those cases. Escalated cases may be the most sensitive |
| Managed private endpoint | The same role payload leaves the Mac for a customer-selected network and service. | Cloud service, authorized tenant roles, logging destinations and contracted operators |
| Self-managed cloud GPU | The same role payload reaches the tenant machine. Keep routing, disks, identity and logs under tenant controls. | Tenant operators plus the underlying cloud trust boundary. Dedicated compute does not imply exclusive administrative control |

**Who saw the answer key?** The original external grader received the key and the submitted listing. The writer and verifier didn't receive the key. In future tests, only the scoring process will read it. Sending it to a hosted grader again would require a separate decision. Replaying saved results requires no model requests.

## Provider checks

I had my AI agent check these public policies on 23 December 2026. They don't establish any account's settings, contract exceptions or past retention. Opting out of training still leaves questions about storage, abuse reviews, processing locations and support access.

| Route | What official documentation says | Before a real deployment |
|---|---|---|
| OpenAI API | [API data controls](https://developers.openai.com/api/docs/guides/your-data) describe no training by default, up to 30 days of default abuse logs subject to exceptions and separate Responses state. Approved retention controls have eligibility and safety limitations. [Residency](https://developers.openai.com/api/docs/guides/data-residency) distinguishes storage and processing. The Canada entry lists regional storage but no regional processing. | Request `store: false`, avoid files, tools, background processing and tracing. Check the selected endpoint, model, region, safety exceptions and approved controls. Never promise Canadian inference based on storage alone. |
| Anthropic API | [Commercial training defaults](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training) exclude training unless feedback or sharing changes this. [Standard deletion](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) is within 30 days, with contractual, feature, policy and legal exceptions. [Inference geography](https://platform.claude.com/docs/en/manage-claude/data-residency) can allow global routing. | Verify the actual workspace, model, location, retention agreement and feature eligibility. The historical record alone cannot identify those settings. |
| Paid Gemini API | [Gemini API terms](https://ai.google.dev/gemini-api/terms) distinguish paid and unpaid services. Paid inputs and outputs are excluded from product improvement. Limited safety logging and transient storage in other countries can occur. Unpaid services can involve improvement and human review, subject to regional terms. | Verify billing and regional terms for the exact service. Keep free consumer tools outside sensitive evaluations. Recheck numeric retention separately for the endpoint. |
| Groq hosted open weights | [Groq's trust FAQ](https://trust.groq.com/faq) excludes training for Groq's own purposes. [Data controls](https://console.groq.com/docs/your-data) allow up to 30 days for certain reliability and abuse records unless zero retention is enabled. Batch and related state have separate rules. Retained customer data is described as stored in US Google Cloud buckets. | Verify zero retention on an approved project, synchronous calls only. Do not change a shared organization. Confirm location and any exceptions. US storage does not determine all processing locations. |
| Managed cloud | [AWS PrivateLink for SageMaker](https://docs.aws.amazon.com/sagemaker/latest/dg/interface-vpc-endpoint.html) enables private invocation. [Network isolation](https://docs.aws.amazon.com/sagemaker/latest/dg/mkt-algo-model-internet-free.html) can block container egress while the service still moves artifacts. [Data capture](https://docs.aws.amazon.com/sagemaker/latest/dg/model-monitor-data-capture.html) illustrates storage of requests and outputs. | Check service availability and disable unnecessary capture. Inspect identity policies, object storage, keys, private DNS, egress and support paths. |
| Managed foundation-model service | [Bedrock access boundaries](https://docs.aws.amazon.com/bedrock/latest/userguide/data-protection.html) separate model vendors from the deployment accounts. [Cross-region routing](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html) and [optional invocation logs](https://docs.aws.amazon.com/bedrock/latest/userguide/model-invocation-logging.html) affect where records can go. | Verify the selected model and account terms for training and retention. Constrain allowed destinations. Inspect CloudWatch and S3 policies and expiry. |
| Self-managed compute | Under the [shared responsibility model](https://aws.amazon.com/compliance/shared-responsibility-model/) operating a VM creates additional customer duties. A rental quote alone says nothing about suitability for restricted data. | Patch the OS, drivers and server. Verify artifacts and licensing, use authenticated private access, isolate tenants, encrypt volumes and backups, inspect logs, test deletion, build recovery and rollback, and review operator access. |

## A defensible operating check

1. Inventory fields and recipients, including model gateway, prompt cache, observability vendor, support access, crash reports, screenshots, human review tools and backups. Remove unused fields before a client trial. Confirm what must remain within an office, tenant, province or country.
2. Isolate the model service so it listens only on the Mac itself (loopback). Disable cloud features and give the model no tools. Check for outgoing connections during the initial test. Avoid synced folders. Keep private records separate from minimal operational logs. Restrict local file access. Other permitted processes on the Mac can still reach a service on localhost.
3. For a provider, review its data agreement, subprocessors, training default, feedback exceptions, retention, deletion, processing location and incident process. Verify actual project controls and quotas. Keep credentials out of screenshots, recorded requests, browser bundles and logs. Use scoped credentials only after authorization.
4. Choose a retention duration and owner for raw records and backups before sensitive use. Follow [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) for redaction and restricted access. Re-test controls after model, region, tooling and policy changes.
5. The replay uses saved fictional cases. The site host can receive visitor request metadata. The replay runs without analytics or requests to model providers. I also tested the offline copy with external requests blocked.

This is a technical assessment. The [Canadian privacy authorities' guidance](https://www.priv.gc.ca/en/privacy-topics/technology/artificial-intelligence/gd_principles_ai/) is a useful starting point. For actual business data, have a qualified privacy professional review the applicable jurisdiction, industry, contracts, purpose and safeguards. This synthetic study establishes no compliance certification.
