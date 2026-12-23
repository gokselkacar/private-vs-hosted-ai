"""Recount raw evidence with the standard library. No import from the study or viewer.

Run after study.report. Partial exports can be checked during development. The
--complete switch also requires the planned 140 primary attempts, no spare
attempts and an accounting for every missing repeat.
"""

import argparse
from collections import Counter, defaultdict
from datetime import datetime
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import sqlite3
from statistics import median

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
STATE = ROOT / "state"
BUNDLE = STATE / "inputs-v1"
SOURCE = HERE / "source"
ARTIFACT = "7f3251fa6878a78a606bcb3c074283306e5ad2ea411a7774a9dd98a4bc7f2d13"
CONFIG = "5625d2ba137bb287ba982cdbd70092882ae566bf9480a91a10d60f6cf0edc16d"
SCHEDULE = "4b71fee05119ce5d937c0795e623910318f8dc1f5849fc9fc98c65c72dfbc919"


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def read(p):
    return json.loads(p.read_text())


def lines(p):
    return list(map(json.loads, p.read_text().splitlines()))


def hexd(s):
    if isinstance(s, Path):
        return sha256(s.read_bytes()).hexdigest()
    if isinstance(s, str):
        return sha256(s.encode()).hexdigest()
    return hexd(
        json.dumps(
            s,
            ensure_ascii=False,
            sort_keys=True,
            separators=(",", ":"),
            allow_nan=False,
        )
    )


def near(a, b, atol=1e-9):
    return (
        (a == b) if None in (a, b) else math.isclose(a, b, abs_tol=atol, rel_tol=1e-10)
    )


def verify_ratio(f, votes):
    n = len(votes)
    hits = sum(votes)
    require((f["count"], f["total"]) == (hits, n), ("ratio", f, hits, n))
    if not n:
        require(f["interval"] is None, "Empty interval")
        return
    # Wilson endpoints solve the inverted two-sided score test.
    a, b = f["interval"]
    require(
        0 <= a <= hits / n + 1e-12 and hits / n <= b + 1e-12 and b <= 1,
        "Interval ordering",
    )
    for endpoint in a, b:
        require(
            near(
                (hits - n * endpoint) ** 2,
                3.841458820694124 * n * endpoint * (1 - endpoint),
                1e-7,
            ),
            "Interval endpoint",
        )


def verify_inputs(d):
    idx = read(BUNDLE / "index.json")
    cfg = read(ROOT / "experiments/local-v1.json")
    require(
        hexd(cfg_path := ROOT / "experiments/local-v1.json")
        == CONFIG
        == d["provenance"]["config"],
        str(cfg_path),
    )
    require(
        hexd(BUNDLE / "index.json") == SCHEDULE == d["provenance"]["schedule"],
        "Schedule changed",
    )
    protocol = d["protocol"]
    require(
        hexd(BUNDLE / "system.txt")
        == hexd(protocol["prompt"])
        == idx["system"]
        == hexd(SOURCE / "prompts/verifier.md"),
        "Prompt mismatch",
    )
    require(
        read(BUNDLE / "schema.json") == protocol["schema"]
        and hexd(BUNDLE / "schema.json") == idx["schema"],
        "Schema mismatch",
    )
    mapping = read(HERE / "case-map.json")
    require(
        mapping == protocol["messageDigests"]
        and len(mapping) == len(set(mapping.values())) == 140,
        "Message identities",
    )
    for key, h in mapping.items():
        c = d["cases"][key]
        s = read(SOURCE / "data/suppliers" / (c["sheet"] + ".json"))
        require(d["sheets"][c["sheet"]] == s, ("supplier", key))
        input_text = (
            "Supplier sheet:\n"
            + json.dumps(s, indent=2)
            + "\n\nListing to check:\n"
            + json.dumps(c["listing"], indent=2)
        )
        require(
            hexd(input_text) == h == hexd(BUNDLE / "messages" / (h + ".txt")),
            ("message", key),
        )
    rounds = defaultdict(list)
    requests = {}
    for t in idx["tasks"]:
        h = t["message"]
        text = (BUNDLE / "messages" / (h + ".txt")).read_text()
        require(hexd(text) == h, "Prompt digest")
        rounds[t["round"]].append(h)
        request = {
            "model": "qwen3.5:4b",
            "messages": [
                {"role": "system", "content": protocol["prompt"]},
                {"role": "user", "content": text},
            ],
            "format": protocol["schema"],
            "options": cfg["options"],
            "think": False,
            "stream": False,
            "keep_alive": "3m",
        }
        requests[h] = hexd(request)
    repeats = {mapping[k] for k in protocol["repeatIds"]}
    require(
        len(rounds[0]) == len(set(rounds[0])) == 4
        and set(rounds[0]).isdisjoint(rounds[1]),
        "Smoke must be separate",
    )
    require(
        len(rounds[1]) == 140 and set(mapping.values()) == set(rounds[1]),
        "Primary schedule",
    )
    require(
        len(repeats) == len(rounds[2]) == len(rounds[3]) == 12
        and repeats == set(rounds[2]) == set(rounds[3]),
        "Repeat schedule",
    )
    return idx["tasks"], requests, {v: k for k, v in mapping.items()}, cfg


