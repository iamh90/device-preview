import {spawn} from 'node:child_process';
import {runtimeInfo} from './android-compat.mjs';
import {mkdtemp,rm} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const exchange='/sdcard/Download/DevicePreview';
const cap=32*1024*1024;
export function devOptions(o,setup){
  if([o.adbRoot,o.bridge].some(v=>v!==undefined&&typeof v!=='boolean'))throw Error('profile');
  const phone=o.testNumber??'';
  if(typeof phone!=='string'||(phone&&!/^\+?[0-9]{7,15}$/.test(phone)))throw Error('profile');
  if(o.adbRoot&&(!setup.aosp||o.bridge))throw Error('profile');
  if(o.bridge&&!setup.tap)throw Error('profile');
  return {phone,root:o.adbRoot===true,tap:o.bridge===true?setup.tap:null};
}
export function configuredTap(value){
  return typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_. -]{0,62}$/.test(value)?value:null;
}
export async function prepareDebug(s,adb){
  if(!s.verified||s.mumu||s.exited)throw Error('boot');
  const uid=async()=>String(await adb(s,['shell','id','-u'])).trim();
  const expected=s.dev.root?'0':'2000';
  if(await uid()===expected)return;
  if(s.dev.root&&(await adb(s,['shell','getprop','ro.debuggable'])).trim()!=='1')throw Error('debug');
  await adb(s,[s.dev.root?'root':'unroot']);
  for(let i=0;i<20;i++){
    await delay(300,undefined,{signal:s.cancel.signal});
    if(s.exited)throw Error('boot');
    if(await uid().catch(()=>'')!==expected)continue;
    const name=(await adb(s,['emu','avd','name'])).split(/[\r\n]/,1)[0].trim();
    if(name===s.avd&&(await adb(s,['shell','getprop','ro.kernel.qemu'])).trim()==='1')return;
    break;
  }
  throw Error('debug');
}
function safeName(value){
  return typeof value==='string'&&/^[\p{L}\p{N}_][\p{L}\p{N}_. -]{0,95}$/u.test(value)
    &&!/[. ]$/.test(value)&&!value.includes('..')&&!/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(value)&&Buffer.byteLength(value)<=200;
}
export async function devAction(path,s,req,res,adb){
  if(!s.verified||s.mumu||s.exited||s.closing||s.phase!=='live')return res.writeHead(409).end();
  if(s.devBusy)return res.writeHead(409).end();
  s.devBusy=true;
  const shell=async(...args)=>(await adb(s,['shell',...args])).trim();
  const json=data=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data));
  try{
    if(path==='inspect'){
      const [uid,model,api,abi,gl]=await Promise.all([
        shell('id','-u'),shell('getprop','ro.product.model'),shell('getprop','ro.build.version.sdk'),
        shell('getprop','ro.product.cpu.abi'),shell('dumpsys','SurfaceFlinger','|','grep','GLES:').catch(()=>'')
      ]);
      return json({...await runtimeInfo(s,adb),serial:s.serial,uid,model,api,abi,gl:gl.replace(/^.*GLES:\s*/,'').slice(0,180),tap:!!s.dev.tap});
    }
    if(!['import','files','export'].includes(path))return res.writeHead(400).end();
    await shell('mkdir','-p',exchange);
    if(path==='files'){
      const names=(await shell('cd',exchange,'&&','ls','-1p')).split(/[\r\n]+/).filter(safeName);
      return json(names.slice(0,100));
    }
    const name=decodeURIComponent(req.headers['x-file']||'');
    if(!safeName(name))return res.writeHead(400).end();
    const remote=exchange+'/'+name,quoted="'"+remote+"'";
    if(path==='export'){
      // Never let a guest path select a file on the host. Limit output even if the guest changes the file.
      await shell('test','-f',quoted,'&&','test','!','-L',quoted);
      const size=Number(await shell('stat','-c','%s',quoted));
      if(!Number.isSafeInteger(size)||size<0||size>cap)return res.writeHead(413).end();
      const data=await readExchange(s,quoted,size);
      return res.writeHead(200,{'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Disposition':'attachment'}).end(data);
    }
    const size=Number(req.headers['content-length']);
    if(!Number.isInteger(size)||size<1||size>cap)return res.writeHead(413).end();
    if(await shell('if','test','-e',quoted,';','then','echo','exists;','fi'))return res.writeHead(409).end();
    const dir=await mkdtemp(join(tmpdir(),'preview-file-'));
    try{
      const file=join(dir,'data');
      await pipeline(req,createWriteStream(file,{flags:'wx',mode:0o600}),{signal:s.cancel.signal});
      await adb(s,['push',file,remote],{timeout:30000});
      if(Number(await shell('stat','-c','%s',quoted))!==size)throw Error('size');
    }finally{await rm(dir,{recursive:true,force:true,maxRetries:3})}
    return json({size});
  }catch{return res.writeHead(400).end()}
  finally{s.devBusy=false}
}


// Some adb builds translate line breaks. Decode base64 incrementally and
// retain only the bounded binary result, never a second whole encoded copy.
export async function readExchange(s,quoted,size){
  const child=spawn(s.adb,['-s',s.serial,'shell','-T','base64',quoted],
    {windowsHide:true,stdio:['ignore','pipe','ignore'],signal:s.cancel.signal,timeout:30000});
  const closed=new Promise(resolve=>{
    child.once('error',()=>resolve(false));
    child.once('close',code=>resolve(code===0));
  });
  const bytes=Buffer.alloc(size);
  let offset=0,rest='',received=0;
  try{
    for await(const chunk of child.stdout){
      received+=chunk.length;
      if(received>size*1.5+256)throw Error('size');
      const text=rest+chunk.toString('ascii').replace(/\s/g,'');
      const end=text.length-text.length%4;
      rest=text.slice(end);
      if(!end)continue;
      const decoded=Buffer.from(text.slice(0,end),'base64');
      if(decoded.length+offset>size)throw Error('size');
      offset+=decoded.copy(bytes,offset);
    }
    if(!await closed||rest||offset!==size||s.cancel.signal.aborted)throw Error('transfer');
    return bytes;
  }finally{if(child.exitCode===null)child.kill()}
}
