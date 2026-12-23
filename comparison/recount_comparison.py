"""Recount the matched December tests from the saved rows. No network or models."""
from collections import Counter
import csv
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RUNS = ("q4", "deepseek", "glm")


def require(test, reason):
    if not test:
        raise ValueError(reason)


def read(name):
    with (ROOT / (name + ".csv")).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def flag(row, name):
    value = row[name]
    require(value in {"True", "False"}, f"Bad {name} for {row['id']}")
    return value == "True"


def grade(name, row):
    valid = flag(row, "valid")
    if name == "Guide-cases":
        # A screenshot cannot prove that the original guide failed.
        raw = valid and row["action"] == row["target"] and (
            row["target"] != "uncertain" or row["firstFailure"] == "True"
        )
        checked = valid and row["guarded"] == row["target"]
        require((raw, checked) == (flag(row, "strict"), flag(row, "guardedCorrect")),
                "Guide scoring mismatch on " + row["id"])
        return raw, checked
    if name == "Recall-cases":
        correct = (valid and row["action"] == row["expected"]
                   and sorted(row["required"].split()) == sorted(row["sources"].split()))
    elif name == "Listings-cases":
        correct = valid and flag(row, "accepted") and flag(row, "hit")
    else:
        correct = valid and row["route"] == row["expected"]
    require(correct == flag(row, "correct"), f"Score mismatch on {name} {row['id']}")
    return correct, None


def check_request_links(charges):
    """Connect each version in the study to the charge for its own request."""
    key = read("Listing-requests")
    binding = {(r["pair"], r["version"]): (r["id"], r["request"]) for r in key}
    require(len(key) == len(binding) == len({r["id"] for r in key})
            == len({r["request"] for r in key}) == 40, "Incomplete or duplicate request mapping")
    for run in RUNS[1:]:
        paid = {(r["stage"], r["id"]): r["finish"] for r in charges if r["run"] == run}
        for pair in read("Listings-cases"):
            if pair["run"] != run:
                continue
            finished = []
            for version in ("original", "changed"):
                label, job = binding[pair["id"], version]
                require(label == pair[version], "Listing key mismatch")
                reason = paid["listings", job]
                require(reason in {"stop", "length"}, f"Unknown finish reason for {job}")
                finished.append(reason == "stop")
                if reason == "length":
                    print(f"{run} output limit: {pair['id']} {version}, {label}, {job}")
            require(all(finished) == flag(pair, "valid"), "Check both halves of " + pair["id"])
        for item in read("Cases"):
            if item["run"] != run:
                continue
            ended = [paid[stage, item["id"]] for stage in ("risk", "claims")]
            require(all(end == "stop" for end in ended) == flag(item, "valid"),
                    "Unexpected completion status for " + item["id"])


def routing(rows):
    """A referral after an incomplete check is real workload, even without a route score."""
    routine = [row for row in rows if row["expected"] == "draft"]
    needed = [row for row in rows if row["expected"] == "person"]
    extra = sum(r["operational"] == "person" for r in routine)
    missed = sum(r["operational"] != "person" for r in needed)
    for r in rows:
        destination = r["route"] if flag(r, "valid") else "person"
        require(r["operational"] == destination, "Inconsistent handover for " + r["id"])
    return f"{extra}/{len(routine)} routine tickets referred, {missed}/{len(needed)} handovers missed"


def main():
    for name, count, fixed in (
        ("Guide-cases", 32, ("target", "family", "expectedVisual")),
        ("Recall-cases", 40, ("expected", "required", "history")),
        ("Listings-cases", 20, ("original", "changed", "change", "disputed")),
        ("Cases", 40, ("review", "expected", "ratedBad")),
        ("Tone-cases", 64, ("tone", "language", "expected")),
    ):
        rows = read(name)
        keys = None
        for run in RUNS:
            cases = [r for r in rows if r["run"] == run]
            labels = {r["id"]: tuple(r[k] for k in fixed) for r in cases}
            require(len(cases) == len(labels) == count, f"Missing or duplicate {name} {run}")
            require(keys is None or keys == labels, f"Unmatched {name} labels")
            keys = labels
            results = [(r, *grade(name, r)) for r in cases]
            if name == "Cases":
                results = [item for item in results if not flag(item[0], "review")]
                require(len(results) == 34, "Check disputed ticket labels")
            def score(group):
                return f"{sum(c for _, c, _ in group)}/{len(group)}"

            text = score(results)
            if name == "Guide-cases":
                text += f" strict, {sum(g for _, _, g in results)}/{count} after checks"
            if name == "Listings-cases":
                agreed = [item for item in results if not flag(item[0], "disputed")]
                text += ", " + score(agreed) + " on undisputed pairs"
            if name == "Cases":
                flagged = [r for r, _, _ in results if flag(r, "ratedBad")]
                accepted = sum(flag(r, "eligible") for r in flagged)
                text += f" routes, {accepted}/{len(flagged)} initially flagged drafts passed"
                text += ", " + routing([row for row, _, _ in results])
            print(f"{name:16s} {run:9s} {text}")
    charges = read("All-charges")
    counts = Counter((r["run"], r["stage"], r["id"] == "check") for r in charges)
    expected = {"risk": 40, "claims": 40, "listings": 40, "recall": 40, "guide": 32,
                "tone_en": 32, "tone_tr": 32}
    for run in RUNS[1:]:
        for stage, n in expected.items():
            require(counts[run, stage, False] == n, f"Missing {run} {stage} calls")
        for stage in ("risk", "claims"):
            require(counts[run, stage, True] == 1, "Missing setup check")
    require(len(charges) == len({(r["stage"], r["id"], r["run"]) for r in charges}) == 516,
            "Check charge identifiers")
    check_request_links(charges)
    cutoff = Counter(r["run"] for r in charges if r["finish"] == "length")
    total = sum(Decimal(r["cost_usd"]) for r in charges)
    require(total == Decimal("0.093729912"), "Charge total changed")
    print(f"{len(charges)} paid requests including 4 setup checks. USD {total}.")
    print("Output limit reached", dict(cutoff))


if __name__ == "__main__":
    main()