def verify_log(body, logs, plan_fp):
    b = body["block"]
    require(re.fullmatch("[0-9]+", b), "Unrecognized block")
    if b not in logs:
        logs[b] = (
            read(STATE / "logs" / (b + ".json")),
            lines(STATE / "logs" / (b + ".jsonl")),
        )
    meta, stream = logs[b]
    require(
        meta["plan"] == plan_fp and meta["runtime"]["artifact"] == ARTIFACT,
        "Runtime plan mismatch",
    )
    m = body["timing"]
    base = meta["baseline"][0]
    sample = stream[m["first"] : m["last"] + 1]
    require(len(sample) >= 2 and m["log"] == b + ".jsonl", "Telemetry range")
    require(
        m["gpu_pct_samples"] == [s["gpu_pct"] for s in sample if "gpu_pct" in s],
        "GPU readings",
    )
    require(
        m["peak_rss_mib"] == max(s.get("server_rss_mib", 0) for s in sample),
        "RSS readings",
    )
    require(m["valid"] == (not m["invalid_reasons"]), "Timing reason missing")
    if not m["valid"]:
        return
    cpu = []
    for x, y in zip(sample, sample[1:]):
        require(0 < y["tick"] - x["tick"] <= 8, "Sampling gap")
        diffs = [(q - p) % 4294967296 for p, q in zip(x["cpu_ticks"], y["cpu_ticks"])]
        if sum(diffs):
            cpu.append(100 * (sum(diffs) - diffs[2]) / sum(diffs))
    require(len(cpu) < 2 or median(cpu) <= 80, "CPU busy")
    for s in sample:
        require(
            s["notes"] == base["notes"] and s["ac"] and not s["thermal_warning"],
            "Coordination or power",
        )
        require(
            not s["nonlocal_tcp"] and s["other_runner_cpu_pct"] <= 15, "Other activity"
        )
        require(
            s["pressure_free_pct"] >= 28
            and s["swapouts"] <= base["swapouts"] + 2048
            and s["swap_mib"] <= base["swap_mib"] + 32,
            "Memory activity",
        )
    require(
        sample[-1]["tick"] - sample[0]["tick"] + 0.01 >= body["wall_seconds"],
        "Clock coverage",
    )


