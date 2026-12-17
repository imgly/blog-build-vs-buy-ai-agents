// CE.SDK build (cesdk-day-1): builds the same test page with @cesdk/node (the
// engine the build's headless batch uses) and exports it the way that batch does:
//   exports/cesdk.pdfx.pdf  PDF/X-4 through @imgly/pdfx-exporter, FOGRA39
//   exports/cesdk.pdf       the engine's plain PDF export
//   exports/cesdk.png       PNG of the same page
// Needs CESDK_LICENSE (or VITE_CESDK_LICENSE in ../cesdk-day-1/.env).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const app = resolve(root, '../cesdk-day-1');
const req = createRequire(resolve(app, 'package.json'));
const CreativeEngine = (await import(pathToFileURL(req.resolve('@cesdk/node')).href)).default;
const { exportPDFX } = await import(pathToFileURL(resolve(app, 'node_modules/@imgly/pdfx-exporter/dist/index.js')).href);
const { SPEC } = await import('./make-designs.mjs');

function license() {
  if (process.env.CESDK_LICENSE || process.env.VITE_CESDK_LICENSE)
    return process.env.CESDK_LICENSE || process.env.VITE_CESDK_LICENSE;
  const env = resolve(app, '.env');
  return existsSync(env) ? readFileSync(env, 'utf8').match(/VITE_CESDK_LICENSE(?:_KEY)?\s*=\s*(.+)/)?.[1]?.trim() : undefined;
}

const fontUri = (f) => pathToFileURL(resolve(root, 'fonts', f)).href;
const engine = await CreativeEngine.init({
  license: license() ?? '',
  baseURL: 'https://cdn.img.ly/packages/imgly/cesdk-node/1.83.0/assets',
});
try {
  const scene = engine.scene.create();
  engine.scene.setDesignUnit('Pixel');
  const page = engine.block.create('page');
  engine.block.setWidth(page, SPEC.width);
  engine.block.setHeight(page, SPEC.height);
  engine.block.appendChild(scene, page);

  const addText = (t, file, family, align) => {
    const id = engine.block.create('text');
    engine.block.appendChild(page, id);
    engine.block.replaceText(id, t.text);
    const uri = fontUri(file);
    engine.block.setFont(id, uri, { name: family, fonts: [{ uri, subFamily: 'Regular', weight: 'normal', style: 'normal' }] });
    engine.block.setTextFontSize(id, t.size * 0.75); // CE.SDK font size is in points
    engine.block.setPositionX(id, t.x);
    engine.block.setPositionY(id, t.y);
    engine.block.setWidth(id, t.w);
    engine.block.setHeight(id, t.h);
    engine.block.setEnum(id, 'text/horizontalAlignment', align);
    engine.block.setEnum(id, 'text/verticalAlignment', 'Center');
    engine.block.setTextColor(id, { r: 0.102, g: 0.102, b: 0.18, a: 1 });
  };
  addText(SPEC.latin, 'NotoSans-Regular.ttf', 'Noto Sans', 'Left');
  addText(SPEC.arabic, 'NotoSansArabic-Regular.ttf', 'Noto Sans Arabic', 'Right');

  const save = async (blob, name) => {
    writeFileSync(resolve(root, 'exports', name), Buffer.from(await blob.arrayBuffer()));
    console.log(`wrote exports/${name}`);
  };
  await save(await engine.block.export(page, { mimeType: 'image/png' }), 'cesdk.png');
  await save(await engine.block.export(page, { mimeType: 'application/pdf' }), 'cesdk.pdf');
  await save(await exportPDFX(engine, { outputStandard: 'PDF/X-4', outputProfile: 'fogra39', title: 'rtl-test' }), 'cesdk.pdfx.pdf');
} finally {
  engine.dispose();
}
