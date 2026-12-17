#!/usr/bin/env bash
# Claude build: export the test page as plain PDF and as PDF/X-4 through its own headless CLI.
set -euo pipefail
cd "$(dirname "$0")/.."
C=../claude-cursor-day-1
[ -f $C/headless/dist/canvasly-render.mjs ] || (cd $C && npm i && npm run build:headless)
tmp=$(mktemp -d)
node $C/headless/dist/canvasly-render.mjs designs/claude.design.json --format pdf --out "$tmp/pdf" --quiet
node $C/headless/dist/canvasly-render.mjs designs/claude.design.json --format pdf --pdfx --out "$tmp/pdfx" --quiet
cp "$tmp/pdf/rtl-test.pdf" exports/claude.pdf
cp "$tmp/pdfx/rtl-test.pdf" exports/claude.pdfx.pdf
rm -rf "$tmp"
echo "wrote exports/claude.pdf exports/claude.pdfx.pdf"
