# Output checks

The checklist scores tied at 159 / 159, so the article compares the files the builds export.
This folder holds the harness, the exports and the check output for two of those comparisons:
**PDF/X** and **right-to-left text in the PDF**. Every file goes through the same checks.

## The test page

`scripts/make-designs.mjs` writes one 1200 × 800 px page in each agent build's own design format:
"Spring Sale" in Noto Sans and the Arabic line **مرحبا بالعالم** (_hello, world_) in Noto Sans Arabic,
right-to-left. Both fonts (`fonts/`, SIL OFL) are embedded in the design files, so every build gets
the same font data. `scripts/export-cesdk.mjs` builds the same page in code for CE.SDK.

## Run it

```bash
brew install poppler          # pdffonts, pdftotext, pdfimages, pdftoppm
CESDK_LICENSE=... ./run-all.sh # the CE.SDK step is skipped when the key is unset
```

| Build | How it exports |
| --- | --- |
| Claude | its own headless CLI: `headless/dist/canvasly-render.mjs --format pdf [--pdfx]` |
| Composer | its PDF export only runs in a browser, so `scripts/export-composer.mjs` starts the build's Vite server in headless Chromium and calls the same `exportPages()` the Export dialog calls (scope "all", which passes the uploaded fonts) |
| CE.SDK | `@cesdk/node` + `exportPDFX` from `@imgly/pdfx-exporter`, as in `cesdk-day-1/server/batch-csv.mjs` |

`scripts/check-pdfx.mjs` runs `checkPDFX(file, 'PDF/X-4')` from `@imgly/pdfx-exporter` 0.1.0, the
version the CE.SDK build uses. It is IMG.LY's own checker, not a third-party preflight; no file here
went through Acrobat, PitStop or a print shop.

Full command output: [`REPORT.txt`](./REPORT.txt). Page renders (`pdftoppm -r 72`) sit next to each PDF in `exports/`.

## Results (2026-12-17)

### PDF/X-4

| Build | File | checkPDFX |
| --- | --- | --- |
| Claude | `exports/claude.pdfx.pdf` | **1 violation**: `6.2.3 dest-profile-class`, the output intent is an sRGB (display, `mntr`) profile; PDF/X needs a printer (`prtr`) profile |
| Composer | `exports/composer.pdfx-latin.pdf` | **13 violations**: no `GTS_PDFX` output intent, PDF 1.7, no TrimBox, no trailer ID, Helvetica not embedded, DeviceRGB content, no XMP. The toggle writes "PDF/X-4" into the Subject and Keywords only |
| CE.SDK | from `cesdk-day-1/server/batch-csv.mjs`, 3 rows | **0 violations** (FOGRA39), recorded in `cesdk-day-1/PROGRESS.md` row 45. Not re-run in this pass: it needs a license key, and evaluation mode replaces the page with a watermark |

Composer's PDF/X file is Latin-only because the Arabic page cannot be exported as vector PDF at all (next table).

### Right-to-left text in the PDF

| Build | Export | Arabic in the file |
| --- | --- | --- |
| Claude | `claude.pdf`, `claude.pdfx.pdf` | **Pixels.** `pdftotext` returns only "Spring Sale"; `pdffonts` lists only Noto Sans; `pdfimages` shows the Arabic line as a 150 ppi RGB image. Shaped correctly, not selectable |
| Composer | vector PDF (the default), Noto fonts uploaded | **Export fails**: pdf-lib throws "no `fontkit` instance was found" for any uploaded font, so no file is written, Latin text included |
| Composer | vector PDF, no uploaded fonts | **Export fails**: `WinAnsi cannot encode "م" (0x0645)` (falls back to Helvetica) |
| Composer | `composer.raster.pdf` (the non-vector option) | **Pixels.** The whole page is one 96 ppi JPEG; `pdftotext` returns nothing, Latin text included |
| CE.SDK | PDF/X-4 from `@cesdk/node` | Selectable Arabic with an embedded Noto Sans Arabic subset, per the run described in the article. That export was not saved to the repo; `scripts/export-cesdk.mjs` reproduces it with a trial key |
