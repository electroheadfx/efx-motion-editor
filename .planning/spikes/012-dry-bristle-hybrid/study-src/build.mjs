import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(dir, 'dist');

execFileSync(path.join(dir, 'node_modules/.bin/vite'), ['build'], {
  cwd: dir,
  stdio: 'inherit',
});

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

html = html.replace(/<script([^>]*)><\/script>/g, (tag) => {
  const src = /src="([^"]+)"/.exec(tag)?.[1];
  if (!src) return tag;
  const code = fs.readFileSync(path.join(dist, src), 'utf8');
  return `<script type="module">\n${code}\n</script>`;
});

html = html.replace(/<link[^>]*>/g, (tag) => {
  const rel = /rel="([^"]+)"/.exec(tag)?.[1];
  const href = /href="([^"]+)"/.exec(tag)?.[1];
  if (rel === 'stylesheet' && href) {
    const css = fs.readFileSync(path.join(dist, href), 'utf8');
    return `<style>\n${css}\n</style>`;
  }
  if (rel === 'modulepreload') return '';
  return tag;
});

fs.writeFileSync(path.join(dist, 'index.html'), html);
console.log('dist/index.html is self-contained');