def verify_ledger(d, complete):
    tasks, requests, lookup, cfg = verify_inputs(d)
    db = sqlite3.connect((STATE / "pilot.sqlite3").as_uri() + "?mode=ro", uri=True)
    db.row_factory = sqlite3.Row
    try:
        require(
            db.execute("pragma integrity_check").fetchone()[0] == "ok",
            "Database integrity",
        )
        require(
            not db.execute("pragma foreign_key_check").fetchall(),
            "Orphaned observations",
        )
        require(
            db.execute("select sum(allowance_microusd) from dispatch").fetchone()[0]
            == 0,
            "No credit allowed",
        )
        plans = {}
        for row in db.execute("select * from plan"):
            spec = json.loads(row["configuration"])
            require(
                row["fingerprint"] == hexd(spec)
                and spec["config"] == cfg
                and spec["input_digest"] == SCHEDULE,
                "Changed configuration",
            )
            plans[row["key"]] = row["fingerprint"]
        entries = [
            dict(r)
            for r in db.execute(
                "SELECT id,job,plan,message,round,reserved_at,status,ended_at,body FROM dispatch LEFT JOIN outcome USING(id) ORDER BY id"
            )
        ]
    finally:
        db.close()
    seen = {}
    logs = {}
    require(4 <= len(entries) <= 168, "Reserved attempts")
    for ix, e in enumerate(entries, 1):
        require(ix == e["id"] and e["job"] not in seen, "Unexpected record")
        seen[e["job"]] = ix
        e["status"] = e["status"] or "interrupted_unknown"
        e["body"] = json.loads(e["body"] or "{}")
        h = e["message"]
        if e["round"] == 4:
            parent = int(e["job"].removeprefix("timing-for-"))
            require(0 < parent < ix, "Timing replacement order")
            old = entries[parent - 1]
            require(
                old["message"] == h
                and old["round"] != 0
                and old["status"] == "ok"
                and not old["body"]["timing"]["valid"],
                "Unjustified retiming",
            )
        else:
            index = int(e["job"].removeprefix("v1-"))
            require(
                1 <= index <= 168
                and tasks[index - 1] == {"message": h, "round": e["round"]},
                "Not scheduled",
            )
        if e["status"] == "interrupted_unknown":
            continue
        b = e["body"]
        require(b["request_sha256"] == requests[h], "Actual payload digest")
        verify_log(b, logs, plans[e["plan"]])
        if e["status"] == "ok":
            raw = b["raw"]
            require(
                raw["done"] is True
                and raw["done_reason"] == "stop"
                and raw["model"] == cfg["model"],
                "Unverified stop",
            )
            require(
                b["resident"]["digest"].split(":")[-1] == ARTIFACT
                and b["resident"]["context_length"] == 8192,
                "Model identity",
            )
            require(
                not raw["message"].get("thinking")
                and raw["prompt_eval_count"] <= 4096
                and raw["eval_count"] <= 4096,
                "Token settings",
            )
    require(hexd(entries) == d["provenance"]["recordDigest"], "Export is out of date")
    p = d["pilot"]
    rounds = Counter(r["round"] for r in entries)
    require(
        (len(entries), rounds[1], rounds[4], rounds[2] + rounds[3])
        == (p["attempts"], p["first"], p["replacement"], p["follow"]),
        "Attempt accounting",
    )
    if complete:
        require(
            len(entries) == 168
            and rounds[1] == 140
            and rounds[0] == 4
            and rounds[4] == 24 - p["follow"],
            "Pilot incomplete",
        )
    require(Counter(r["status"] for r in entries) == p["status"], "Status count")
    require(
        [r["id"] for r in entries if not r["body"].get("timing", {}).get("valid")]
        == p["invalid"],
        "Excluded timings",
    )
    require(
        near(
            p["allSeconds"],
            math.fsum(e["body"].get("wall_seconds", 0) for e in entries),
        ),
        "Time sum",
    )
    for k, key in [("input", "prompt_eval_count"), ("output", "eval_count")]:
        require(
            sum(e["body"].get("raw", {}).get(key, 0) for e in entries) == p[k],
            "Token sum",
        )
    visible = {}
    for k, case in d["cases"].items():
        displayed = (
            [case["results"]["qwen"]] if "qwen" in case["results"] else []
        ) + d["repeats"].get(k, [])
        for obs in displayed:
            for attempt in obs["attempts"]:
                visible[attempt["attempt"]] = (k, obs, attempt)
    for obs in d["smoke"]:
        a = obs["attempts"][0]
        visible[a["attempt"]] = (None, obs, a)
    require(len(visible) == len(entries), "Missing record on screen")
    blocks = defaultdict(list)
    for e in entries:
        k, o, m = visible[e["id"]]
        b = e["body"]
        require(
            lookup.get(e["message"]) == k
            and e["status"] == m["status"]
            and e["round"] == m["round"],
            "Wrong case joined",
        )
        require(
            b.get("timing", {}).get("valid", False) == m["valid"]
            and b.get("wall_seconds") == m["wall"],
            "Clock disagreement",
        )
        if e["round"] == 4:
            continue
        require(
            e["status"] == o["status"] and o["attempts"][0]["attempt"] == e["id"],
            "Original attempt replaced",
        )
        if e["round"] == 1:
            blocks[b.get("block")].append(e)
        if e["status"] == "ok":
            claims = json.loads(b["raw"]["message"]["content"])["claims"]
            require(
                claims
                and claims == o["claims"]
                and o["passed"] == all(c["verdict"] == "supported" for c in claims),
                "Quality mismatch",
            )
            require(
                o["input"] == b["raw"].get("prompt_eval_count")
                and o["output"] == b["raw"].get("eval_count"),
                "Usage mismatch",
            )
        else:
            require(o["passed"] is None and not o["claims"], "Failure hidden")
        usable = [a for a in o["attempts"] if a["valid"] and a["status"] == "ok"]
        require(
            o["seconds"] == (usable[0]["wall"] if usable else None),
            "Invalid timing made it into summary",
        )
    valid = [
        block
        for key, block in blocks.items()
        if key and all(e["body"]["timing"]["valid"] for e in block)
    ]
    total = sum(
        round(
            (
                datetime.fromisoformat(b[-1]["ended_at"])
                - datetime.fromisoformat(b[0]["body"]["started"])
            ).total_seconds(),
            4,
        )
        for b in valid
    )
    resolved = sum(e["status"] == "ok" for block in valid for e in block)
    require(
        near(total, p["throughputSeconds"])
        and resolved == p["throughputN"]
        and near(
            p["perHour"], 3600 * resolved / total if total and resolved >= 2 else None
        ),
        "Throughput count",
    )
    return entries


