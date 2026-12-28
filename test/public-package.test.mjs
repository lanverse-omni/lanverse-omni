// Public packaging and contract smoke tests for the MIT-licensed source export.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=(p,enc='utf8')=>fs.readFileSync(path.join(root,p),enc);
const buf=p=>fs.readFileSync(path.join(root,p));
const exists=p=>fs.existsSync(path.join(root,p));
const pkg=JSON.parse(read('package.json'));
const repo='https://github.com/readysteadyscience/lanverse-omni';
test('public metadata is complete and points to the canonical repository',()=>{
 assert.equal(pkg.name,'@lanverse/dsh-omni');assert.equal(pkg.version,'1.0.0');assert.equal(pkg.license,'MIT');assert.ok(pkg.private===undefined||pkg.private===false);
 assert.equal(pkg.main,'index.js');assert.equal(pkg.type,'module');assert.equal(pkg.repository?.url,repo);assert.equal(pkg.homepage,repo+'#readme');assert.equal(pkg.bugs?.url,repo+'/issues');assert.equal(pkg.publishConfig?.access,'public');
 assert.ok(typeof pkg.author==='string'&&pkg.author.length>0);assert.ok(Array.isArray(pkg.keywords)&&pkg.keywords.includes('dsh-plugin'));assert.equal(pkg.dsh?.bundle?.patch,'./cordis.patch.yml');assert.ok(pkg.engines?.dsh.includes('0.4.0-rc.1'));
 for(const s of ['preinstall','install','postinstall','prepare'])assert.equal(pkg.scripts?.[s],undefined,'install-time script must not exist: '+s);
 for(const [k,v] of Object.entries(pkg.exports)){if(k.includes('*'))continue;assert.ok(exists(v.replace(/^\.\//,'')),'export missing '+k);}assert.ok(exists('locale/en.json')&&exists('locale/zh.json'));
 for(const f of ['index.js','client.js','cordis.patch.yml','icon.png','LICENSE','README.md','VERSIONING.md','ATTRIBUTION.md','CHANGELOG.md','screenshots.json'])assert.ok(exists(f),'missing '+f);
});
test('LICENSE, VERSIONING and attribution notices are present',()=>{
 const lic=read('LICENSE');assert.ok(lic.startsWith('MIT License\n\nCopyright (c) 2026 Lanverse Omni contributors'));assert.ok(lic.includes('THE SOFTWARE IS PROVIDED "AS IS"'));
 const v=read('VERSIONING.md');for(const s of ['1.0.0 → 1.0.1','1.0.2 → 1.1.2','1.1.2 → 1.1.3','1.1.3 → 1.2.3','1.2.3 → 2.2.3','第三位永不归零','never reset'])assert.ok(v.includes(s),'VERSIONING missing '+s);
 const a=read('ATTRIBUTION.md');assert.ok(a.includes('SIL Open Font License'));assert.ok(a.includes('dsh-purge-community'));assert.ok(exists('runtime/task-island/assets/OFL.txt'));assert.ok(read('runtime/task-island/assets/OFL.txt').includes('SIL Open Font License'));
});
test('README is bilingual, references VERSIONING and all declared screenshots',()=>{
 const md=read('README.md');assert.ok(md.includes('# 中文说明'));assert.ok(md.includes('## Installation')&&md.includes('## 安装'));assert.ok(md.includes('[VERSIONING.md](VERSIONING.md)'));assert.ok(md.includes('1.0.0'));assert.ok(md.includes(repo));assert.ok(md.includes('MIT License'));assert.ok(md.includes('SIL Open Font License'));assert.ok(md.includes('0.4.0-rc.1'));
 const shots=JSON.parse(read('screenshots.json'));assert.ok(Array.isArray(shots)&&shots.length>=1&&shots.length<=8);assert.equal(new Set(shots).size,shots.length);for(const rel of shots){assert.ok(/^docs\/screenshots\/[a-z0-9-]+\.png$/.test(rel),'safe relative screenshot path: '+rel);assert.ok(exists(rel),'screenshot missing '+rel);assert.ok(md.includes(rel),'README must reference '+rel);const b=buf(rel);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a','PNG signature');}
});
test('runtime and build inputs are complete; no private top-level trees or source maps',()=>{
 for(const f of ['runtime/task-island/index.js','runtime/task-island/tracker.js','runtime/task-island/assets/OFL.txt','runtime/task-island/assets/task-island-medium.woff2','runtime/memory/index.js','runtime/collab/index.js','runtime/messages/index.js','runtime/vision/m0.js','runtime/history/index.js','runtime/delivery-check/index.js','runtime/workshop/index.js','runtime/worklog/index.js','runtime/memory-restore/index.js','runtime/pricing/deepseek-pricing.js','runtime/progress-rule/index.js','runtime/continuity/index.js','runtime/checkpoints/index.js','runtime/event-rules/index.js','modules/task-island/client.js','modules/task-island/assets/OFL.txt','scripts/build.mjs','src/dashboard.js','src/omni-workbench-118.js','brand/derived/omni-logo-color-256.png','brand/derived/omni-sidebar-mono-badge-256.png','brand/brand-manifest.json','brand/sidebar-mono-110-manifest.json','locale/en.json','locale/zh.json','workspace-compat.js','memory-ledger.js','preferences.js'])assert.ok(exists(f),'missing build/runtime input '+f);
 for(const d of ['evidence','research','dist','archive','.git','.dev'])assert.equal(exists(d),false,'private/forbidden directory must not be exported: '+d);
 const walk=(dir,out=[])=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.name==='node_modules'||e.name==='.git')continue;const p=path.join(dir,e.name);if(e.isDirectory())walk(p,out);else out.push(p);}return out;};const files=walk(root);assert.ok(files.some(p=>p.endsWith('/client.js')));assert.equal(files.some(p=>p.endsWith('.map')),false,'no source maps in public export');assert.equal(files.some(p=>/\.(log|tgz)$/.test(p)||p.endsWith('.DS_Store')),false,'no logs/tarballs/cache files in source export');
});
test('published package file list is minimal and prebuilt runtime is present',()=>{
 const files=pkg.files;for(const x of ['client.js','index.js','runtime/','icon.png','ATTRIBUTION.md','LICENSE','README.md','VERSIONING.md','CHANGELOG.md','screenshots.json','docs/screenshots/'])assert.ok(files.includes(x),'package files should include '+x);for(const x of ['src/','modules/','brand/','scripts/','test/','docs/'])assert.equal(files.includes(x),false,'package files should not ship source/build-only path '+x);
 assert.ok(read('client.js').startsWith('// Generated by scripts/build.mjs'));assert.ok(read('client.js').includes('@lanverse/dsh-omni'));assert.ok(read('client.js').includes('v1.0.0'));assert.ok(read('client.js').includes('data-omni-workbench'));assert.equal(exists('index.js'),true);
 const png=buf('icon.png');assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);
});
test('build check succeeds in a clean public tree',()=>{
 const out=execFileSync(process.execPath,['scripts/build.mjs','--check'],{cwd:root,encoding:'utf8'});assert.equal(out.trim(),'');
});
