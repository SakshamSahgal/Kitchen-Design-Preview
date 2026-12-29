import { copyFile, lstat, mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '_site');
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)]
  .map(match => match[1]);

if (!scripts.length) throw new Error('index.html must reference the viewer scripts.');
for (const script of scripts) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.js$/.test(script)) {
    throw new Error(`Expected a relative, root-level script filename: ${script}`);
  }
  const source = await readFile(path.join(root, script), 'utf8');
  new Script(source, { filename: script });
}

const files = [...new Set(['index.html', '.nojekyll', 'THIRD_PARTY_NOTICES.txt', ...scripts])];
for (const file of files) {
  const stat = await lstat(path.join(root, file));
  if (!stat.isFile()) throw new Error(`Website assets must be regular files: ${file}`);
}

const existing = await lstat(output).catch(error => {
  if (error.code !== 'ENOENT') throw error;
});
if (existing && (!existing.isDirectory() || existing.isSymbolicLink())) {
  throw new Error('Refusing to replace _site: expected a generated directory, not a file or link.');
}
await rm(output, { recursive: true, force: true });
await mkdir(output);
await Promise.all(files.map(file => copyFile(path.join(root, file), path.join(output, file))));
console.log(`Prepared ${files.length} static website files in ${output}`);
