"""Verify every exported record and the counts displayed in an offline report. No model calls."""

import argparse
from collections import Counter
import csv
import json
from pathlib import Path
import re

NAMES = {
    "listings": "Listings",
    "guide": "Guide Checker",
    "desk": "Returns Desk",
    "recall": "Recall",
}
PAIRED = "Returns Desk paired reader"


def require(ok, clue):
    if not ok:
        raise ValueError(clue)


def csv_value(a):
    if a is None:
        return ""
    if isinstance(a, (dict, list)):
        a = json.dumps(a, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    s = str(a)
    return "'" + s if s.lstrip().startswith(("=", "+", "-", "@")) else s


def check_file(file, wanted):
    def key(r):
        return tuple(r[k] for k in ("project", "model", "id", "mode"))

    with file.open(encoding="utf-8", newline="") as f:
        table = csv.DictReader(f)
        fields = table.fieldnames
        actual = list(table)
    bykey = {key(r): r for r in actual}
    require(
        len(fields) == len(set(fields)) and len(actual) == len(bykey), "Duplicate CSV column or key"
    )
    require(set(fields) == {k for r in wanted for k in r}, "CSV columns do not match")
    for r in wanted:
        values = bykey.pop(key(r), None)
        require(
            values == {k: csv_value(r.get(k)) for k in fields}, "CSV mismatch at " + str(key(r))
        )
    require(not bykey, "Unmatched CSV entries")
    print(file.name, len(actual), "rows matched")


def check_report(folder):
    html = (folder / "Local-model-comparison.html").read_text()
    blobs = re.findall('<script id="data" type="application/json">(.*?)</script>', html, re.S)
    require(len(blobs) == 1, "Missing or repeated report data")
    require(
        "default-src 'none'" in html and not re.search(r"<script[^>]+\bsrc=", html, re.I),
        "External dependency",
    )
    d = json.loads(blobs[0])
    allrows = []
    repeats = []
    checks = 0
    for project, name in NAMES.items():
        for tag, rows in d["projects"][project].items():
            require({r["id"] for r in rows} == set(d["cases"][project]), "Missing case")
            require(len(rows) == len(d["cases"][project]), "Duplicate case")
            label = d["labels"][tag]
            mode = (
                "archive"
                if tag == "qwenVL" or (tag == "qwen35" and project != "recall")
                else d["models"][tag]
            )
            allrows.extend(dict(project=name, model=label, mode=mode, **row) for row in rows)
            groups = d["counts"][project][tag]
            view = groups["core"]["both"] if project == "desk" else groups["all"]
            filtered = [r for r in rows if not r.get("review")]
            require(len(filtered) == view["n"], "Incorrect denominator")
            for col, expected in view.items():
                if col in filtered[0] and all(r[col] in (None, True, False) for r in filtered):
                    require(sum(r[col] is True for r in filtered) == expected, label + " " + col)
                    checks += 1
            for r in rows:
                if project == "listings":
                    require(r["correct"] == bool(r["accepted"] and r["hit"]), "Bad pair score")
                    flags = d["listingFlags"][tag]
                    a, b = flags[r["original"]], flags[r["changed"]]
                    require(r["accepted"] == (None if a is None else not a), "Incorrect original")
                    require(
                        r["hit"] == (None if b is None else any(f["target"] for f in b)),
                        "Incorrect changed fact",
                    )
                if project == "guide":
                    require(r["visual"] == (r["finding"] == r["expectedVisual"]), "Bad image score")
                if project == "desk":
                    require(r["correct"] == (r["route"] == r["expected"]), "Incorrect route")
                    require(
                        r["riskCorrect"] == (r["risk"] == r["expected"]), "Incorrect risk score"
                    )
                    require(
                        r["badAccepted"] == (r["eligible"] and r["ratedBad"]),
                        "Incorrect draft score",
                    )
                    require(r["valid"] or r["operational"] == "person", "Incomplete review passed")
                if project == "recall":
                    require(
                        r["correct"]
                        == bool(
                            r["valid"]
                            and r["action"] == r["expected"]
                            and sorted(r["sources"]) == sorted(r["required"])
                        ),
                        "Incorrect record selection",
                    )
    for tag, rows in d["tone"].items():
        require(
            len(rows) == 64 and len({r["id"] for r in rows}) == 64, "Missing or duplicate message"
        )
        for lang in ["EN", "TR"]:
            sample = [r for r in rows if r["language"] == lang]
            require(
                len(sample) == 32
                and sum(r["route"] == r["expected"] for r in sample)
                == d["toneSummary"][tag][lang]["correct"],
                "Language score mismatch",
            )
        allrows.extend(
            dict(
                project=PAIRED, model=d["labels"][tag], mode=d["models"].get(tag, "archive"), **row
            )
            for row in rows
        )
    check_file(folder / "Local-model-cases.csv", allrows)
    for p, report in d.get("followup", {}).items():
        base = d["projects"][p]["gemma"]
        counts = report["counts"]
        for a, b, c in zip(base, report["rows"], report["details"], strict=True):
            require(a["id"] == b["id"] == c["id"], "Mismatched repeat")
            if p == "desk":
                require((a["risk"], a["code"]) == (b["risk"], b["code"]), "Risk stage changed")
            require(not c["original"] or not a["valid"], "Failed original counted as usable")
            require(not c["followup"] or not b["valid"], "Failed repeat counted as usable")
            repeats.append(
                dict(
                    project=NAMES[p],
                    model=d["labels"]["gemma"],
                    mode="schema",
                    **b,
                    firstFailure=c["original"],
                    repeatFailure=c["followup"],
                    addressesIssue=c.get("addressesIssue"),
                    statedReason=c["reason"]
                )
            )
        require(
            Counter(t["original"] for t in report["details"] if t["original"])
            == report["firstErrors"],
            "Incorrect failure count",
        )
        require(
            Counter(t["followup"] for t in report["details"] if t["followup"])
            == report["secondErrors"],
            "Incorrect second failure count",
        )
        view = counts["core"]["both"] if p == "desk" else counts["all"]
        active = [r for r in report["rows"] if not r.get("review")]
        for k in (
            ["valid", "correct", "badAccepted", "goodHeld"]
            if p == "desk"
            else ["valid", "visual", "strict", "guardedCorrect"]
        ):
            require(view[k] == sum(bool(row[k]) for row in active), "Follow-up count mismatch")
            checks += 1
    if repeats:
        check_file(folder / "Gemma-format-check.csv", repeats)
    print(checks, "main and follow-up summary counts reconciled")
    return d


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    check_report(parser.parse_args().folder)
