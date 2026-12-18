import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