def check_hosted(d):
    root = SOURCE / "runs"
    for key, model in [("archive", "sonnet"), ("control", "sol")]:
        for r in lines(root / d["provenance"][key] / "planted.jsonl"):
            c = d["cases"][r["planted_id"]]
            require(
                (c["sheet"], c["fault"], c["listing"], c["rules"])
                == (r["sheet_id"], r["error"], r["listing"], r["rule_problems"]),
                "Planted source",
            )
            o = c["results"][model]
            require(
                o["claims"] == r["verifier_claims"]
                and o["passed"] == r["verifier_passed"],
                "Historical verdict",
            )
            stats = r["verifier_usage"]
            require(
                [o["seconds"], o["fee"], o["input"], o["output"]]
                == [
                    stats[k]
                    for k in ("seconds", "cost_usd", "input_tokens", "output_tokens")
                ],
                "Historical costs and times",
            )
    for r in lines(root / d["provenance"]["archive"] / "listings.jsonl"):
        for k, stage in [(r["sheet_id"], "draft"), (r["sheet_id"] + "-R", "retry")]:
            if r[stage] is None:
                continue
            c = d["cases"][k]
            require(
                c["listing"] == r[stage]["listing"]
                and c["rules"] == r[stage]["rule_problems"],
                "Draft source",
            )
            require(
                c["results"]["sonnet"]["claims"] == r[stage]["verifier_claims"],
                "Draft verifier source",
            )
            require(
                c["workflow"]["route"] == r["route"]
                and c["workflow"]["invented"] == r[stage]["grade"]["invented"],
                "Worker route",
            )


