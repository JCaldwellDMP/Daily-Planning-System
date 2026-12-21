// Deterministic, dependency-free classic-script assembly. No code transform or runtime imports.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, relative, sep } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(readFileSync(resolve(root,'src/build-manifest.json'),'utf8'));
function readSource(path) {
  const abs = resolve(root, path);
  if (!relative(root, abs).startsWith('src'+sep)) throw new Error('Invalid source path '+path);
  return readFileSync(abs, 'utf8').replace(/\r\n?/g, '\n');
}
function substitute(text, marker, content) {
  if (text.split(marker).length !== 2) throw new Error('Missing or duplicate build marker '+marker);
  return text.replace(marker, () => content);
}
const scripts = manifest.scripts.map(group => group.map(readSource).join(''));
const hashes = scripts.map(body => "'sha256-" + createHash('sha256').update(body,'utf8').digest('base64') + "'");
let html = readSource(manifest.template);
html = substitute(html, '@@DPS_STYLE@@', readSource(manifest.styles));
html = substitute(html, '@@DPS_CSP_HASHES@@', hashes.join(' '));
for (let i=0; i<scripts.length; i++) html = substitute(html, '@@DPS_SCRIPT_'+(i+1)+'@@', scripts[i]);
if (/@@DPS_[A-Z0-9_]+@@/.test(html)) throw new Error('Unresolved build marker');
const target = resolve(root, 'DPS.html');
const args = process.argv.slice(2);
if (args.some(a=>a!=='--check')) throw new Error('Usage: node tools/build-dps.mjs [--check]');
if (args.includes('--check')) {
  if (!readFileSync(target).equals(Buffer.from(html,'utf8'))) throw new Error('DPS.html is stale. Run node tools/build-dps.mjs and commit the generated file.');
  console.log('PASS: DPS.html is identical to the assembled source; '+scripts.length+' CSP hashes generated.');
} else {
  writeFileSync(target,html,'utf8');
  console.log('Built '+target+' ('+Buffer.byteLength(html)+' bytes, '+scripts.length+' CSP hashes).');
}
