// Отдельный сайт «Грантраннерс» для своего домена: берёт из dist/ только страницу
// /grantrunners/ и файлы, на которые она ссылается, и кладёт страницу в корень.
//
//   npm run build:grantrunners              страница закрыта от поиска (noindex)
//   npm run build:grantrunners -- --index   открыта для поиска (только перед запуском)
//
// Результат: dist-grantrunners/ и dist-grantrunners.zip.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(root, 'dist-grantrunners');
const zip = `${out}.zip`;
const index = process.argv.includes('--index');

let html = readFileSync(join(dist, 'grantrunners/index.html'), 'utf8');

if (index) {
  const noindex = /<meta name="robots" content="noindex,nofollow"\s*\/?>/;
  if (!noindex.test(html)) throw new Error('Не найден мета-тег noindex: проверьте разметку');
  html = html.replace(noindex, '');
}

// Все пути в странице и стилях абсолютные, поэтому структура папок сохраняется
const REF = /\/(?:_astro|fonts|grantrunners)\/[\w./@~-]+\.\w+/g;
const files = new Set();
const queue = [...(html.match(REF) ?? [])];

while (queue.length) {
  const ref = queue.pop();
  if (files.has(ref)) continue;
  files.add(ref);
  const source = join(dist, ref);
  if (!existsSync(source)) throw new Error(`Нет файла ${ref} в dist/`);
  if (/\.(css|js)$/.test(ref)) queue.push(...(readFileSync(source, 'utf8').match(REF) ?? []));
}

rmSync(out, { recursive: true, force: true });
rmSync(zip, { force: true });
mkdirSync(out);
for (const ref of files) {
  mkdirSync(dirname(join(out, ref)), { recursive: true });
  copyFileSync(join(dist, ref), join(out, ref));
}
writeFileSync(join(out, 'index.html'), html);
execFileSync('zip', ['-qrX', zip, '.'], { cwd: out });

console.log(`Грантраннерс: index.html и ${files.size} файлов → dist-grantrunners.zip, ${index ? 'открыт для поиска' : 'noindex'}`);
