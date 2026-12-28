// Omni-owned local Apple Vision OCR adapter (DEV-058). No logging or persistence of image bytes / OCR text.
import { spawn, spawnSync } from 'node:child_process';
import { accessSync, constants as fsConstants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const VISION_LIMITS=Object.freeze({maxBytes:25*1024*1024,maxChars:6000,maxLines:200,timeoutMs:15000,maxStderrBytes:512,defaultHelper:fileURLToPath(new URL('./bin/omni-vision-ocr',import.meta.url))});
export function isSupportedImage(bytes){
  const b=bytes instanceof Uint8Array?bytes:null;if(!b||b.length<4)return false;
  if(b.length>=8&&b[0]===0x89&&b[1]===0x50&&b[2]===0x4e&&b[3]===0x47&&b[4]===0x0d&&b[5]===0x0a&&b[6]===0x1a&&b[7]===0x0a)return true;
  if(b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return true;
  if(b.length>=6&&(b[0]===0x47&&b[1]===0x49&&b[2]===0x46&&b[3]===0x38))return true;
  if(b.length>=12&&b[0]===0x52&&b[1]===0x49&&b[2]===0x46&&b[3]===0x46&&b[8]===0x57&&b[9]===0x45&&b[10]===0x42&&b[11]===0x50)return true;
  if(b.length>=12&&b[4]===0x66&&b[5]===0x74&&b[6]===0x79&&b[7]===0x70)return true;
  return false;
}
export function sanitizeOcrText(value,maxChars=VISION_LIMITS.maxChars,maxLines=VISION_LIMITS.maxLines){
  if(typeof value!=='string')return {text:'',lines:[],truncated:false};
  let s=value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'');
  let truncated=false;const chars=Array.from(s);if(chars.length>maxChars){s=chars.slice(0,maxChars).join('');truncated=true}
  let lines=s.split('\n').map(x=>x.replace(/[ \t]+$/g,'').trim()).filter(Boolean);
  if(lines.length>maxLines){lines=lines.slice(0,maxLines);truncated=true}
  s=lines.join('\n');if(Array.from(s).length>maxChars){s=Array.from(s).slice(0,maxChars).join('');lines=s.split('\n');truncated=true}
  return {text:s,lines,truncated};
}
function capReason(raw,fallback){
  const code=typeof raw==='string'?raw.replace(/[^a-z0-9_]/gi,'').slice(0,40):'';return code||fallback;
}
function normalize(raw){const status=raw&&typeof raw.status==='string'?raw.status:'error';if(status==='ok'||status==='empty'){const c=sanitizeOcrText(raw.text??(Array.isArray(raw.lines)?raw.lines.join('\n'):''));return {status:c.text?'ok':'empty',text:c.text,lines:c.lines,truncated:c.truncated}}if(['unavailable','timeout','cancelled'].includes(status))return {status,text:'',lines:[],reason:capReason(raw.reason||raw.error,status)};return {status:'error',text:'',lines:[],reason:capReason(raw?.reason||raw?.error,'ocr_failed')}}
export function detectOcrCapability({platform=process.platform,helperPath=VISION_LIMITS.defaultHelper,probe=spawnSync}={}){
  if(platform!=='darwin')return {available:false,status:'unavailable',reason:'host_not_macos',helperPath:null};
  try{accessSync(helperPath,fsConstants.X_OK)}catch{return {available:false,status:'unavailable',reason:'helper_missing_or_not_executable',helperPath}}
  try{const r=probe(helperPath,['--probe'],{encoding:'utf8',timeout:2500,stdio:['ignore','pipe','ignore']});if(r&&r.status===0&&r.stdout){const j=JSON.parse(r.stdout);if(j.status==='ok')return {available:true,status:'available',reason:null,helperPath}}return {available:false,status:'unavailable',reason:'helper_probe_failed',helperPath}}catch{return {available:false,status:'unavailable',reason:'helper_probe_failed',helperPath}}
}
export function runVisionProcess(bytes,{signal,timeoutMs=VISION_LIMITS.timeoutMs,language='zh-Hans,en-US',helperPath=VISION_LIMITS.defaultHelper,spawnImpl=spawn}={}){
  return new Promise(resolve=>{if(signal?.aborted)return resolve({status:'cancelled',text:'',lines:[],reason:'aborted'});let child,settled=false,timer=null,out=[],outBytes=0,stderrBytes=0;const finish=(value)=>{if(settled)return;settled=true;if(timer)clearTimeout(timer);try{signal?.removeEventListener?.('abort',onAbort)}catch{};try{child?.stdout?.removeAllListeners?.()}catch{};resolve(value)};const kill=()=>{try{child?.kill?.('SIGKILL')}catch{}};const onAbort=()=>{finish({status:'cancelled',text:'',lines:[],reason:'aborted'});kill()};try{child=spawnImpl(helperPath,[],{stdio:['pipe','pipe','pipe'],windowsHide:true});timer=setTimeout(()=>{finish({status:'timeout',text:'',lines:[],reason:'ocr_timeout'});kill()},Math.min(120000,Math.max(1,Number(timeoutMs)||VISION_LIMITS.timeoutMs)));signal?.addEventListener?.('abort',onAbort,{once:true});if(!child?.stdout||!child?.stdin)throw Error('spawn');child.stdout.on('data',chunk=>{outBytes+=chunk.length;if(outBytes>1024*1024){finish({status:'error',text:'',lines:[],reason:'output_too_large'});kill();return}out.push(chunk)});child.stderr?.on?.('data',c=>{stderrBytes+=c.length;if(stderrBytes>VISION_LIMITS.maxStderrBytes){finish({status:'error',text:'',lines:[],reason:'stderr_overflow'});kill()}});child.stdin.on('error',()=>{});child.on('error',()=>finish({status:'unavailable',text:'',lines:[],reason:'helper_launch_failed'}));child.on('close',(code,sig)=>{if(settled)return;if(sig){finish({status:'error',text:'',lines:[],reason:'helper_terminated'});return}if(code!==0){finish({status:'error',text:'',lines:[],reason:'helper_exit'});return}try{const raw=JSON.parse(Buffer.concat(out).toString('utf8'));finish(normalize(raw))}catch{finish({status:'error',text:'',lines:[],reason:'invalid_output'})}});child.stdin.end(Buffer.from(bytes))}catch{finish({status:'unavailable',text:'',lines:[],reason:'helper_launch_failed'})}})
}
export async function ocrImageBytes(bytes,{signal,timeoutMs=VISION_LIMITS.timeoutMs,language='zh-Hans,en-US',runner=null,helperPath=VISION_LIMITS.defaultHelper,spawnImpl=spawn,platform=process.platform}={}){
  if(signal?.aborted)return normalize({status:'cancelled'});if(!(bytes instanceof Uint8Array))return normalize({status:'error',error:'bytes_required'});if(bytes.length===0)return normalize({status:'error',error:'empty_input'});if(bytes.length>VISION_LIMITS.maxBytes)return normalize({status:'error',error:'input_too_large'});if(!isSupportedImage(bytes))return normalize({status:'error',error:'unsupported_image'});
  try{const raw=runner?await runner(Buffer.from(bytes),{signal,timeoutMs,language}):platform!=='darwin'?{status:'unavailable',reason:'host_not_macos'}:await runVisionProcess(bytes,{signal,timeoutMs,language,helperPath,spawnImpl});return normalize(raw||{status:'error',error:'empty_result'})}catch{return normalize({status:'error',error:'runner_failed'})}
}
