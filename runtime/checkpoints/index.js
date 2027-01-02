// DEV-115 · 0.38.0 explicit local file restore points. Own private content-addressed repository; never auto snapshots, never writes project except confirmed atomic restore.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import zlib from 'node:zlib';import {createHash,randomBytes} from 'node:crypto';import {workspaceMainDirectory} from '../../workspace-compat.js';
export const CHECKPOINT_SCHEMA='lanverse-omni.file-checkpoint.v1',CHECKPOINT_PATH='/api/dsh-omni/file-checkpoint',CHECKPOINT_TOOL='omni_file_checkpoint';
export const CHECKPOINT_LIMITS=Object.freeze({maxFileBytes:2*1024*1024,maxFiles:4000,maxDepth:24,maxPathLength:512,maxRepoBytes:128*1024*1024,maxCheckpointsPerWorkspace:20,previewTtlMs:5*60*1000,maxTextBytes:5*1024*1024});
const PROCESS_HELD_LOCKS=new Set();
const EX_DIR_NAMES=new Set(['.git','node_modules','.next','.nuxt','.cache','.turbo','.parcel-cache','.dsh','.venv','venv','__pycache__','coverage','dist','build','out','target','.gradle','.idea']);const EX_FILE_NAMES=new Set(['.DS_Store','Thumbs.db','.npmrc','.netrc','.git-credentials','id_rsa','id_ed25519','.env']);const SECRET_EXT=/\.(?:pem|key|p12|pfx|jks|keystore|cer|crt|der|kdbx|gpg|pgp|age|asc)$/i;const SECRET_NAME=/(?:^\.env(?:\.|$)|(?:^|[._-])(?:secret|secrets|credential|credentials|token|tokens)(?:[._-]|$)|^\.envrc$|^\.vault|^vault\.)/i;
const sha=b=>createHash('sha256').update(b).digest('hex');const shaText=s=>sha(Buffer.from(String(s),'utf8'));const jsonClone=o=>JSON.parse(JSON.stringify(o));const isObj=v=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v);const err=(code,msg,extra={})=>Object.assign(new Error(msg),{code,...extra});
function safeJsonWrite(file,obj,fault){const tmp=file+'.tmp-'+process.pid+'-'+randomBytes(6).toString('hex');let fd;try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(obj));fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fault?.('manifest-rename',{path:file});fs.renameSync(tmp,file);}catch(e){try{fd!==undefined&&fs.closeSync(fd)}catch{}try{fs.unlinkSync(tmp)}catch{}throw e;}}
function ensurePrivateDir(dir){try{const st=fs.lstatSync(dir);if(!st.isDirectory()||st.isSymbolicLink())throw err('REPO_UNSAFE','repository path is not a plain directory');fs.chmodSync(dir,0o700);}catch(e){if(e.code!=='ENOENT')throw e;fs.mkdirSync(dir,{recursive:true,mode:0o700});fs.chmodSync(dir,0o700);}}
function normalizeRel(rel){if(typeof rel!=='string'||!rel||rel.length>CHECKPOINT_LIMITS.maxPathLength||rel.includes('\0')||rel.includes('\\')||rel.startsWith('/')||/^[A-Za-z]:/.test(rel))throw err('INVALID_PATH','invalid relative path');const parts=rel.split('/');if(parts.some(p=>!p||p==='.'||p==='..'))throw err('INVALID_PATH','path traversal or empty component rejected');if(parts.length>CHECKPOINT_LIMITS.maxDepth)throw err('INVALID_PATH','path too deep');return parts.join('/');}
function reasonForName(rel,isDir=false){const parts=rel.split('/'),base=parts[parts.length-1];if(parts.some(p=>EX_DIR_NAMES.has(p)))return 'excluded-dir';if(isDir&&(SECRET_NAME.test(base)||/^\.(?:ssh|aws|gnupg|kube|azure|gcloud)$/i.test(base)))return 'sensitive';if(!isDir&&(SECRET_EXT.test(base)||SECRET_NAME.test(base)||EX_FILE_NAMES.has(base)||/^\.env/i.test(base)))return 'sensitive';return null;}
function isProbablyBinary(buf){if(buf.includes(0))return true;const n=Math.min(buf.length,8192);let ctrl=0;for(let i=0;i<n;i++){const b=buf[i];if(b===9||b===10||b===13)continue;if(b<32||b===127)ctrl++;}return n>0&&ctrl/n>0.08;}
function walkRoot(root,{repoDir=null,limits=CHECKPOINT_LIMITS}={}){const rootReal=fs.realpathSync(root);const stRoot=fs.lstatSync(rootReal);if(!stRoot.isDirectory()||stRoot.isSymbolicLink())throw err('ROOT_UNSAFE','workspace root must be a real directory');const repoReal=(()=>{try{return fs.realpathSync(repoDir)}catch{return path.resolve(repoDir||'')}})();const entries=[],excluded=[];let count=0,bytes=0;
 function walk(abs,rel,depth){if(depth>limits.maxDepth){excluded.push({path:rel||'.',reason:'max-depth'});return;}let names;try{names=fs.readdirSync(abs).sort();}catch(e){throw err('READ_FAILED','cannot read directory '+(rel||'.'),{cause:e?.code});}for(const name of names){const childRel=rel?rel+'/'+name:name,childAbs=path.join(abs,name);if(childRel.length>limits.maxPathLength){excluded.push({path:childRel.slice(0,120),reason:'path-too-long'});continue;}if(path.resolve(childAbs)===repoReal||path.resolve(childAbs).startsWith(repoReal+path.sep)){excluded.push({path:childRel,reason:'own-repository'});continue;}let lst;try{lst=fs.lstatSync(childAbs);}catch(e){excluded.push({path:childRel,reason:'stat-failed'});continue;}const nameReason=reasonForName(childRel,lst.isDirectory());if(nameReason){excluded.push({path:childRel,reason:nameReason});continue;}if(lst.isSymbolicLink()){excluded.push({path:childRel,reason:'symlink'});continue;}if(lst.isDirectory()){walk(childAbs,childRel,depth+1);continue;}if(!lst.isFile()){excluded.push({path:childRel,reason:'not-regular-file'});continue;}if(lst.nlink>1){excluded.push({path:childRel,reason:'hardlink'});continue;}if(lst.size>limits.maxFileBytes){excluded.push({path:childRel,reason:'too-large',size:lst.size});continue;}if(lst.size>limits.maxTextBytes){excluded.push({path:childRel,reason:'too-large-text',size:lst.size});continue;}if(++count>limits.maxFiles)throw err('TOO_MANY_FILES','snapshot file count exceeds limit');let buf;try{const fd=fs.openSync(childAbs,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);try{const fst=fs.fstatSync(fd);if(!fst.isFile()||fst.dev!==lst.dev||fst.ino!==lst.ino||fst.nlink>1)throw err('CONCURRENT_CHANGE','file changed during scan');buf=fs.readFileSync(fd);const after=fs.fstatSync(fd);if(after.size!==buf.length||after.mtimeMs!==fst.mtimeMs||after.ino!==fst.ino)throw err('CONCURRENT_CHANGE','file changed while reading');}finally{fs.closeSync(fd);}}catch(e){if(e.code==='CONCURRENT_CHANGE')throw e;excluded.push({path:childRel,reason:'read-failed'});continue;}if(isProbablyBinary(buf)){excluded.push({path:childRel,reason:'binary',size:buf.length});continue;}const digest=sha(buf);entries.push({path:childRel,size:buf.length,mode:lst.mode&0o777,sha256:digest,mtimeMs:Math.trunc(lst.mtimeMs)});bytes+=buf.length;}}
 walk(rootReal,'',0);return {rootReal,entries,excluded,summary:{files:entries.length,bytes,excluded:excluded.length}};}