def target(c, o):
    fault = c["fault"]
    if not fault or fault["type"] not in ("invented_material", "wrong_size"):
        return None
    found = []
    for ix, claim in enumerate(o["claims"]):
        if claim["verdict"] == "supported":
            continue
        words = re.findall(
            r"[a-z]+|\d+(?:\.\d+)?", claim["claim"].lower().replace(",", "")
        )
        if fault["type"] == "invented_material":
            ok = bool(
                set(words)
                & set(fault["detail"].split())
                & {"bamboo", "leather", "walnut"}
            )
        else:
            n, u = fault["detail"].lower().split()[-2:]
            units = {
                "ml": {"ml", "millilitre", "millilitres", "milliliter", "milliliters"},
                "l": {"l", "litre", "litres", "liter", "liters"},
                "lm": {"lm", "lumens", "lumen"},
            }
            ok = any(
                x.split(".")[0] == n and float(x) == int(n) and y in units[u]
                for x, y in zip(words, words[1:])
            )
        if ok:
            found.append(ix)
    return found


def verify_metrics(d):
    cases = list(d["cases"].values())
    for model, score in d["scores"].items():
        for arm, groups in [
            ("planted", ("altered", "original")),
            ("drafts", ("draft",)),
        ]:
            perf = score[arm]
            checks = [
                c["results"][model]
                for c in cases
                if c["kind"] in groups and model in c["results"]
            ]
            done = [o for o in checks if o["passed"] is not None]
            times = sorted(o["seconds"] for o in done if o["seconds"] is not None)
            require(
                [len(checks), len(done), len(checks) - len(done), len(times)]
                == [perf[k] for k in ("attempted", "ok", "failed", "timed")],
                "Reliability",
            )
            require(
                perf["p50"] == (median(times) if times else None)
                and perf["p95"] == (times[-(len(times) // 20 + 1)] if times else None),
                "Latency quantiles",
            )
            price = math.fsum(o["fee"] for o in checks)
            require(
                near(perf["fees"], price if checks else None)
                and near(perf["perAttempt"], price / len(checks) if checks else None)
                and near(perf["perCompleted"], price / len(done) if done else None),
                "Fee denominators",
            )
            require(
                perf["perIndependentlyAccepted"] is None,
                "Independent denominator unknown",
            )
        for mode in ("combined", "plain"):
            s = score[mode]
            rows = []
            for c in cases:
                if c["kind"] == "retry" or (
                    model != "rules" and model not in c["results"]
                ):
                    continue
                o = c["results"].get(model)
                if o:
                    require(
                        o["matches"] == target(c, o),
                        ("Target mismatch", c["id"], model),
                    )
                passed = not c["rules"] if o is None else o["passed"]
                if passed is True and mode == "combined" and c["rules"]:
                    passed = False
                rows.append((c, passed, bool(o and o["matches"])))
            originals = {
                c["sheet"]: passed for c, passed, _ in rows if c["kind"] == "original"
            }
            changes = [
                (c, passed, match)
                for c, passed, match in rows
                if c["kind"] == "altered"
            ]
            facts = [
                (c, match)
                for c, _, match in changes
                if c["fault"]["type"] in ("wrong_size", "invented_material")
            ]
            drafts = [(c, passed) for c, passed, _ in rows if c["kind"] == "draft"]
            verify_ratio(s["originalPass"], [v is True for v in originals.values()])
            verify_ratio(s["originalFlag"], [v is False for v in originals.values()])
            verify_ratio(s["alteredFlag"], [v is False for _, v, _ in changes])
            verify_ratio(
                s["pairAny"],
                [
                    originals[c["sheet"]] is True and v is False
                    for c, v, _ in changes
                    if c["sheet"] in originals
                ],
            )
            verify_ratio(
                s["factPair"],
                [
                    originals[c["sheet"]] is True and match
                    for c, match in facts
                    if c["sheet"] in originals
                ],
            )
            verify_ratio(s["factMatch"], [match for _, match in facts])
            verify_ratio(s["draftPass"], [v is True for c, v in drafts])
            verify_ratio(s["draftFlag"], [v is False for c, v in drafts])
            require(
                s["draftGraderFlagPassed"]
                == sum(v is True and c["workflow"]["invented"] > 0 for c, v in drafts),
                "Draft grade",
            )
            for fault, val in s["matrix"].items():
                verify_ratio(
                    val,
                    [v is False for c, v, _ in changes if c["fault"]["type"] == fault],
                )


def recount_reply(o, key):
    ok = o["status"] == "ok"
    claims = o["claims"]
    require(isinstance(claims, list) and bool(claims) == ok, ("Reply status", key))
    for row in claims:
        require(
            set(row) == {"claim", "verdict", "evidence", "location"}
            and all(isinstance(v, str) and v.strip() for v in row.values())
            and row["verdict"] in {"supported", "contradicted", "not_supported"},
            ("Claim format", key),
        )
    verdict = all(c["verdict"] == "supported" for c in claims) if ok else None
    require(o["passed"] is verdict, ("Claim decision", key))


def verify_export(d, complete):
    """Recompute the public metrics without access to private raw evidence."""
    require(d["schema"] == 1, "Unsupported export")
    require(
        d["provenance"]["config"] == CONFIG
        and d["provenance"]["schedule"] == SCHEDULE
        and hexd(d["protocol"])
        == "ab1bce552292e060feb55e2925d6bd1f7cf0634fc8f76d7ddffeb912164ad20a",
        "Version 1 experiment changed",
    )
    cases = d["cases"]
    definition = {
        k: [
            c["sheet"],
            c["kind"],
            c["fault"],
            c["rules"],
            c.get("workflow", {}).get("invented"),
        ]
        for k, c in cases.items()
    }
    require(
        hexd(definition)
        == "6dc979a8ff92c9b0ddcd6457265f77e86b7eac6165873eae704aa43eae26c5bf",
        "Case labels or rules changed",
    )
    messages = d["protocol"]["messageDigests"]
    require(set(d["scores"]) == {"qwen", "sonnet", "sol", "rules"}, "Missing system")
    require(set(d["sheets"]) == {c["sheet"] for c in cases.values()}, "Supplier set")
    local = [(o, 0, "smoke") for o in d["smoke"]]
    for key, c in cases.items():
        require(key == c["id"], ("Wrong case id", key))
        if c["kind"] != "retry":
            msg = (
                "Supplier sheet:\n"
                + json.dumps(d["sheets"][c["sheet"]], indent=2)
                + "\n\nListing to check:\n"
                + json.dumps(c["listing"], indent=2)
            )
            require(hexd(msg) == messages[key], ("Exported input changed", key))
        expected = {"sonnet"}
        if c["kind"] in ("original", "altered"):
            expected.add("sol")
        if c["kind"] != "retry" and (complete or "qwen" in c["results"]):
            expected.add("qwen")
        require(set(c["results"]) == expected, ("Coverage", key))
        for model, o in c["results"].items():
            if model == "qwen":
                local.append((o, 1, key))
            else:
                recount_reply(o, key)
                fee = (2 * o["input"] + 10 * o["output"]) / 1e6
                require(
                    o["status"] == "ok" and near(o["fee"], fee),
                    ("Saved pricing", key, model),
                )
    for key, seq in d["repeats"].items():
        require(
            key in d["protocol"]["repeatIds"] and 1 <= len(seq) <= 2,
            ("Repeat population", key),
        )
        local.extend((r, i, key) for i, r in enumerate(seq, 2))
    ledger = []
    for o, rnd, key in local:
        recount_reply(o, key)
        attempts = o["attempts"]
        a = attempts[0]
        require(
            a["round"] == rnd and o["fee"] == 0 and a["status"] == o["status"],
            ("Attempt type", key),
        )
        require(
            all(o[k] == a[k] for k in ("input", "output"))
            and o["measured"] == a["wall"],
            ("First attempt changed", key),
        )
        for prior, new in zip(attempts, attempts[1:]):
            require(
                prior["attempt"] < new["attempt"]
                and new["round"] == 4
                and prior["status"] == "ok"
                and not prior["valid"],
                ("Extra measurement", key),
            )
        valid = next((m for m in attempts if m["valid"] and m["status"] == "ok"), None)
        origin = (
            "excluded" if valid is None else "original" if valid == a else "replacement"
        )
        require(
            o["timeNote"] == origin
            and o["seconds"] == (valid["wall"] if valid else None),
            ("Timing selection", key),
        )
        ledger.extend(attempts)
    p = d["pilot"]
    ledger.sort(key=lambda a: a["attempt"])
    require(
        [r["attempt"] for r in ledger] == list(range(1, p["attempts"] + 1)),
        "Duplicate or missing dispatch",
    )
    require(
        Counter(r["status"] for r in ledger) == Counter(p["status"]), "Overall statuses"
    )
    require(
        [r["attempt"] for r in ledger if not r["valid"]] == p["invalid"],
        "Timing exclusions",
    )
    rounds = Counter(r["round"] for r in ledger)
    require(
        (rounds[1], rounds[2] + rounds[3], rounds[4])
        == (p["first"], p["follow"], p["replacement"]),
        "Round counts",
    )
    for field in ("input", "output"):
        require(
            sum(r[field] or 0 for r in ledger) == p[field], ("Token accounting", field)
        )
    require(
        near(math.fsum(r["wall"] or 0 for r in ledger), p["allSeconds"]),
        "Recorded request time",
    )
    require(len(ledger) <= 168, "Dispatch ceiling")
    if complete:
        require(
            len(ledger) == 168 and rounds[1] == 140 and rounds[0] == 4,
            "Incomplete local export",
        )
    verify_metrics(d)


def print_export(d):
    print("Recounted 140 fixed messages. All 168 local attempts accounted for.")
    print(
        "model            identified       pairs     originals flagged     altered flagged (with rules)"
    )
    for name in ("sonnet", "sol", "qwen"):
        score = d["scores"][name]["combined"]
        values = [
            str(score[k]["count"]) + "/" + str(score[k]["total"])
            for k in ("factMatch", "factPair", "originalFlag", "alteredFlag")
        ]
        print(f"{name:15}{values[0]:>10}{values[1]:>14}{values[2]:>22}{values[3]:>22}")
    print("Flag labels on named factual edits. Each listing contributes once.")
    for name in ("sonnet", "sol", "qwen"):
        for fault in ("invented_material", "wrong_size"):
            labels = defaultdict(list)
            for key, row in d["cases"].items():
                if not row["fault"] or row["fault"]["type"] != fault:
                    continue
                result = row["results"][name]
                tags = {result["claims"][i]["verdict"] for i in result["matches"]}
                label = " + ".join(sorted(tags)) if tags else "no match"
                labels[label].append(key)
            for label, keys in sorted(labels.items()):
                print(name, fault, label, len(keys), ", ".join(sorted(keys)))
    print(
        "This checks the exported inputs and arithmetic. Only the full local audit uses raw replies, receipts and monitor samples."
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--complete", action="store_true")
    ap.add_argument(
        "--export",
        type=Path,
        help="Recount a completed offline viewer export without raw logs",
    )
    args = ap.parse_args()
    if args.export:
        d = read(args.export)
        verify_export(d, True)
        print_export(d)
        return
    complete = args.complete
    d = read(STATE / "review.json")
    entries = verify_ledger(d, complete)
    check_hosted(d)
    verify_export(d, complete)
    print(
        "Independent checks passed.",
        len(entries),
        "local dispatches.",
        len(d["cases"]),
        "listings.",
    )
    print(
        "Source, message and raw output joins, status, timings, costs, targets, Wilson bounds and pairs verified."
    )
    if not complete:
        print("Development pass only. Use --complete for the final result.")


if __name__ == "__main__":
    main()
