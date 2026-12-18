#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
