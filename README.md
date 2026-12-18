# Resolving UTF-8 BOM, Locale Decimals, and Mixed Date Formats in CSVs (Xử lý lỗi UTF-8 BOM, dấu thập phân vùng và định dạng ngày hỗn độn trong CSV)

> **Category / Danh mục:** Data Analytics & Spreadsheets | **Repository:** `vbc-official/dat-csv-encoding-messy-dates-fixer` | **License:** MIT

- **EN:** Diagnoses and repairs corrupted CSV exports caused by UTF-8 BOM markers, mojibake encodings, European comma decimals, semicolon delimiters, and ambiguous mixed date formats.
- **VI:** **Xử lý lỗi UTF-8 BOM, dấu thập phân vùng và định dạng ngày hỗn độn trong CSV** - Chẩn đoán và sửa triệt để file CSV lỗi do ký tự UTF-8 BOM, sai bảng mã font, dấu phẩy thập phân kiểu châu Âu, dấu chấm phẩy phân tách và định dạng ngày tháng lẫn lộn.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Resolving UTF-8 BOM, Locale Decimals, and Mixed Date Formats in CSVs** (**Xử lý lỗi UTF-8 BOM, dấu thập phân vùng và định dạng ngày hỗn độn trong CSV**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Opening or ingesting CSVs where accented characters turn into garbled symbols ('Ã©') or leading BOM characters break header names.
- Parsing European/regional exports that use semicolons as delimiters and commas as decimal separators (e.g., '1.234,56').
- Standardizing columns containing mixed date formats ('03/04/2026', '2026-04-03', 'Apr 3, 2026', Excel serial numbers).

**Sample Prompts (EN / VI):**
- *"Use `dat-csv-encoding-messy-dates-fixer` to execute Resolving UTF-8 BOM, Locale Decimals, and Mixed Date Formats in CSVs for my current project."*
- *"Áp dụng skill `dat-csv-encoding-messy-dates-fixer` (Xử lý lỗi UTF-8 BOM, dấu thập phân vùng và định dạng ngày hỗn độn trong CSV) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Resolving UTF-8 BOM, Locale Decimals, and Mixed Date Formats in CSVs."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Inspect raw bytes and first 20 lines before parsing; never guess encoding or delimiter blindly.
- Treat ambiguous numeric dates (03/04/2026) conservatively: infer locale from unambiguous rows (>12 day values) and flag unresolvable ambiguity.
- Always export repaired files as clean UTF-8 (without BOM unless Excel-opening compatibility is explicitly requested), comma-delimited, ISO-8601 dates (YYYY-MM-DD).

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Raw CSV File Path** | Path to the problematic CSV or TSV file. |
| **Source Origin / Locale** | System or country that generated the export (if known). |
| **Target Output Format** | Clean UTF-8 CSV, Parquet, or direct DataFrame ingestion. |
| **Ambiguous Date Policy** | Preferred fallback (MDY vs DMY) when a column has zero unambiguous rows. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Raw CSV File Path": "<Path to the problematic CSV or TSV file.>",
  "Source Origin / Locale": "<System or country that generated the export (if >",
  "Target Output Format": "<Clean UTF-8 CSV, Parquet, or direct DataFrame in>",
  "Ambiguous Date Policy": "<Preferred fallback (MDY vs DMY) when a column ha>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Detect Byte Encoding and BOM
  - Check leading magic bytes for UTF-8 BOM (EF BB BF), UTF-16 LE/BE, or Windows-1252/Latin-1.
  - Test decoding without replacement characters; repair mojibake if double-encoded.

### Step 2: Infer Delimiter, Quoting, and Line Endings
  - Inspect delimiter consistency across the first 50 lines (comma, semicolon, tab, pipe) and normalize CRLF/LF.
  - Detect unescaped quotes or embedded newlines inside text fields.

### Step 3: Normalize Locale Numbers and Currency
  - Strip currency symbols and whitespace; detect whether '.' or ',' is the thousands vs decimal separator.
  - Convert European '1.234,56' or accounting '(123.45)' into clean standard floats (-123.45).

### Step 4: Parse Mixed Date Formats and Excel Serials
  - Scan date columns for unambiguous formats (YYYY-MM-DD, month names, or values > 12 in first/second position) to lock DMY vs MDY.
  - Convert Excel serial date numbers (e.g., 45321 using 1899-12-30 epoch) and standardize all dates to ISO-8601.

### Step 5: Validate Repaired Output
  - Verify column count consistency across every row and confirm zero unexpected nulls introduced by parsing.
  - Write clean UTF-8 output and log a transformation summary.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- UTF-8 BOM Strip: read with encoding='utf-8-sig' in Python or strip '\ufeff' from the first header.
- Excel Date Epoch: ISO_Date = 1899-12-30 + timedelta(days=excel_serial) for Windows Excel serials >= 61.
- ISO-8601 Standard: output all dates as YYYY-MM-DD and timestamps as YYYY-MM-DDTHH:MM:SSZ.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Letting pandas.to_datetime() silently flip between MM/DD and DD/MM row-by-row in the same column.
- [!] Stripping commas from '12,50' thinking it is a thousands separator, turning 12.50 into 1250.
- [!] Opening UTF-8 CSV without BOM in legacy Excel, corrupting non-ASCII characters (use utf-8-sig only when Excel double-click is required).

### Verification Checklist
- [ ] Encoding, delimiter, and locale diagnostic report.
- [ ] Reproducible Python/Polars cleaning script handling BOM, numbers, and dates.
- [ ] Clean UTF-8, ISO-8601 CSV or Parquet output file.
- [ ] Row-level parse error log confirming zero silent data loss.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/dat-csv-encoding-messy-dates-fixer.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\dat-csv-encoding-messy-dates-fixer` (Windows) or `~/.gemini/config/plugins/dat-csv-encoding-messy-dates-fixer` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/dat-csv-encoding-messy-dates-fixer/` into `.agents/skills/dat-csv-encoding-messy-dates-fixer` or `.claude/skills/dat-csv-encoding-messy-dates-fixer`.

### Repository Layout / Cấu trúc tệp
```text
dat-csv-encoding-messy-dates-fixer/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/dat-csv-encoding-messy-dates-fixer/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
