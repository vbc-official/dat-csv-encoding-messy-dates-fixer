#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="217"
SKILL_SLUG="dat-csv-encoding-messy-dates-fixer"
REPO_URL="https://github.com/vbc-official/dat-csv-encoding-messy-dates-fixer.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Raw CSV File Path" "Path to the problematic CSV or TSV file."
  printf '  - %s: %s\n' "Source Origin / Locale" "System or country that generated the export (if known)."
  printf '  - %s: %s\n' "Target Output Format" "Clean UTF-8 CSV, Parquet, or direct DataFrame ingestion."
  printf '  - %s: %s\n' "Ambiguous Date Policy" "Preferred fallback (MDY vs DMY) when a column has zero unambiguous rows."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Encoding, delimiter, and locale diagnostic report."
  printf '%s\n' "2. [ ] Reproducible Python/Polars cleaning script handling BOM, numbers, and dates."
  printf '%s\n' "3. [ ] Clean UTF-8, ISO-8601 CSV or Parquet output file."
  printf '%s\n' "4. [ ] Row-level parse error log confirming zero silent data loss."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
