// Writes the same test page in each agent build's own design format:
// a 1200 x 800 px page, a Latin headline in Noto Sans and the Arabic line
// "مرحبا بالعالم" (hello, world) in Noto Sans Arabic, right-to-left.
// Both fonts are embedded in the design file, so every build gets the same font data.
// The CE.SDK scene is built in code by scripts/export-cesdk.mjs from the same spec.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const dataUrl = (f) =>
  'data:font/ttf;base64,' + readFileSync(resolve(root, 'fonts', f)).toString('base64');

export const SPEC = {
  width: 1200,
  height: 800,
  latin: { text: 'Spring Sale', x: 100, y: 140, w: 1000, h: 160, size: 110 },
  arabic: { text: 'مرحبا بالعالم', x: 100, y: 420, w: 1000, h: 160, size: 110 },
};

// Claude build (Canvasly) — headless/cli.ts reads this format.
const claudeText = (id, name, t, family, extra) => ({
  id, type: 'text', name, x: t.x, y: t.y, w: t.w, h: t.h, rotation: 0, opacity: 1,
  blend: 'normal', hidden: false, locked: false, flipX: false, flipY: false,
  text: t.text, fontFamily: family, fontSize: t.size, fontWeight: 400, italic: false,
  underline: false, color: '#1a1a2e', valign: 'middle', lineHeight: 1.2, letterSpacing: 0,
  paragraphSpacing: 0, autoFit: false, strokeColor: '#000000', strokeWidth: 0,
  shadow: { on: false, x: 0, y: 0, blur: 0, color: '#00000000' }, bg: null, ...extra,
});
const claude = {
  version: 1, id: 'doc_rtl_test', name: 'rtl-test', width: SPEC.width, height: SPEC.height,
  unit: 'px', bleed: 0,
  pages: [{ id: 'pg_1', name: 'Page 1', background: '#ffffff', elements: [
    claudeText('el_latin', 'Latin', SPEC.latin, 'Noto Sans', { align: 'left', direction: 'ltr' }),
    claudeText('el_arabic', 'Arabic', SPEC.arabic, 'Noto Sans Arabic', { align: 'right', direction: 'rtl' }),
  ] }],
  fonts: [
    { family: 'Noto Sans', dataUrl: dataUrl('NotoSans-Regular.ttf') },
    { family: 'Noto Sans Arabic', dataUrl: dataUrl('NotoSansArabic-Regular.ttf') },
  ],
  variables: {}, brand: { colors: [], restrict: false }, guides: [],
};
writeFileSync(resolve(root, 'designs/claude.design.json'), JSON.stringify(claude));

// Composer build (cursor-day-1) — EditorState as written by its persistence.ts.
const composerText = (id, name, t, family, extra) => ({
  id, type: 'text', name, x: t.x, y: t.y, width: t.w, height: t.h, rotation: 0, opacity: 1,
  locked: false, visible: true, content: t.text, fontFamily: family, fontSize: t.size,
  fontWeight: 400, fontStyle: 'normal', verticalAlign: 'middle', lineHeight: 1.2,
  letterSpacing: 0, fill: '#1a1a2e', ...extra,
});
const composer = {
  document: {
    id: 'doc_rtl_test', name: 'rtl-test', activePageIndex: 0,
    pages: [{ id: 'pg_1', name: 'Page 1', width: SPEC.width, height: SPEC.height, unit: 'px',
      background: '#ffffff', elements: [
        composerText('el_latin', 'Latin', SPEC.latin, 'Noto Sans', { textAlign: 'left', direction: 'ltr' }),
        composerText('el_arabic', 'Arabic', SPEC.arabic, 'Noto Sans Arabic', { textAlign: 'right', direction: 'rtl' }),
      ] }],
    customFonts: [
      { id: 'f1', label: 'Noto Sans', family: 'Noto Sans', dataUrl: dataUrl('NotoSans-Regular.ttf') },
      { id: 'f2', label: 'Noto Sans Arabic', family: 'Noto Sans Arabic', dataUrl: dataUrl('NotoSansArabic-Regular.ttf') },
    ],
  },
  viewport: { zoom: 1, panX: 0, panY: 0 },
  selectedIds: [],
};
writeFileSync(resolve(root, 'designs/composer.project.json'), JSON.stringify(composer));
console.log('wrote designs/claude.design.json, designs/composer.project.json');
