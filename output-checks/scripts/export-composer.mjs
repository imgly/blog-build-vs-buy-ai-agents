// Composer build (cursor-day-1): its PDF export only runs in a browser, so this
// starts the build's Vite dev server, opens it in headless Chromium and calls the
// same exportPages() the Export dialog calls (scope "all", which passes the
// document's custom fonts). Downloads are captured as files.
// Vector PDF is the dialog's default, PDF/X is a checkbox on top of it.
//   pdfx            vector + PDF/X, Noto fonts uploaded
//   pdf             vector, Noto fonts uploaded
//   pdfx-builtin    vector + PDF/X, no uploaded fonts (falls back to Helvetica)
//   pdfx-latin      vector + PDF/X, no uploaded fonts, Arabic line removed (the file checkPDFX gets)
//   raster          the non-vector PDF option, Noto fonts uploaded
// Each writes exports/composer.<name>.pdf or logs the error the export throws.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const app = resolve(root, '../cursor-day-1');
const req = createRequire(resolve(app, 'package.json'));
const { createServer } = await import(pathToFileURL(req.resolve('vite')).href);
const { chromium } = req('playwright');

const project = readFileSync(resolve(root, 'designs/composer.project.json'), 'utf8');
const server = await createServer({ root: app, configFile: resolve(app, 'vite.config.ts'), server: { port: 5191, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const log = [];
try {
  const page = await browser.newPage({ acceptDownloads: true });
  await page.goto('http://localhost:5191/');
  await page.waitForLoadState('networkidle');

  const run = async (name, opts, variant = {}) => {
    const out = resolve(root, 'exports', `composer.${name}.pdf`);
    rmSync(out, { force: true });
    const download = page.waitForEvent('download', { timeout: 20000 }).catch(() => null);
    const err = await page.evaluate(async ({ json, opts, variant }) => {
      const { importProjectJson } = await import('/src/utils/persistence.ts');
      const { injectAllCustomFonts } = await import('/src/utils/fonts.ts');
      const { exportPages } = await import('/src/utils/exportPage.ts');
      const state = importProjectJson(json);
      injectAllCustomFonts(state.document.customFonts);
      if (variant.noFonts) state.document.customFonts = [];
      if (variant.latinOnly) state.document.pages[0].elements = state.document.pages[0].elements.filter((e) => e.id !== 'el_arabic');
      await document.fonts.load('110px "Noto Sans Arabic"', 'مرحبا');
      await document.fonts.load('110px "Noto Sans"', 'Spring');
      try {
        await exportPages(state.document, [0], { format: 'pdf', dpi: 96, templateVariables: {}, ...opts });
        return null;
      } catch (e) {
        return String(e?.message || e);
      }
    }, { json: project, opts, variant });
    if (err) {
      log.push(`${name}: export threw: ${err}`);
      return;
    }
    const d = await download;
    if (!d) return log.push(`${name}: no download`);
    await d.saveAs(out);
    log.push(`${name}: wrote exports/${out.split('/').pop()}`);
  };

  await run('pdfx', { vectorPdf: true, pdfX: true });
  await run('pdf', { vectorPdf: true, pdfX: false });
  await run('pdfx-builtin', { vectorPdf: true, pdfX: true }, { noFonts: true });
  await run('pdfx-latin', { vectorPdf: true, pdfX: true }, { noFonts: true, latinOnly: true });
  await run('raster', { vectorPdf: false });
} finally {
  await browser.close();
  await server.close();
}
console.log(log.join('\n'));
writeFileSync(resolve(root, 'exports/composer.log.txt'), log.join('\n') + '\n');
