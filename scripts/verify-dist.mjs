/**
 * Post-build sanity check for the loadable extension in dist/.
 * Verifies manifest references resolve, required files exist, and no
 * preview-only code leaked into the production bundle.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dist = resolve('dist');
const errors = [];

const fail = (message) => errors.push(message);

if (!existsSync(dist)) {
  console.error('dist/ is missing — run `npm run build` first.');
  process.exit(1);
}

const manifestPath = join(dist, 'manifest.json');
if (!existsSync(manifestPath)) {
  fail('manifest.json is missing');
} else {
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    fail(`manifest.json is not valid JSON: ${err.message}`);
  }

  if (manifest) {
    if (manifest.manifest_version !== 3) fail('manifest_version must be 3');
    for (const key of ['offline_enabled']) {
      if (key in manifest) fail(`manifest has non-extension key "${key}"`);
    }
    if (manifest.host_permissions?.length) fail('host_permissions should not be requested');

    const referenced = [
      manifest.background?.service_worker,
      manifest.side_panel?.default_path,
      ...Object.values(manifest.icons || {}),
      ...Object.values(manifest.action?.default_icon || {}),
    ].filter(Boolean);

    for (const file of referenced) {
      if (!existsSync(join(dist, file))) fail(`manifest references missing file: ${file}`);
    }
  }
}

const assetsDir = join(dist, 'assets');
if (!existsSync(assetsDir)) {
  fail('assets/ directory is missing');
} else {
  for (const name of readdirSync(assetsDir)) {
    const path = join(assetsDir, name);
    if (statSync(path).isFile() && /\.(js|css)$/.test(name)) {
      const text = readFileSync(path, 'utf8');
      if (text.includes('paneflow-preview')) fail(`preview shim leaked into assets/${name}`);
    }
  }
}

const sw = join(dist, 'service-worker.js');
if (existsSync(sw) && /import\s+.*from\s+['"]\.\//.test(readFileSync(sw, 'utf8'))) {
  // The SW is emitted as a self-contained chunk; relative imports would still
  // work, but keeping it single-file makes startup deterministic.
  fail('service-worker.js unexpectedly imports another chunk');
}

if (errors.length) {
  console.error(`Extension verification failed:\n  - ${errors.join('\n  - ')}`);
  process.exit(1);
}

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
};
walk(dist);
console.log(`Extension verified: ${files.length} files in dist/, manifest clean, no preview code.`);
