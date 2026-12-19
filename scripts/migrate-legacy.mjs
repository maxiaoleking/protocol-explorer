import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const LEGACY_ROOT = process.env.LEGACY_CAPTURES_DIR || '';
const OUT_DIR = path.resolve(process.cwd(), 'src/data');

if (!LEGACY_ROOT || !fs.existsSync(path.join(LEGACY_ROOT, 'captures.js'))) {
  console.error('Set LEGACY_CAPTURES_DIR to a directory containing captures.js before running this script.');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

function loadWindowGlobal(filePath, globalName) {
  const code = fs.readFileSync(filePath, 'utf-8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: filePath });
  return sandbox.window[globalName];
}

try {
  const captures = loadWindowGlobal(path.join(LEGACY_ROOT, 'captures.js'), 'CAPTURES');
  const scenes = (captures?.scenes || []).map((s, idx) => ({
    id: s.id || `cap-${idx}`,
    name: s.name || s.meta?.file || `Capture ${idx + 1}`,
    family: s.family || s.category || s.group || 'Other',
    file: s.meta?.file || s.file || '',
    rel: s.meta?.rel || s.rel || '',
    md5: s.meta?.md5 || s.md5 || '',
    accent: s.accent || '#38bdf8',
    summary: s.summary || '',
    stepCount: (s.steps || []).length,
    nodeCount: (s.nodes || []).length,
    nodes: s.nodes || [],
    links: s.links || [],
    steps: s.steps || [],
  }));

  const outPath = path.join(OUT_DIR, 'legacyCaptures.json');
  fs.writeFileSync(outPath, JSON.stringify({ count: scenes.length, scenes }, null, 2));
  console.log(`Migrated ${scenes.length} legacy captures -> ${outPath}`);
} catch (err) {
  console.error('Failed to migrate captures.js:', err.message);
  fs.writeFileSync(
    path.join(OUT_DIR, 'legacyCaptures.json'),
    JSON.stringify({ count: 0, scenes: [] }, null, 2),
  );
}
