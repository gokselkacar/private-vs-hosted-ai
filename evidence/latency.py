"""Measure sensitivity to timing replacements and prompt caching. No model or database.

Run the standalone export checker first. This supplemental table never changes
the primary estimate or uses smoke and repeat calls as additional products.
"""

import argparse
from collections import Counter
import json
from pathlib import Path
from statistics import median


def summarize(rows):
    times = sorted(r["wall"] for r in rows)
    out = {
        "n": len(times),
        "p50": median(times) if times else None,
        "p95": times[(95 * len(times) + 99) // 100 - 1] if times else None,
    }
    for name in ("loadMs", "promptMs", "generationMs"):
        usable = [r[name] for r in rows if r[name] is not None]
        out[name] = median(usable) if len(usable) == len(times) and usable else None
    return out


def sensitivity(d):
    groups = {"planted": [], "drafts": []}
    changes = []
    first_ids = {}
    for key, c in d["cases"].items():
        if c["kind"] == "retry" or "qwen" not in c["results"]:
            continue
        result = c["results"]["qwen"]
        group = "drafts" if c["kind"] == "draft" else "planted"
        chain = result["attempts"]
        first = chain[0]
        block = first["block"]
        first_ids[block] = min(first_ids.get(block, first["attempt"]), first["attempt"])
        if first["round"] != 1 or any(a["round"] != 4 for a in chain[1:]):
            raise ValueError(("Bad timing chain", key))
        valid = next((a for a in chain if a["status"] == "ok" and a["valid"]), None)
        seconds = valid["wall"] if valid else None
        if seconds != result["seconds"]:
            raise ValueError(("Reported time mismatch", key))
        if valid:
            groups[group].append(valid)
        if valid != first:
            changes.append(
                {
                    "case": key,
                    "first": first["attempt"],
                    "used": valid["attempt"] if valid else None,
                    "firstCache": first["cached"],
                    "usedCache": valid["cached"] if valid else None,
                    "usedInput": valid["input"] if valid else None,
                    "firstOutput": first["output"],
                    "usedOutput": valid["output"] if valid else None,
                }
            )
    report = {}
    for group, eligible in groups.items():
        firsts = [a for a in eligible if a["round"] == 1]
        start = [a for a in firsts if first_ids[a["block"]] == a["attempt"]]
        other = [a for a in firsts if first_ids[a["block"]] != a["attempt"]]
        cached = Counter(
            "missing" if a["cached"] is None else "cached" if a["cached"] else "zero"
            for a in firsts
        )
        main = summarize(eligible)
        score = d["scores"]["qwen"][group]
        if (score["timed"], score["p50"], score["p95"]) != (
            main["n"],
            main["p50"],
            main["p95"],
        ):
            raise ValueError(("Quantile mismatch", group))
        report[group] = {
            "reported": main,
            "uncontendedFirstOnly": summarize(firsts),
            "blockStartFirstOnly": summarize(start),
            "laterFirstOnly": summarize(other),
            "cacheCountsFirstOnly": dict(cached),
        }
    return {"sensitivity": report, "exclusions": changes}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    args = parser.parse_args()
    print(json.dumps(sensitivity(json.loads(args.export.read_bytes())), indent=2))
