// Deterministic, dependency-free classic-script assembly. No code transform or runtime imports.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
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
if (!Array.isArray(manifest.scripts) || manifest.scripts.length !== 6 || manifest.scripts.some(group => !Array.isArray(group) || !group.length)) throw new Error('Expected six nonempty script groups');
const appPaths = manifest.scripts[5];
if (new Set(appPaths).size !== appPaths.length || appPaths.some(path=>!/^src\/app\/[^]+\.(js|jsfrag)$/.test(path))) throw new Error('Duplicate or invalid application path in manifest');
function sourceFiles(dir) {
  return readdirSync(resolve(root,dir),{withFileTypes:true}).flatMap(e=>{
    const path=dir+'/'+e.name;
    return e.isDirectory()?sourceFiles(path):/\.(js|jsfrag)$/.test(path)?[path]:[];
  });
}
if (JSON.stringify(sourceFiles('src/app').sort())!==JSON.stringify([...appPaths].sort())) throw new Error('Application source files and manifest disagree');
const fragments=manifest.scripts.map(group=>group.map(path=>({path,code:readSource(path)})));
for (const {path,code} of fragments[5]) if (path.endsWith('.js')) {
  try { new Function(code); } catch(e) { throw new Error('Invalid complete source '+path+': '+e.message); }
}
const scripts = fragments.map(group=>group.map(file=>file.code).join(''));
for (let i=0;i<scripts.length;i++) {
  try { new Function(scripts[i]); } catch(e) { throw new Error('Invalid assembled script '+(i+1)+': '+e.message); }
}
const hashes = scripts.map(body => "'sha256-" + createHash('sha256').update(body,'utf8').digest('base64') + "'");
let html = readSource(manifest.template);
html = substitute(html, '@@DPS_STYLE@@', readSource(manifest.styles));
html = substitute(html, '@@DPS_CSP_HASHES@@', hashes.join(' '));
const lineMap=[];
for (let i=0; i<scripts.length; i++) {
  const marker='@@DPS_SCRIPT_'+(i+1)+'@@';
  const offset=html.indexOf(marker);
  if(offset<0) throw new Error('Missing '+marker);
  let line=html.slice(0,offset).split('\n').length;
  for(const {path,code} of fragments[i]){
    const count=code.split('\n').length-1;
    lineMap.push({path,startLine:line,endLine:line+count-(code.endsWith('\n')?1:0)});
    line+=count;
  }
  html=substitute(html,marker,scripts[i]);
}
if (/@@DPS_[A-Z0-9_]+@@/.test(html)) throw new Error('Unresolved build marker');
const target = resolve(root, 'DPS.html');
const args = process.argv.slice(2);
if (args.some(a=>!['--check','--map'].includes(a))) throw new Error('Usage: node tools/build-dps.mjs [--check|--map]');
if (args.includes('--map')) {
  if (!readFileSync(target).equals(Buffer.from(html,'utf8'))) throw new Error('DPS.html is stale; build it before requesting line ranges');
  for(const row of lineMap) console.log(row.startLine+'-'+row.endLine+'\t'+row.path);
} else if (args.includes('--check')) {
  if (!readFileSync(target).equals(Buffer.from(html,'utf8'))) throw new Error('DPS.html is stale. Run node tools/build-dps.mjs and commit the generated file.');
  console.log('PASS: DPS.html is identical to the assembled source; '+scripts.length+' CSP hashes generated; '+appPaths.length+' application source files verified.');
} else {
  writeFileSync(target,html,'utf8');
  console.log('Built '+target+' ('+Buffer.byteLength(html)+' bytes, '+scripts.length+' CSP hashes).');
}
