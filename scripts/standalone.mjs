import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dist = resolve('dist');
let html = readFileSync(resolve(dist, 'index.html'), 'utf8');
html = html.replace(/<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/g, (_, src) => {
  const js = readFileSync(resolve(dist, src), 'utf8').replace(/<\/script/gi, '<\\/script');
  return '<script type="module">' + js + '</script>';
});
html = html.replace(/<link rel="stylesheet"[^>]* href="([^"]+)"[^>]*>/g, (_, src) =>
  '<style>' + readFileSync(resolve(dist, src), 'utf8') + '</style>');
writeFileSync(resolve(dist, 'folio.html'), html);
console.log('Standalone notebook written to dist/folio.html');