function cmpRel(a,b){return a.path<b.path?-1:a.path>b.path?1:0;}
function currentMap(walk){return new Map(walk.entries.map(e=>[e.path,e]));}
function diffMaps(base,current){const changes=[];for(const [p,b] of base){const c=current.get(p);if(!c)changes.push({path:p,status:'deleted',baseline:b});else if(c.sha256!==b.sha256||c.mode!==b.mode)changes.push({path:p,status:'modified',baseline:b,current:c,hashChanged:c.sha256!==b.sha256,modeChanged:c.mode!==b.mode});else changes.push({path:p,status:'unchanged',baseline:b,current:c});}for(const [p,c] of current)if(!base.has(p))changes.push({path:p,status:'current-only',current:c});return changes.sort(cmpRel);}
function safeTarget(rootReal,rel,{allowMissingLeaf=false}={}){rel=normalizeRel(rel);const parts=rel.split('/');let cur=rootReal;for(let i=0;i<parts.length;i++){cur=path.join(cur,parts[i]);let st;try{st=fs.lstatSync(cur);}catch(e){if(e.code==='ENOENT'&&(allowMissingLeaf||i<parts.length-1)){return {target:path.join(rootReal,...parts),missingFrom:i,exists:false};}throw err('TARGET_MISSING','target state mismatch');}if(st.isSymbolicLink())throw err('SYMLINK_REJECTED','symlink component rejected: '+rel);if(i<parts.length-1){if(!st.isDirectory())throw err('NOT_DIRECTORY','non-directory parent');}else if(!allowMissingLeaf&&!st.isFile())throw err('NOT_REGULAR','target is not regular file');}const resolved=path.resolve(cur);if(resolved!==rootReal&&!resolved.startsWith(rootReal+path.sep))throw err('ROOT_ESCAPE','target outside root');return {target:resolved,exists:true};}
function readRegularNoFollow(abs,rootReal){safeTarget(rootReal,path.relative(rootReal,abs),{allowMissingLeaf:false});const lst=fs.lstatSync(abs);const fd=fs.openSync(abs,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);try{const fst=fs.fstatSync(fd);if(!fst.isFile()||fst.ino!==lst.ino||fst.dev!==lst.dev)throw err('CONCURRENT_CHANGE','target swapped');const buf=fs.readFileSync(fd),after=fs.fstatSync(fd);if(after.ino!==fst.ino||after.size!==buf.length||after.mtimeMs!==fst.mtimeMs)throw err('CONCURRENT_CHANGE','target changed');return {buf,mode:lst.mode&0o777,sha256:sha(buf),size:buf.length,ino:lst.ino,mtimeMs:lst.mtimeMs};}finally{fs.closeSync(fd);}}
function fsyncDir(dir){try{const fd=fs.openSync(dir,'r');try{fs.fsyncSync(fd)}finally{fs.closeSync(fd)}}catch{}}
export function createFileCheckpointService(ctx,options={}){const now=options.now||Date.now,limits={...CHECKPOINT_LIMITS,...(options.limits||{})},fault=typeof options.fault==='function'?options.fault:null;const repoDir=options.repoDir||path.join(process.env.DSH_HOME||path.join(os.homedir(),'.dsh'),'lanverse-omni','file-checkpoints-v1');const objectsDir=path.join(repoDir,'objects'),snapshotsDir=path.join(repoDir,'snapshots'),previewsDir=path.join(repoDir,'previews'),journalsDir=path.join(repoDir,'journals'),lockFile=path.join(repoDir,'checkpoints.lock');let ready=false,errorCode=null,stopped=false;const stats={snapshotsCreated:0,restores:0,rollbacks:0,deletes:0,lastError:null};
 function ensureLayout(){
if(ready)return;
ensurePrivateDir(repoDir);
for(const d of [objectsDir,snapshotsDir,previewsDir,journalsDir])ensurePrivateDir(d);
ready=true;
}
function cleanupExpiredPreviews(){
let names=[];
try{names=fs.readdirSync(previewsDir);}catch{return;}
for(const name of names){
if(!name.endsWith('.json'))continue;
const p=path.join(previewsDir,name);
let remove=false;
try{
const st=fs.lstatSync(p);
if(st.isSymbolicLink()||!st.isFile())continue;
const pd=JSON.parse(fs.readFileSync(p,'utf8'));
if(!isObj(pd)||typeof pd.expiresAt!=='number'||!Number.isFinite(pd.expiresAt)||pd.expiresAt<now())remove=true;
}catch{remove=true;}
if(remove){try{fs.unlinkSync(p);}catch{}}
}
}
function init(){ensureLayout();try{cleanupExpiredPreviews();}catch{}}
 const LOCK_STALE_MS=options.lockStaleMs??10*60*1000;const reclaimFile=lockFile+'.reclaim';
 function lockInfoStale(info,fileMtimeMs){
const host=typeof info?.hostname==='string'?info.hostname:null,pid=info?.pid,at=Number.isFinite(info?.at)?info.at:null,sameHost=host===null||host===os.hostname();
if(sameHost&&Number.isSafeInteger(pid)&&pid>0){
if(pid===process.pid){
if(typeof info?.token==='string'&&PROCESS_HELD_LOCKS.has(info.token))return false;
// Same PID but this process does not currently hold that token: a leftover lock from a prior process with a recycled PID. Fall through to lock-age judgement instead of process.kill(self,0).
}else{
try{process.kill(pid,0);return false;
}catch(e){if(e?.code==='ESRCH')return true;return false;}
}
}
if(at!==null)return now()-at>=LOCK_STALE_MS;
return Number.isFinite(fileMtimeMs)&&now()-fileMtimeMs>=LOCK_STALE_MS;
}
 function lockState(file){try{const st=fs.lstatSync(file);if(st.isSymbolicLink()||!st.isFile())return {exists:true,stale:false,unsafe:true};let info=null;try{info=JSON.parse(fs.readFileSync(file,'utf8'));}catch{}return {exists:true,stale:lockInfoStale(info,st.mtimeMs),info};}catch(e){if(e?.code==='ENOENT')return {exists:false,stale:false};return {exists:true,stale:false};}}
 function tryCreateLock(file){
const fd=fs.openSync(file,'wx',0o600);
const token=randomBytes(8).toString('hex');
try{
fs.writeFileSync(fd,JSON.stringify({hostname:os.hostname(),pid:process.pid,at:now(),token}));
PROCESS_HELD_LOCKS.add(token);
}
catch(e){
try{fs.closeSync(fd)}catch{}
try{fs.unlinkSync(file)}catch{}
throw e;
}
return {fd,token};
}
 function tryClearStaleLock(){let rfd;try{rfd=fs.openSync(reclaimFile,'wx',0o600);}catch(e){if(e?.code==='EEXIST'){const rs=lockState(reclaimFile);if(rs.exists&&rs.stale){try{fs.unlinkSync(reclaimFile)}catch{}}return false;}throw e;}try{try{fs.writeFileSync(rfd,JSON.stringify({hostname:os.hostname(),pid:process.pid,at:now()}));}catch{}const state=lockState(lockFile);if(!state.exists)return true;if(!state.stale)return false;try{fs.unlinkSync(lockFile);return true;}catch(e){return e?.code==='ENOENT';}}finally{try{fs.closeSync(rfd)}catch{};try{fs.unlinkSync(reclaimFile)}catch{}}}
 function withLock(fn){
init();
let held=null;
for(let attempt=0;attempt<4&&held===null;attempt++){
try{held=tryCreateLock(lockFile);}
catch(e){
if(e?.code!=='EEXIST')throw e;
const cleared=tryClearStaleLock();
if(!cleared&&attempt>=2)throw err('LOCKED','another checkpoint operation is in progress');
}
}
if(held===null)throw err('LOCKED','another checkpoint operation is in progress');
try{
return fn();
}finally{
try{fs.closeSync(held.fd)}catch{}
PROCESS_HELD_LOCKS.delete(held.token);
try{
const st=lockState(lockFile);
if(st.exists&&st.info?.token===held.token)fs.unlinkSync(lockFile);
}catch{}
}
}
 function workspaces(){try{const l=ctx?.workspaceRegistry?.list?.();return Array.isArray(l)?l.filter(w=>w&&typeof w.id==='string'):[]}catch{return[]}}
 function resolveWorkspace(id){const w=workspaces().find(x=>x.id===id);if(!w)throw err('WORKSPACE_NOT_FOUND','unknown workspace');const root=workspaceMainDirectory(ctx,w);if(typeof root!=='string'||!root)throw err('ROOT_UNAVAILABLE','workspace has no canonical directory');let real;try{real=fs.realpathSync(root)}catch{throw err('ROOT_UNAVAILABLE','workspace root missing');}return {w,root:real};}
 function objectPath(hash){return path.join(objectsDir,hash.slice(0,2),hash.slice(2));}
 function readObject(hash){if(!/^[a-f0-9]{64}$/.test(hash))throw err('OBJECT_CORRUPT','bad object id');const p=objectPath(hash);let buf;try{buf=fs.readFileSync(p);const raw=zlib.inflateRawSync(buf);if(sha(raw)!==hash)throw Error('digest');return raw;}catch(e){throw err('OBJECT_CORRUPT','content object unavailable or corrupt',{object:hash});}}
 function writeObject(buf,added,preComp=null){
const hash=sha(buf),p=objectPath(hash);
if(fs.existsSync(p)){
try{
const old=zlib.inflateRawSync(fs.readFileSync(p));
if(sha(old)!==hash)throw Error('corrupt');
return {hash,added:false,bytes:0};
}
catch{throw err('OBJECT_CORRUPT','existing object fails integrity check');}
}
const dir=path.dirname(p);
fs.mkdirSync(dir,{recursive:true,mode:0o700});
fs.chmodSync(dir,0o700);
const comp=preComp||zlib.deflateRawSync(buf,{level:9});
const tmp=p+'.tmp-'+process.pid+'-'+randomBytes(4).toString('hex');
let fd;
try{
fault?.('object-write',{hash});
fd=fs.openSync(tmp,'wx',0o600);
fs.writeFileSync(fd,comp);
fs.fsyncSync(fd);
fs.closeSync(fd);
fd=undefined;
fs.renameSync(tmp,p);
added.push(p);
return {hash,added:true,bytes:comp.length};
}
catch(e){
try{fd!==undefined&&fs.closeSync(fd)}catch{}
try{fs.unlinkSync(tmp)}catch{}
throw e;
}
}
 function repoUsage(){let bytes=0,objects=0;try{for(const d of fs.readdirSync(objectsDir)){const dp=path.join(objectsDir,d);let st;try{st=fs.lstatSync(dp)}catch{continue}if(!st.isDirectory())continue;for(const f of fs.readdirSync(dp)){try{const s=fs.lstatSync(path.join(dp,f));if(s.isFile()){bytes+=s.size;objects++;}}catch{}}}}catch{}let snapshots=0;try{snapshots=fs.readdirSync(snapshotsDir).filter(x=>x.endsWith('.json')).length}catch{}return {bytes,objects,snapshots};}
 function loadManifest(id){if(typeof id!=='string'||!/^cp-[a-z0-9-]{6,80}$/.test(id))throw err('INVALID_SNAPSHOT','invalid snapshot id');const file=path.join(snapshotsDir,id+'.json');let m;try{m=JSON.parse(fs.readFileSync(file,'utf8'));}catch{throw err('SNAPSHOT_NOT_FOUND','snapshot not found');}if(!isObj(m)||m.schema!==CHECKPOINT_SCHEMA||m.snapshotId!==id||!Array.isArray(m.entries))throw err('MANIFEST_CORRUPT','snapshot manifest invalid');return {manifest:m,file};}
 function makeSnapshotLocked({workspaceId,sessionId='',type='manual',rootInfo=null,id=null,preRestoreFor=null}={}){
const info=rootInfo||resolveWorkspace(workspaceId);
const walk=walkRoot(info.root,{repoDir,limits});
const added=[],entries=[];
let usage=repoUsage(),addedBytes=0;
try{
for(const e of walk.entries){
const {buf}=readRegularNoFollow(path.join(info.root,e.path),info.root);
if(sha(buf)!==e.sha256)throw err('CONCURRENT_CHANGE','file changed during snapshot');
if(!fs.existsSync(objectPath(e.sha256))){
const comp=zlib.deflateRawSync(buf,{level:9});
if(usage.bytes+addedBytes+comp.length>limits.maxRepoBytes)throw err('QUOTA_EXCEEDED','checkpoint repository quota exceeded');
const w=writeObject(buf,added,comp);
if(w.added)addedBytes+=w.bytes;
}else{
writeObject(buf,added);
}
entries.push({path:e.path,size:e.size,mode:e.mode,sha256:e.sha256,mtimeMs:e.mtimeMs});
}
const createdAt=now(),sid=id||'cp-'+createdAt.toString(36)+'-'+randomBytes(4).toString('hex');
const manifest={schema:CHECKPOINT_SCHEMA,formatVersion:1,snapshotId:sid,type,createdAt,workspaceId,workspaceTitle:String(info.w?.title||''),root:info.root,sessionId:String(sessionId||''),compression:'deflate-raw',objectHash:'sha256',entries,excluded:walk.excluded,summary:{...walk.summary,files:entries.length},...(preRestoreFor?{preRestoreFor}:{})};
safeJsonWrite(path.join(snapshotsDir,sid+'.json'),manifest,fault);
stats.snapshotsCreated++;
return manifest;
}
catch(e){
for(const p of added){try{fs.unlinkSync(p)}catch{}}
throw e;
}
}
 function listSnapshots(workspaceId=null){init();const out=[];for(const f of fs.readdirSync(snapshotsDir)){if(!f.endsWith('.json'))continue;try{const m=JSON.parse(fs.readFileSync(path.join(snapshotsDir,f),'utf8'));if(isObj(m)&&m.schema===CHECKPOINT_SCHEMA&&(!workspaceId||m.workspaceId===workspaceId))out.push({snapshotId:m.snapshotId,type:m.type,createdAt:m.createdAt,workspaceId:m.workspaceId,workspaceTitle:m.workspaceTitle,root:m.root,sessionId:m.sessionId,fileCount:m.summary?.files||m.entries?.length||0,totalBytes:m.summary?.bytes||0,excludedCount:m.excluded?.length||0,summary:m.summary});}catch{}}return out.sort((a,b)=>b.createdAt-a.createdAt);}
 function diff(opts){init();const {manifest}=loadManifest(opts.checkpointId);if(!opts.workspaceId||manifest.workspaceId!==opts.workspaceId)throw err('WORKSPACE_MISMATCH','snapshot belongs to another workspace');const info=resolveWorkspace(opts.workspaceId);if(info.root!==manifest.root)throw err('ROOT_CHANGED','workspace root changed since snapshot');const cur=walkRoot(info.root,{repoDir,limits});const base=new Map(manifest.entries.map(e=>[e.path,e]));const changes=diffMaps(base,currentMap(cur));const counts={modified:0,deleted:0,added:0,currentOnly:0,unchanged:0};for(const c of changes){if(c.status==='modified')counts.modified++;else if(c.status==='deleted')counts.deleted++;else if(c.status==='unchanged')counts.unchanged++;else {counts.currentOnly++;counts.added++;}}return {snapshotId:manifest.snapshotId,workspaceId:manifest.workspaceId,createdAt:manifest.createdAt,root:manifest.root,counts,changes:changes.map(c=>{const o={path:c.path,status:c.status};if(c.status==='current-only')o.added=true;if(c.hashChanged!==undefined)o.hashChanged=c.hashChanged;if(c.modeChanged!==undefined)o.modeChanged=c.modeChanged;if(c.baseline)o.baseline={sha256:c.baseline.sha256,mode:c.baseline.mode,size:c.baseline.size};if(c.current)o.current={sha256:c.current.sha256,mode:c.current.mode,size:c.current.size};return o;}),excluded:cur.excluded};}
 function previewUndo({workspaceId,safetyCheckpointId,sessionId=''}){
  if(typeof safetyCheckpointId!=='string'||!safetyCheckpointId)throw err('INVALID_SNAPSHOT','safety checkpoint id required');
  const {manifest}=loadManifest(safetyCheckpointId);
  if(manifest.type!=='pre-restore'||!manifest.preRestoreFor||!Array.isArray(manifest.preRestoreFor.restored))throw err('NOT_RESTORABLE','snapshot is not a pre-restore safety point from a restorable operation');
  if(manifest.workspaceId!==workspaceId)throw err('WORKSPACE_MISMATCH','snapshot belongs to another workspace');
  const info=resolveWorkspace(workspaceId);if(info.root!==manifest.root)throw err('ROOT_CHANGED','workspace root changed since snapshot');
  const cur=currentMap(walkRoot(info.root,{repoDir,limits}));const selected=[];
  for(const r of manifest.preRestoreFor.restored){
   const c=cur.get(r.path);const old=manifest.entries.find(e=>e.path===r.path);
   if(r.op==='remove'){if(c||lstatExists(path.join(info.root,r.path)))throw err('CONFLICT','file was recreated or replaced after restore; refusing automatic undo');if(!old)throw err('MANIFEST_CORRUPT','safety snapshot lacks the removed file entry');selected.push({path:r.path,status:'deleted',baseline:{sha256:old.sha256,mode:old.mode,size:old.size}});continue;}
   if(r.op==='write'){if(!c||c.sha256!==r.targetSha256||c.mode!==(r.targetMode&0o777))throw err('CONFLICT','file changed after restore; refusing automatic undo');if(old)selected.push({path:r.path,status:'modified',baseline:{sha256:c.sha256,mode:c.mode,size:c.size}});else selected.push({path:r.path,status:'remove',baseline:{sha256:c.sha256,mode:c.mode,size:c.size}});continue;}
   throw err('MANIFEST_CORRUPT','unknown restore journal operation');
  }
  if(!selected.length)throw err('NOT_RESTORABLE','nothing to undo');
  let journal=null;try{journal=JSON.parse(fs.readFileSync(path.join(journalsDir,safetyCheckpointId+'.json'),'utf8'));}catch{}
  const pruneDirs=[];if(Array.isArray(journal?.createdDirs))for(const d of journal.createdDirs){try{pruneDirs.push(normalizeRel(d));}catch{}}
  const checkpointId=safetyCheckpointId,baselineHash=shaText(JSON.stringify({checkpointId,workspaceId,root:manifest.root,selected})),pid='pv-'+randomBytes(12).toString('hex'),expiresAt=now()+limits.previewTtlMs;
  const pending={schema:'lanverse-omni.file-restore-preview.v1',previewId:pid,checkpointId,workspaceId,root:manifest.root,sessionId,createdAt:now(),expiresAt,baselineHash,selected,currentOnlyPreserved:[],undoOf:safetyCheckpointId,pruneDirs};
  safeJsonWrite(path.join(previewsDir,pid+'.json'),pending,fault);
  return {previewId:pid,checkpointId,workspaceId,root:manifest.root,baselineHash,expiresAt,selected,currentOnlyPreserved:[],counts:{modified:selected.filter(x=>x.status==='modified').length,deleted:selected.filter(x=>x.status==='deleted').length,remove:selected.filter(x=>x.status==='remove').length},undoOf:safetyCheckpointId,pruneDirs};
 }
 function previewRestore({workspaceId,checkpointId,paths,sessionId='',undoOf=null}){init();if(undoOf)return previewUndo({workspaceId,safetyCheckpointId:undoOf,sessionId});if(!Array.isArray(paths)||paths.length===0||paths.length>limits.maxFiles)throw err('PATHS_REQUIRED','select one or more checkpoint files to restore');const d=diff({workspaceId,checkpointId});const wanted=[...new Set(paths.map(normalizeRel))];const by=new Map(d.changes.map(c=>[c.path,c]));const selected=[];for(const p of wanted){const c=by.get(p);if(!c)throw err('PATH_NOT_IN_CHECKPOINT','selected path not in checkpoint/current diff');if(!['modified','deleted'].includes(c.status))throw err('NOT_RESTORABLE','only modified or deleted checkpoint files can be restored; current-only files are always preserved');selected.push({path:p,status:c.status,baseline:c.current?{sha256:c.current.sha256,mode:c.current.mode,size:c.current.size}:null});}const baselineHash=shaText(JSON.stringify({checkpointId,workspaceId,root:d.root,selected}));const pid='pv-'+randomBytes(12).toString('hex'),expiresAt=now()+limits.previewTtlMs;const pending={schema:'lanverse-omni.file-restore-preview.v1',previewId:pid,checkpointId,workspaceId,root:d.root,sessionId,createdAt:now(),expiresAt,baselineHash,selected,currentOnlyPreserved:d.changes.filter(c=>c.status==='current-only').map(c=>c.path)};safeJsonWrite(path.join(previewsDir,pid+'.json'),pending,fault);return {previewId:pid,checkpointId,workspaceId,root:d.root,baselineHash,expiresAt,selected,currentOnlyPreserved:pending.currentOnlyPreserved,counts:d.counts};}
 function verifyPending(input){if(input?.confirm!==true)throw err('CONFIRM_REQUIRED','explicit confirm:true required');if(typeof input.previewId!=='string'||!/^pv-[a-f0-9]{24}$/.test(input.previewId)||typeof input.baselineHash!=='string')throw err('PREVIEW_INVALID','previewId and baselineHash required');let pd;try{pd=JSON.parse(fs.readFileSync(path.join(previewsDir,input.previewId+'.json'),'utf8'));}catch{throw err('PREVIEW_NOT_FOUND','restore preview missing/expired');}if(pd.expiresAt<now())throw err('PREVIEW_EXPIRED','restore preview expired; preview again');if(pd.checkpointId!==input.checkpointId||pd.workspaceId!==input.workspaceId)throw err('PREVIEW_MISMATCH','preview scope mismatch');if(input.baselineHash!==pd.baselineHash)throw err('BASELINE_MISMATCH','baseline hash mismatch');if(!Array.isArray(input.paths)||input.paths.length!==pd.selected.length||[...input.paths].sort().join('\n')!==pd.selected.map(x=>x.path).sort().join('\n'))throw err('PATHS_MISMATCH','selected paths differ from preview');const info=resolveWorkspace(pd.workspaceId);if(info.root!==pd.root)throw err('ROOT_CHANGED','workspace root changed');return {pd,info,manifest:loadManifest(pd.checkpointId).manifest};}
 function atomicRestoreOne(rootReal,rel,buf,mode,op='rename'){const t=safeTarget(rootReal,rel,{allowMissingLeaf:true});const parent=path.dirname(t.target);const createdMissing=[];let cur=rootReal;for(const part of rel.split('/').slice(0,-1)){cur=path.join(cur,part);let st;try{st=fs.lstatSync(cur)}catch(e){if(e.code!=='ENOENT')throw e;fs.mkdirSync(cur,{mode:0o755});createdMissing.push(cur);st=fs.lstatSync(cur);}if(st.isSymbolicLink()||!st.isDirectory())throw err('SYMLINK_REJECTED','unsafe parent component');}const tmp=path.join(parent,'.omni-restore-'+process.pid+'-'+randomBytes(6).toString('hex')+'.tmp');let fd;try{fault?.('temp-open',{path:rel});fd=fs.openSync(tmp,'wx',0o600|fs.constants.O_NOFOLLOW);fault?.('temp-write',{path:rel});let off=0;while(off<buf.length){off+=fs.writeSync(fd,buf,off,buf.length-off);}fs.fsyncSync(fd);fs.fchmodSync(fd,mode&0o777);fs.closeSync(fd);fd=undefined;fault?.(op,{path:rel,target:t.target});fs.renameSync(tmp,t.target);fsyncDir(parent);return {createdMissing};}catch(e){try{fd!==undefined&&fs.closeSync(fd)}catch{}try{fs.unlinkSync(tmp)}catch{}for(const d of createdMissing.reverse())try{fs.rmdirSync(d)}catch{}throw e;}}
 function lstatExists(p){try{fs.lstatSync(p);return true}catch(e){if(e.code==='ENOENT')return false;throw e;}}
 function safePruneDir(rootReal,rel){rel=normalizeRel(rel);const parts=rel.split('/');let cur=rootReal;for(const part of parts){cur=path.join(cur,part);let st;try{st=fs.lstatSync(cur);}catch(e){if(e.code==='ENOENT')return null;throw e;}if(st.isSymbolicLink()||!st.isDirectory())throw err('DIRECTORY_UNSAFE','refusing to prune non-directory/symlink component: '+rel);}const resolved=path.resolve(cur);if(!resolved.startsWith(rootReal+path.sep))throw err('ROOT_ESCAPE','refusing to prune outside root');return resolved;}
 function removeEmptyCreatedDirs(rootReal,dirs){const removed=[],leftover=[];for(const rel of [...dirs].reverse()){try{const abs=safePruneDir(rootReal,rel);if(abs===null){removed.push(rel);continue;}fs.rmdirSync(abs);removed.push(rel);}catch(e){if(e.code==='ENOENT'){removed.push(rel);continue;}if(e.code==='ENOTEMPTY'||e.code==='EEXIST'){leftover.push({path:rel,error:'DIRECTORY_NOT_EMPTY'});continue;}leftover.push({path:rel,error:String(e.code||e.message)});}}return {removed,leftover};}
 function checkBaseline(s,info){
  if(s.status==='remove'){const t=safeTarget(info.root,s.path);if(t.target!==path.join(info.root,s.path))throw err('ROOT_ESCAPE','unsafe target');const c=currentMap(walkRoot(info.root,{repoDir,limits})).get(s.path);if(!c||c.sha256!==s.baseline.sha256||c.mode!==s.baseline.mode)throw err('CONFLICT','baseline changed before restore');return;}
  if(s.status==='deleted'){const t=safeTarget(info.root,s.path,{allowMissingLeaf:true});if(t.exists||lstatExists(path.join(info.root,s.path)))throw err('CONFLICT','baseline changed: path now exists');return;}
  const t=safeTarget(info.root,s.path);if(t.target!==path.join(info.root,s.path))throw err('ROOT_ESCAPE','unsafe target');const c=currentMap(walkRoot(info.root,{repoDir,limits})).get(s.path);if(!c||c.sha256!==s.baseline.sha256||c.mode!==s.baseline.mode)throw err('CONFLICT','baseline changed before restore');
 }
 function restore(input){ensureLayout();const {pd,info,manifest}=verifyPending(input);return withLock(()=>{
  for(const s of pd.selected)checkBaseline(s,info);
  const targets=pd.selected.map(s=>{
   const entry=manifest.entries.find(e=>e.path===s.path);
   if(s.status==='remove'){if(entry)throw err('MANIFEST_CORRUPT','undo-remove target unexpectedly exists in safety checkpoint');return {path:s.path,op:'remove',targetSha256:null,targetMode:0};}
   if(!entry)throw err('CHECKPOINT_ENTRY_MISSING','manifest entry missing');
   const buf=readObject(entry.sha256);if(sha(buf)!==entry.sha256)throw err('OBJECT_CORRUPT','restored object hash mismatch');
   return {path:s.path,op:'write',targetSha256:entry.sha256,targetMode:entry.mode};
  });
  const pre=makeSnapshotLocked({workspaceId:pd.workspaceId,sessionId:input.sessionId||pd.sessionId,type:'pre-restore',rootInfo:info,preRestoreFor:{checkpointId:pd.checkpointId,previewId:pd.previewId,restored:targets,at:now()}});
  for(const e of pre.entries){const o=readObject(e.sha256);if(sha(o)!==e.sha256)throw err('OBJECT_CORRUPT','pre-restore verification failed');}
  if(!fs.existsSync(path.join(snapshotsDir,pre.snapshotId+'.json')))throw err('SAFETY_SNAPSHOT_FAILED','pre-restore safety point not written');
  const applied=[],failures=[],createdDirs=[],createdSet=new Set();
  try{
   for(let i=0;i<pd.selected.length;i++){
    const s=pd.selected[i],t=targets[i];
    checkBaseline(s,info);
    fault?.('before-apply',{path:s.path});
    if(t.op==='remove'){const abs=safeTarget(info.root,s.path).target;fs.unlinkSync(abs);fsyncDir(path.dirname(abs));}
    else{const entry=manifest.entries.find(e=>e.path===s.path);if(!entry)throw err('CHECKPOINT_ENTRY_MISSING','manifest entry missing');const buf=readObject(entry.sha256);if(sha(buf)!==entry.sha256)throw err('OBJECT_CORRUPT','restored object hash mismatch');const wr=atomicRestoreOne(info.root,s.path,buf,entry.mode);for(const d of wr.createdMissing||[]){const rel=path.relative(info.root,d);if(rel&&!createdSet.has(rel)){createdSet.add(rel);createdDirs.push(rel);}}}
    applied.push(s);
   }
   for(const s of pd.selected){
    if(s.status==='remove'){if(lstatExists(path.join(info.root,s.path)))throw err('VERIFY_FAILED','restored deletion verification failed',{path:s.path});continue;}
    const entry=manifest.entries.find(e=>e.path===s.path);if(!entry)throw err('CHECKPOINT_ENTRY_MISSING','manifest entry missing');const r=readRegularNoFollow(path.join(info.root,s.path),info.root);if(r.sha256!==entry.sha256||r.mode!==(entry.mode&0o777))throw err('VERIFY_FAILED','restored file verification failed',{path:s.path});
   }
   const journal={schema:'lanverse-omni.file-checkpoint-undo-journal.v1',safetyCheckpointId:pre.snapshotId,checkpointId:pd.checkpointId,workspaceId:pd.workspaceId,createdDirs,createdAt:now()};
   safeJsonWrite(path.join(journalsDir,pre.snapshotId+'.json'),journal,fault);
  }catch(e){
   for(const s of [...applied].reverse()){const rel=s.path;try{const old=pre.entries.find(x=>x.path===rel);if(old){const buf=readObject(old.sha256);if(sha(buf)!==old.sha256)throw err('OBJECT_CORRUPT','rollback object corrupt');atomicRestoreOne(info.root,rel,buf,old.mode,'rollback-rename');}else if(lstatExists(path.join(info.root,rel))){const t=safeTarget(info.root,rel);fs.unlinkSync(t.target);fsyncDir(path.dirname(t.target));}}catch(re){failures.push({path:rel,error:String(re.code||re.message)});}}
   const pruned=removeEmptyCreatedDirs(info.root,createdDirs);for(const l of pruned.leftover)failures.push({path:l.path,error:l.error});
   if(failures.length){stats.lastError='rollback-incomplete';throw err('RESTORE_FAILED_ROLLBACK_INCOMPLETE','restore failed and rollback incomplete; safety snapshot preserved',{cause:e?.code||String(e),message:String(e?.message||''),safetyCheckpointId:pre.snapshotId,applied:applied.map(x=>x.path),failures,manualRecovery:'Restore from safety checkpoint '+pre.snapshotId+' or recover files from its content objects under '+repoDir+'; project files/directories may be partially restored.'});}
   stats.rollbacks++;stats.lastError=String(e?.code||e);
   throw err('RESTORE_ROLLED_BACK','restore failed; original bytes/mode/directories rolled back',{cause:e?.code||String(e),message:String(e?.message||''),safetyCheckpointId:pre.snapshotId,rolledBack:pd.selected.map(x=>x.path),rolledBackDirs:pruned.removed});
  }
  const pruneSource=Array.isArray(pd.pruneDirs)?pd.pruneDirs:[];const pruneRes=pruneSource.length?removeEmptyCreatedDirs(info.root,pruneSource):{removed:[],leftover:[]};
  stats.restores++;try{fs.unlinkSync(path.join(previewsDir,pd.previewId+'.json'));}catch{}
  return {ok:true,restored:pd.selected.filter(x=>x.status!=='remove').map(x=>x.path),removed:pd.selected.filter(x=>x.status==='remove').map(x=>x.path),preservedCurrentOnly:pd.currentOnlyPreserved,safetyCheckpointId:pre.snapshotId,checkpointId:pd.checkpointId,prunedDirs:pruneRes.removed,leftoverDirs:pruneRes.leftover,undo:{undoOf:pre.snapshotId,checkpointId:pre.snapshotId,previewRestoreAction:'previewRestore',note:'Read-only preview: call previewRestore with {workspaceId, undoOf: safetyCheckpointId}; then restore with the returned previewId/baselineHash/paths and explicit confirm:true. Undo reverts files written or removed by this operation, removes only directories created by that restore when empty, and refuses if files changed afterwards.'}};
 });}
 function removeSnapshot(input){
init();
return withLock(()=>{
const {manifest}=loadManifest(input.checkpointId);
if(input.workspaceId&&manifest.workspaceId!==input.workspaceId)throw err('WORKSPACE_MISMATCH','snapshot belongs to another workspace');
try{fs.unlinkSync(path.join(snapshotsDir,manifest.snapshotId+'.json'));}
catch{throw err('SNAPSHOT_NOT_FOUND','snapshot not found');}
try{fs.unlinkSync(path.join(journalsDir,manifest.snapshotId+'.json'));}catch{}
try{
for(const f of fs.readdirSync(previewsDir)){
if(!f.endsWith('.json'))continue;
const p=path.join(previewsDir,f);
try{
const pd=JSON.parse(fs.readFileSync(p,'utf8'));
if(isObj(pd)&&(pd.checkpointId===manifest.snapshotId||pd.undoOf===manifest.snapshotId))fs.unlinkSync(p);
}catch{}
}
}catch{}
const refs=new Set();
let safe=true;
let files=[];
try{files=fs.readdirSync(snapshotsDir);}catch{safe=false;}
for(const f of files){
if(!f.endsWith('.json'))continue;
try{
const m=JSON.parse(fs.readFileSync(path.join(snapshotsDir,f),'utf8'));
if(!isObj(m)||m.schema!==CHECKPOINT_SCHEMA||!Array.isArray(m.entries)){safe=false;break;}
for(const e of m.entries){
if(!isObj(e)||typeof e.sha256!=='string'||!/^[a-f0-9]{64}$/.test(e.sha256)){safe=false;break;}
refs.add(e.sha256);
}
if(!safe)break;
}catch{safe=false;break;}
}
if(safe){
let dirs=[];
try{dirs=fs.readdirSync(objectsDir);}catch{dirs=[];}
for(const d of dirs){
const dp=path.join(objectsDir,d);
let of=[];
try{const st=fs.lstatSync(dp);if(!st.isDirectory())continue;of=fs.readdirSync(dp);}catch{continue;}
for(const f of of){
const h=d+f;
if(!refs.has(h))try{fs.unlinkSync(path.join(dp,f))}catch{}
}
}
}
stats.deletes++;
const out={ok:true,deleted:manifest.snapshotId,projectFilesTouched:false};
if(!safe){out.gcSkipped=true;out.gcSkipReason='CORRUPT_MANIFEST';}
return out;
});
}
 const api={status(){init();return {ok:true,schema:CHECKPOINT_SCHEMA,ready:true,usage:repoUsage(),limits,stats:{...stats},mode:'explicit-user-invoked-only',automaticSnapshots:false};},list({workspaceId=null}={}){return {ok:true,snapshots:listSnapshots(workspaceId),usage:repoUsage()};},create(input){return withLock(()=>{const wid=input?.workspaceId;const count=listSnapshots(wid).filter(x=>x.type==='manual').length;if(count>=limits.maxCheckpointsPerWorkspace)throw err('CHECKPOINT_LIMIT_REACHED','manual checkpoint limit reached for this workspace; delete an old checkpoint first',{limit:limits.maxCheckpointsPerWorkspace});return makeSnapshotLocked({workspaceId:wid,sessionId:input?.sessionId,type:'manual'});});},diff,previewRestore,restore,removeSnapshot};return {api,withLock,listSnapshots,repoDir,limits,get stats(){return stats}};}

