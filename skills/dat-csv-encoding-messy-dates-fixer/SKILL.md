---
name: dat-csv-encoding-messy-dates-fixer
description: >-
  Use when: Opening or ingesting CSVs where accented characters turn into garbled symbols ('Ã©') or leading BOM characters break header names. Diagnoses and repairs corrupted CSV exports caused by UTF-8 BOM markers, mojibake encodings, European comma decimals, semicolon delimiters, and ambiguous mixed date formats. Produces: Encoding, delimiter, and locale diagnostic report. | Kích hoạt khi cần: Xử lý lỗi UTF-8 BOM, dấu thập phân vùng và định dạng ngày hỗn độn trong CSV - Chẩn đoán và sửa triệt để file CSV lỗi do ký tự UTF-8 BOM, sai bảng mã font, dấu phẩy thập phân kiểu châu Âu, dấu chấm phẩy phân tách và định dạng ngày tháng lẫn lộn..
---

# Resolving UTF-8 BOM, Locale Decimals, and Mixed Date Formats in CSVs (Xử lý lỗi UTF-8 BOM, dấu thập phân vùng và định dạng ngày hỗn độn trong CSV)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Data Analytics & Spreadsheets | **Repository:** `vbc-official/dat-csv-encoding-messy-dates-fixer`
> **VI Summary:** Chẩn đoán và sửa triệt để file CSV lỗi do ký tự UTF-8 BOM, sai bảng mã font, dấu phẩy thập phân kiểu châu Âu, dấu chấm phẩy phân tách và định dạng ngày tháng lẫn lộn.

## 1. When to Use / Khi nào kích hoạt
- Opening or ingesting CSVs where accented characters turn into garbled symbols ('Ã©') or leading BOM characters break header names.
- Parsing European/regional exports that use semicolons as delimiters and commas as decimal separators (e.g., '1.234,56').
- Standardizing columns containing mixed date formats ('03/04/2026', '2026-04-03', 'Apr 3, 2026', Excel serial numbers).

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Inspect raw bytes and first 20 lines before parsing; never guess encoding or delimiter blindly.
- Treat ambiguous numeric dates (03/04/2026) conservatively: infer locale from unambiguous rows (>12 day values) and flag unresolvable ambiguity.
- Always export repaired files as clean UTF-8 (without BOM unless Excel-opening compatibility is explicitly requested), comma-delimited, ISO-8601 dates (YYYY-MM-DD).

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Raw CSV File Path** | Path to the problematic CSV or TSV file. |
| **Source Origin / Locale** | System or country that generated the export (if known). |
| **Target Output Format** | Clean UTF-8 CSV, Parquet, or direct DataFrame ingestion. |
| **Ambiguous Date Policy** | Preferred fallback (MDY vs DMY) when a column has zero unambiguous rows. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- UTF-8 BOM Strip: read with encoding='utf-8-sig' in Python or strip '\ufeff' from the first header.
- Excel Date Epoch: ISO_Date = 1899-12-30 + timedelta(days=excel_serial) for Windows Excel serials >= 61.
- ISO-8601 Standard: output all dates as YYYY-MM-DD and timestamps as YYYY-MM-DDTHH:MM:SSZ.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Letting pandas.to_datetime() silently flip between MM/DD and DD/MM row-by-row in the same column.
- [!] Stripping commas from '12,50' thinking it is a thousands separator, turning 12.50 into 1250.
- [!] Opening UTF-8 CSV without BOM in legacy Excel, corrupting non-ASCII characters (use utf-8-sig only when Excel double-click is required).

### Verification Checklist
- [ ] Encoding, delimiter, and locale diagnostic report.
- [ ] Reproducible Python/Polars cleaning script handling BOM, numbers, and dates.
- [ ] Clean UTF-8, ISO-8601 CSV or Parquet output file.
- [ ] Row-level parse error log confirming zero silent data loss.
