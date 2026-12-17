#!/usr/bin/env bash
# Exports the test page from each build and checks every PDF the same way.
# Needs Node 20+, poppler (pdffonts, pdftotext, pdfimages, pdftoppm) and,
# for the CE.SDK step, a trial key in CESDK_LICENSE. Writes exports/ and REPORT.txt.
set -uo pipefail
cd "$(dirname "$0")"
npm i --silent
(cd ../cursor-day-1 && npm i --silent && npx playwright install chromium >/dev/null)
node scripts/make-designs.mjs
./scripts/export-claude.sh
node scripts/export-composer.mjs
if [ -n "${CESDK_LICENSE:-}" ]; then (cd ../cesdk-day-1 && npm i --silent) && node scripts/export-cesdk.mjs; else echo "CESDK_LICENSE unset: skipping the CE.SDK export"; fi

{
  echo "# Output checks, $(date -u +%Y-%m-%d)"
  echo
  echo "## Composer export log"; cat exports/composer.log.txt; echo
  for f in exports/*.pdf; do
    echo "## $(basename "$f")"
    echo '$ pdffonts'; pdffonts "$f"
    echo '$ pdftotext -layout'; pdftotext -layout "$f" - | sed '/^\s*$/d'
    echo '$ pdfimages -list'; pdfimages -list "$f"
    case "$f" in *pdfx*) echo '$ node scripts/check-pdfx.mjs'; node scripts/check-pdfx.mjs "$f";; esac
    pdftoppm -png -r 72 -singlefile "$f" "exports/$(basename "$f" .pdf)"
    echo
  done
} > REPORT.txt
echo "wrote REPORT.txt"