// ---- Owner entry points: explicit user-invoked tool + owner local API. No timers, no background snapshots, no network. ----
const CHECKPOINT_ACTIONS=['status','list','create','diff','previewRestore','restore','removeSnapshot'];
const MUTATING=new Set(['create','previewRestore','restore','removeSnapshot']);
const CHECKPOINT_ID_RE=/^[A-Za-z0-9._:-]{1,200}$/;
function errorDetails(e){const code=e?.code&&typeof e.code==='string'?e.code:'INTERNAL';const out={ok:false,error:code,message:String(e?.message||code)};for(const k of ['cause','safetyCheckpointId','applied','failures','manualRecovery','rolledBack','path','limit','object'])if(e?.[k]!==undefined)out[k]=e[k];return out;}
function httpStatusFor(code){if(code==='FORBIDDEN_OWNER_ORDINARY_REQUIRED'||code==='FORBIDDEN_WORKSPACE')return 403;if(code==='INVALID_JSON'||code==='POST_REQUIRED')return 400;if(code==='LOCKED'||code==='CONFLICT')return 409;if(code==='QUOTA_EXCEEDED'||code==='CHECKPOINT_LIMIT_REACHED'||code==='TOO_MANY_FILES')return 507;if(code==='OBJECT_CORRUPT'||code==='MANIFEST_CORRUPT'||code==='RESTORE_FAILED_ROLLBACK_INCOMPLETE'||code==='RESTORE_ROLLED_BACK'||code==='VERIFY_FAILED'||code==='SAFETY_SNAPSHOT_FAILED')return 500;if(code==='WORKSPACE_NOT_FOUND'||code==='SNAPSHOT_NOT_FOUND'||code==='PREVIEW_NOT_FOUND')return 404;return 400;}
export function mountFileCheckpoints(ctx,options={}){
 if(!ctx)return null;
 const svc=createFileCheckpointService(ctx,options);
 async function authorizeOwnerOrdinary(id){
  if(typeof id!=='string'||!CHECKPOINT_ID_RE.test(id))return false;
  const q=ctx?.sessionQuery;if(!q||typeof q.listSessions!=='function'||typeof q.readSession!=='function')return false;
  try{
   const rows=await q.listSessions();const row=(Array.isArray(rows)?rows:[]).find(r=>r?.header?.id===id||r?.id===id);if(!row)return false;
   const h=row.header||row;if(h.origin==='subagent'||h.origin==='side'||h.parentSession||row.parentSession||h.parentSessionId||row.parentSessionId||row.isSideChat)return false;
   const snap=await q.readSession(id);const sh=snap?.session?.header||snap?.session||{};
   if(sh.origin==='subagent'||sh.origin==='side'||sh.parentSession||snap?.session?.parentSession||sh.parentSessionId||snap?.session?.parentSessionId||snap?.session?.isSideChat)return false;
   return true;
  }catch{return false;}
 }
 function resolveWorkspaceForSession(sid){
  try{for(const w of ctx?.workspaceRegistry?.list?.()||[]){if(w&&typeof w.id==='string'&&Array.isArray(w.sessionIds)&&w.sessionIds.includes(sid))return w.id;}}catch{}
  return null;
 }
 function dispatch(action,input={}){
  const a=input&&typeof input==='object'?input:{};
  const sessionId=typeof a.sessionId==='string'?a.sessionId:'';
  const callerWid=resolveWorkspaceForSession(sessionId);
  const requested=typeof a.workspaceId==='string'&&a.workspaceId?a.workspaceId:null;
  const requestedKnown=wid=>{try{return (ctx?.workspaceRegistry?.list?.()||[]).some(w=>w&&w.id===wid);}catch{return false;}};
  const checkRequested=()=>{if(requested&&requested!==callerWid){if(!requestedKnown(requested))throw err('WORKSPACE_NOT_FOUND','unknown workspace');throw err('FORBIDDEN_WORKSPACE','a session may only access checkpoints in its own workspace');}};
  const needWorkspace=()=>{checkRequested();if(!callerWid)throw err('WORKSPACE_REQUIRED','an owner session bound to a workspace is required');return callerWid;};
  if(action==='status')return svc.api.status();
  if(action==='list'){checkRequested();if(!callerWid)return {ok:true,snapshots:[],usage:svc.api.status().usage};return svc.api.list({workspaceId:callerWid});}
  if(action==='create'){const w=needWorkspace();const manifest=svc.api.create({workspaceId:w,sessionId:a.sessionId||''});return {ok:true,...manifest};}
  if(action==='diff'){const w=needWorkspace();if(typeof a.checkpointId!=='string'||!a.checkpointId)throw err('INVALID_SNAPSHOT','checkpointId required');return {ok:true,...svc.api.diff({workspaceId:w,checkpointId:a.checkpointId})};}
  if(action==='previewRestore'){const w=needWorkspace();if(!a.undoOf&&(typeof a.checkpointId!=='string'||!a.checkpointId))throw err('INVALID_SNAPSHOT','checkpointId required');return {ok:true,...svc.api.previewRestore({workspaceId:w,checkpointId:a.checkpointId,paths:a.paths,undoOf:a.undoOf||null,sessionId:a.sessionId||''})};}
  if(action==='restore'){const w=needWorkspace();return svc.api.restore({confirm:a.confirm===true,previewId:a.previewId,baselineHash:a.baselineHash,checkpointId:a.checkpointId,workspaceId:w,paths:a.paths,sessionId:a.sessionId||''});}
  if(action==='removeSnapshot'){const w=needWorkspace();if(typeof a.checkpointId!=='string'||!a.checkpointId)throw err('INVALID_SNAPSHOT','checkpointId required');return svc.api.removeSnapshot({workspaceId:w,checkpointId:a.checkpointId});}
  throw err('UNKNOWN_ACTION','unknown checkpoint action');
 }
 const toolDef={name:CHECKPOINT_TOOL,description:'Owner ordinary-session tool for explicit, user-requested local file restore points (checkpoints). Actions: status, list, create, diff (read-only), previewRestore (read-only preview; returns previewId+baselineHash+TTL), restore (requires explicit confirm:true plus matching previewId/baselineHash/checkpointId/paths; auto-saves a verified pre-restore safety point first and rolls back on failure), removeSnapshot (deletes only an old checkpoint, never project files). Call ONLY when the user explicitly asks to create/list/diff/preview/restore/delete a file checkpoint for a controlled workspace; never snapshot automatically, never per turn; it defaults to the workspace containing the calling session; an explicit workspaceId must match that same workspace (a session cannot list or operate on another workspace); never claim shell/network/database/remote side effects are rolled back. It never stores .env/secrets/certificates/.dsh/.git/node_modules/binaries/large files.',host:'independent',parameters:{type:'object',additionalProperties:false,properties:{action:{type:'string',enum:CHECKPOINT_ACTIONS},workspaceId:{type:'string'},checkpointId:{type:'string'},paths:{type:'array',items:{type:'string'}},previewId:{type:'string'},baselineHash:{type:'string'},undoOf:{type:'string'},confirm:{type:'boolean'}},required:['action']},output:{schema:{type:'object',additionalProperties:true},render:(_a,v)=>[{type:'text',text:'[FILE CHECKPOINT] '+JSON.stringify(v)}]},execute:async(args,exec)=>{try{const a=args&&typeof args==='object'?args:{};const caller=exec?.agent?.id;if(!(await authorizeOwnerOrdinary(caller)))return {ok:false,error:'FORBIDDEN_OWNER_ORDINARY_REQUIRED',schema:CHECKPOINT_SCHEMA};return dispatch(a.action,{...a,sessionId:caller});}catch(e){return {...errorDetails(e),schema:CHECKPOINT_SCHEMA};}}};
 try{if(typeof ctx.inject==='function'){ctx.inject(['tools'],tc=>{try{tc.tools?.register?.(toolDef);}catch(_){}});}else if(ctx.tools?.register){try{ctx.tools.register(toolDef);}catch(_){}}}catch(_){}
 try{if(ctx.connection?.fetch?.register){ctx.connection.fetch.register({path:CHECKPOINT_PATH,methods:['GET','POST'],requestBody:'buffered',fetch:async request=>{const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});try{const url=new URL(request.url);let body={};if(request.method==='POST'){try{body=await request.json();if(!isObj(body))throw Error('not object');}catch{return json({ok:false,error:'INVALID_JSON'},400);}}const p=k=>body[k]!==undefined?body[k]:url.searchParams.get(k);const sid=String(p('session_id')||'');if(!(await authorizeOwnerOrdinary(sid)))return json({ok:false,error:'FORBIDDEN_OWNER_ORDINARY_REQUIRED',schema:CHECKPOINT_SCHEMA},403);const action=String(p('action')||'status');if(!CHECKPOINT_ACTIONS.includes(action))return json({ok:false,error:'UNKNOWN_ACTION',schema:CHECKPOINT_SCHEMA},400);if(MUTATING.has(action)&&request.method!=='POST')return json({ok:false,error:'POST_REQUIRED',schema:CHECKPOINT_SCHEMA},405);const input={workspaceId:typeof p('workspaceId')==='string'?p('workspaceId'):undefined,checkpointId:typeof p('checkpointId')==='string'?p('checkpointId'):undefined,paths:body.paths,previewId:body.previewId,baselineHash:body.baselineHash,undoOf:typeof p('undoOf')==='string'?p('undoOf'):null,confirm:body.confirm===true,sessionId:sid};const res=dispatch(action,input);return json({schema:CHECKPOINT_SCHEMA,...res});}catch(e){const out=errorDetails(e);return json({schema:CHECKPOINT_SCHEMA,...out},httpStatusFor(out.error));}}});}}catch(_){}
 return {api:svc.api,svc,dispatch,authorizeOwnerOrdinary,resolveWorkspaceForSession:resolveWorkspaceForSession,repoDir:svc.repoDir,limits:svc.limits,get stats(){return svc.stats;}};
}
export {CHECKPOINT_ACTIONS};
