#!/usr/bin/env python3
"""Python runner and input validator for dat-csv-encoding-messy-dates-fixer."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "217",
  "slug": "dat-csv-encoding-messy-dates-fixer",
  "title": "Resolving UTF-8 BOM, Locale Decimals, and Mixed Date Formats in CSVs",
  "description": "Diagnoses and repairs corrupted CSV exports caused by UTF-8 BOM markers, mojibake encodings, European comma decimals, semicolon delimiters, and ambiguous mixed date formats.",
  "category": "Data Analytics & Spreadsheets",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Raw CSV File Path",
      "detail": "Path to the problematic CSV or TSV file."
    },
    {
      "field": "Source Origin / Locale",
      "detail": "System or country that generated the export (if known)."
    },
    {
      "field": "Target Output Format",
      "detail": "Clean UTF-8 CSV, Parquet, or direct DataFrame ingestion."
    },
    {
      "field": "Ambiguous Date Policy",
      "detail": "Preferred fallback (MDY vs DMY) when a column has zero unambiguous rows."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Detect Byte Encoding and BOM",
      "actions": [
        "Check leading magic bytes for UTF-8 BOM (EF BB BF), UTF-16 LE/BE, or Windows-1252/Latin-1.",
        "Test decoding without replacement characters; repair mojibake if double-encoded."
      ]
    },
    {
      "stepTitle": "Infer Delimiter, Quoting, and Line Endings",
      "actions": [
        "Inspect delimiter consistency across the first 50 lines (comma, semicolon, tab, pipe) and normalize CRLF/LF.",
        "Detect unescaped quotes or embedded newlines inside text fields."
      ]
    },
    {
      "stepTitle": "Normalize Locale Numbers and Currency",
      "actions": [
        "Strip currency symbols and whitespace; detect whether '.' or ',' is the thousands vs decimal separator.",
        "Convert European '1.234,56' or accounting '(123.45)' into clean standard floats (-123.45)."
      ]
    },
    {
      "stepTitle": "Parse Mixed Date Formats and Excel Serials",
      "actions": [
        "Scan date columns for unambiguous formats (YYYY-MM-DD, month names, or values > 12 in first/second position) to lock DMY vs MDY.",
        "Convert Excel serial date numbers (e.g., 45321 using 1899-12-30 epoch) and standardize all dates to ISO-8601."
      ]
    },
    {
      "stepTitle": "Validate Repaired Output",
      "actions": [
        "Verify column count consistency across every row and confirm zero unexpected nulls introduced by parsing.",
        "Write clean UTF-8 output and log a transformation summary."
      ]
    }
  ],
  "rules": [
    "UTF-8 BOM Strip: read with encoding='utf-8-sig' in Python or strip '\\ufeff' from the first header.",
    "Excel Date Epoch: ISO_Date = 1899-12-30 + timedelta(days=excel_serial) for Windows Excel serials >= 61.",
    "ISO-8601 Standard: output all dates as YYYY-MM-DD and timestamps as YYYY-MM-DDTHH:MM:SSZ."
  ],
  "pitfalls": [
    "Letting pandas.to_datetime() silently flip between MM/DD and DD/MM row-by-row in the same column.",
    "Stripping commas from '12,50' thinking it is a thousands separator, turning 12.50 into 1250.",
    "Opening UTF-8 CSV without BOM in legacy Excel, corrupting non-ASCII characters (use utf-8-sig only when Excel double-click is required)."
  ],
  "checklist": [
    "Encoding, delimiter, and locale diagnostic report.",
    "Reproducible Python/Polars cleaning script handling BOM, numbers, and dates.",
    "Clean UTF-8, ISO-8601 CSV or Parquet output file.",
    "Row-level parse error log confirming zero silent data loss."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
