import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'kitchen-pages-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'scripts'));
  await copyFile(new URL('../scripts/build-site.mjs', import.meta.url), path.join(root, 'scripts', 'build-site.mjs'));
  const files = {
    'index.html': '<!doctype html><script src="app.js"></script>',
    'app.js': 'globalThis.fixture = true;',
    '.nojekyll': '',
    'THIRD_PARTY_NOTICES.txt': 'Test notice'
  };
  await Promise.all(Object.entries(files).map(([name, text]) => writeFile(path.join(root, name), text)));
  return {
    root,
    build: () => spawnSync(process.execPath, [path.join(root, 'scripts', 'build-site.mjs')], { encoding: 'utf8' })
  };
}

test('packages only runtime assets and removes stale generated files', async t => {
  const { root, build } = await fixture(t);
  await mkdir(path.join(root, '.git'));
  await writeFile(path.join(root, 'live_server.py'), '# Local preview only');
  await mkdir(path.join(root, '_site'));
  await writeFile(path.join(root, '_site', 'obsolete.js'), 'obsolete');

  const result = build();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual((await readdir(path.join(root, '_site'))).sort(),
    ['.nojekyll', 'THIRD_PARTY_NOTICES.txt', 'app.js', 'index.html']);
  assert.equal(await readFile(path.join(root, '_site', 'app.js'), 'utf8'), 'globalThis.fixture = true;');
  assert.equal(await readFile(path.join(root, 'live_server.py'), 'utf8'), '# Local preview only');
});

for (const [name, change] of [
  ['missing script', root => rm(path.join(root, 'app.js'))],
  ['invalid JavaScript', root => writeFile(path.join(root, 'app.js'), 'const =;')],
  ['non-relative script URL', root => writeFile(path.join(root, 'index.html'), '<script src="/app.js"></script>')]
]) {
  test(`rejects ${name} without replacing a previous website`, async t => {
    const { root, build } = await fixture(t);
    await mkdir(path.join(root, '_site'));
    await writeFile(path.join(root, '_site', 'previous.txt'), 'Keep the previous output');
    await change(root);
    const result = build();
    assert.notEqual(result.status, 0);
    assert.equal(await readFile(path.join(root, '_site', 'previous.txt'), 'utf8'), 'Keep the previous output');
  });
}
