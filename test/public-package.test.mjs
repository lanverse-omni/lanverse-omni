// Public packaging and contract smoke tests for the MIT-licensed source export.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
// When this source copy lives inside the development workspace (next to public-export/), test that export tree.
// In a public clone / npm checkout there is no nested public-export/, so the repository root itself is tested.
const hereDir=path.dirname(fileURLToPath(import.meta.url));
const parent=path.resolve(hereDir,'..');
const nestedExport=path.join(parent,'public-export','package.json');
const root=fs.existsSync(nestedExport)?path.join(parent,'public-export'):parent;
const read=(p,enc='utf8')=>fs.readFileSync(path.join(root,p),enc);
const buf=p=>fs.readFileSync(path.join(root,p));
const exists=p=>fs.existsSync(path.join(root,p));
const pkg=JSON.parse(read('package.json'));
const repo='https://github.com/lanverse-omni/lanverse-omni';
const FORBIDDEN_NAMES=['evidence','research','dist','archive'];
// Worktree guard: clone-root .git is normal VCS metadata and is allowed (it is never shipped in npm pack).
// Every other forbidden tree/name is still rejected, including nested .git directories.
function inspectPublicTree(rootDir){
 const rootAbs=path.resolve(rootDir);const rootGit=path.resolve(rootAbs,'.git');const forbidden=[];const files=[];
 const walk=dir=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.resolve(dir,e.name);
  if(p===rootGit)continue; // allow only the clone-root .git (directory or worktree pointer file)
  if(e.name==='node_modules')continue; // local dependency install artifact; never part of package files
  if(e.name==='.git'||FORBIDDEN_NAMES.includes(e.name)||e.name.startsWith('.dev')){forbidden.push(path.relative(rootAbs,p));continue;}
  if(e.isDirectory())walk(p);else files.push(p);
 }};
 walk(rootAbs);return {forbidden:[...new Set(forbidden)],files};
}
function forbiddenTrackedFiles(rootDir){
 if(!fs.existsSync(path.join(rootDir,'.git')))return [];
 const tracked=execFileSync('git',['ls-files','-z'],{cwd:rootDir,encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean);
 return tracked.filter(f=>f.split('/').some(seg=>seg==='.git'||seg==='node_modules'||FORBIDDEN_NAMES.includes(seg)||seg.startsWith('.dev')||seg==='.DS_Store')||/\.(map|log|tgz)$/.test(f));
}
test('public metadata is complete and points to the canonical repository',()=>{
 assert.equal(pkg.name,'@lanverse/dsh-omni');assert.equal(pkg.version,'1.1.3');assert.equal(pkg.license,'MIT');assert.ok(pkg.private===undefined||pkg.private===false);
 assert.equal(pkg.main,'index.js');assert.equal(pkg.type,'module');assert.equal(pkg.repository?.url,repo);assert.equal(pkg.homepage,repo+'#readme');assert.equal(pkg.bugs?.url,repo+'/issues');assert.equal(pkg.publishConfig?.access,'public');
 assert.ok(typeof pkg.author==='string'&&pkg.author.length>0);assert.ok(Array.isArray(pkg.keywords)&&pkg.keywords.includes('dsh-plugin'));assert.equal(pkg.dsh?.bundle?.patch,'./cordis.patch.yml');assert.ok(pkg.engines?.dsh.includes('0.4.0-rc.1')&&pkg.engines?.dsh.includes('0.4.0-rc.2'));
 for(const s of ['preinstall','install','postinstall','prepare'])assert.equal(pkg.scripts?.[s],undefined,'install-time script must not exist: '+s);
 for(const [k,v] of Object.entries(pkg.exports)){if(k.includes('*'))continue;assert.ok(exists(v.replace(/^\.\//,'')),'export missing '+k);}assert.ok(exists('locale/en.json')&&exists('locale/zh.json'));
 for(const f of ['index.js','client.js','cordis.patch.yml','icon.png','LICENSE','README.md','VERSIONING.md','ATTRIBUTION.md','CHANGELOG.md','screenshots.json'])assert.ok(exists(f),'missing '+f);
 const oldOwner='ready'+'steadyscience';
 for(const f of ['README.md','package.json','CHANGELOG.md','VERSIONING.md','ATTRIBUTION.md','screenshots.json'])assert.equal(read(f).includes(oldOwner),false,'old repository owner must not remain in public file '+f);
 assert.ok(read('README.md').includes(repo)&&read('README.md').includes(repo+'/issues'));
});
test('LICENSE, VERSIONING and attribution notices are present',()=>{
 const lic=read('LICENSE');assert.ok(lic.startsWith('MIT License\n\nCopyright (c) 2026 Lanverse Omni contributors'));assert.ok(lic.includes('THE SOFTWARE IS PROVIDED "AS IS"'));
 const v=read('VERSIONING.md');for(const s of ['1.0.0 → 1.0.1','1.0.2 → 1.1.2','1.1.2 → 1.1.3','1.1.3 → 1.2.3','1.2.3 → 2.2.3','第三位永不归零','never reset'])assert.ok(v.includes(s),'VERSIONING missing '+s);
 const a=read('ATTRIBUTION.md');assert.ok(a.includes('SIL Open Font License'));assert.ok(a.includes('dsh-purge-community'));assert.ok(exists('runtime/task-island/assets/OFL.txt'));assert.ok(read('runtime/task-island/assets/OFL.txt').includes('SIL Open Font License'));
});
test('README is bilingual, references VERSIONING and all declared screenshots',()=>{
 const md=read('README.md');assert.ok(md.includes('# 中文说明'));assert.ok(md.includes('## Installation')&&md.includes('## 安装'));assert.ok(md.includes('[VERSIONING.md](VERSIONING.md)'));assert.ok(md.includes('1.1.3'));assert.ok(md.includes(repo));assert.ok(md.includes('MIT License'));assert.ok(md.includes('SIL Open Font License'));assert.ok(md.includes('0.4.0-rc.2'));
 const shots=JSON.parse(read('screenshots.json'));assert.ok(Array.isArray(shots)&&shots.length>=1&&shots.length<=8);assert.equal(new Set(shots).size,shots.length);for(const rel of shots){assert.ok(/^docs\/screenshots\/[a-z0-9-]+\.png$/.test(rel),'safe relative screenshot path: '+rel);assert.ok(exists(rel),'screenshot missing '+rel);assert.ok(md.includes(rel),'README must reference '+rel);const b=buf(rel);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a','PNG signature');}
});
test('runtime and build inputs are complete; no private trees, nested git, or source maps',()=>{
 for(const f of ['runtime/task-island/index.js','runtime/task-island/tracker.js','runtime/task-island/assets/OFL.txt','runtime/task-island/assets/task-island-medium.woff2','runtime/memory/index.js','runtime/collab/index.js','runtime/messages/index.js','runtime/vision/m0.js','runtime/history/index.js','runtime/delivery-check/index.js','runtime/workshop/index.js','runtime/worklog/index.js','runtime/memory-restore/index.js','runtime/update-check/index.js','runtime/pricing/deepseek-pricing.js','runtime/progress-rule/index.js','runtime/continuity/index.js','runtime/checkpoints/index.js','runtime/event-rules/index.js','modules/task-island/client.js','modules/task-island/assets/OFL.txt','scripts/build.mjs','src/dashboard.js','src/omni-workbench-118.js','brand/derived/omni-logo-color-256.png','brand/derived/omni-sidebar-mono-badge-256.png','brand/brand-manifest.json','brand/sidebar-mono-110-manifest.json','locale/en.json','locale/zh.json','workspace-compat.js','memory-ledger.js','preferences.js'])assert.ok(exists(f),'missing build/runtime input '+f);
 const tree=inspectPublicTree(root);
 assert.deepEqual(tree.forbidden,[],'private/forbidden entries must not be exported (clone-root .git is allowed): '+tree.forbidden.join(', '));
 assert.deepEqual(forbiddenTrackedFiles(root),[],'tracked files must not include private/forbidden/source-map/log paths, even when .git exists');
 assert.ok(tree.files.some(p=>p.endsWith('/client.js')));assert.equal(tree.files.some(p=>p.endsWith('.map')),false,'no source maps in public export');assert.equal(tree.files.some(p=>/\.(log|tgz)$/.test(p)||p.endsWith('.DS_Store')),false,'no logs/tarballs/cache files in source export');
});
test('guard still rejects real forbidden trees when clone-root .git exists',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'omni-public-guard-'));
 try{
  fs.mkdirSync(path.join(tmp,'.git'));fs.mkdirSync(path.join(tmp,'src'));fs.writeFileSync(path.join(tmp,'src','ok.js'),'');
  assert.deepEqual(inspectPublicTree(tmp).forbidden,[],'root .git must be allowed');
  fs.mkdirSync(path.join(tmp,'evidence'));
  assert.ok(inspectPublicTree(tmp).forbidden.includes('evidence'),'evidence must still be rejected with .git present');
  fs.rmSync(path.join(tmp,'evidence'),{recursive:true,force:true});
  fs.mkdirSync(path.join(tmp,'src','.git'));
  assert.ok(inspectPublicTree(tmp).forbidden.includes(path.join('src','.git')),'nested .git must be rejected');
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
test('published package file list is minimal and prebuilt runtime is present',()=>{
 const files=pkg.files;for(const x of ['client.js','index.js','runtime/','icon.png','ATTRIBUTION.md','LICENSE','README.md','VERSIONING.md','CHANGELOG.md','screenshots.json','docs/screenshots/'])assert.ok(files.includes(x),'package files should include '+x);for(const x of ['src/','modules/','brand/','scripts/','test/','docs/'])assert.equal(files.includes(x),false,'package files should not ship source/build-only path '+x);
 assert.ok(read('client.js').startsWith('// Generated by scripts/build.mjs'));assert.ok(read('client.js').includes('@lanverse/dsh-omni'));assert.ok(read('client.js').includes('v1.1.3'));assert.ok(read('client.js').includes('data-omni-workbench'));assert.equal(exists('index.js'),true);
 const png=buf('icon.png');assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);
});
test('build check succeeds in a clean public tree',()=>{
 const out=execFileSync(process.execPath,['scripts/build.mjs','--check'],{cwd:root,encoding:'utf8'});assert.equal(out.trim(),'');
});
