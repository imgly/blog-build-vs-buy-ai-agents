// Runs IMG.LY's checkPDFX (from @imgly/pdfx-exporter, the version the CE.SDK
// build uses) against any PDF, so all three builds go through the same check.
// Usage: node scripts/check-pdfx.mjs <file.pdf>...
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { checkPDFX } from '@imgly/pdfx-exporter';

for (const file of process.argv.slice(2)) {
  const blob = new Blob([readFileSync(file)], { type: 'application/pdf' });
  const violations = await checkPDFX(blob, 'PDF/X-4');
  console.log(`${basename(file)}: ${violations.length} violation(s)`);
  for (const v of violations) console.log(`  ${v.rule}: ${v.message}`);
}
