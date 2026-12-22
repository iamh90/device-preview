import {hostAdapters,selectedAdapter,allowBackground,packageParts,samePackage} from './android-compat.mjs';
import {devOptions,configuredTap,prepareDebug,devAction} from './android-dev.mjs';
import {connect} from 'node:http2';
import {createServer} from 'node:net';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {tmpdir,homedir} from 'node:os';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {createWriteStream,existsSync} from 'node:fs';
import {mkdtemp,rm,readdir,readFile} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {androidProfile,peerProfiles,googleArguments,touchPixels,isPreviewAvd} from './android-profiles.mjs';
import {packets} from './annex.mjs';

const run=promisify(execFile);
const bin=name=>process.platform==='win32'?name+'.exe':name;
const options={windowsHide:true,timeout:12000,maxBuffer:12*1024*1024};
const limit=512*1024**2;
let current;


async function installedApis(sdk){
  const homes=[sdk,process.env.ANDROID_HOME,process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA&&join(process.env.LOCALAPPDATA,'Android','Sdk'),
    join(homedir(),'Android','Sdk'),join(homedir(),'Library','Android','sdk')];
  const found=new Set();
  const dirs=path=>readdir(path,{withFileTypes:true}).then(items=>items.filter(d=>d.isDirectory()).map(d=>d.name)).catch(()=>[]);
  for(const home of new Set(homes.filter(Boolean))){
    const root=join(home,'system-images');
    for(const version of await dirs(root)){
      if(!/^android-\d{2}$/.test(version))continue;
      const api=Number(version.slice(8));
      if(api<29||found.has(api))continue;
      const base=join(root,version);
      for(const tag of await dirs(base)){
        if((await dirs(join(base,tag))).some(abi=>existsSync(join(base,tag,abi,'system.img')))){
          found.add(api);break;
        }
      }
    }
  }
  return [...found];
}

async function tools(inspect=false){
  const local=new URL('../android.local.json',import.meta.url);
  const config=existsSync(local)?JSON.parse(await readFile(local,'utf8')):{};
  const sdk=config.sdk||process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT||
    [process.env.LOCALAPPDATA&&join(process.env.LOCALAPPDATA,'Android','Sdk'),join(homedir(),'Android','Sdk'),join(homedir(),'Library','Android','sdk')].find(path=>path&&existsSync(join(path,'platform-tools')));
  if(!sdk)throw Error('setup');
  const versions=(await readdir(join(sdk,'build-tools'))).filter(v=>/^\d+\.\d+\.\d+$/.test(v)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}));
  const aapt=versions.map(v=>join(sdk,'build-tools',v,bin('aapt'))).find(existsSync);
  const adb=join(sdk,'platform-tools',bin('adb'));
  if(config.engine && !['google','mumu'].includes(config.engine))throw Error('setup');
  if(config.engine!=='google' && config.mumu && aapt && existsSync(adb) && existsSync(config.mumu.manager)){
    return {adb,aapt,mumu:config.mumu,serial:null};
  }
  if(config.engine==='mumu'||(!config.engine && config.mumu))throw Error('setup');
  const avd=config.avdHome||process.env.ANDROID_AVD_HOME||join(homedir(),'.android','avd');
  const emulator=join(sdk,'emulator',bin('emulator'));
  if(!aapt||!existsSync(adb)||!existsSync(emulator))throw Error('setup');
  const variants=(await readdir(avd).catch(()=>[]))
    .filter(file=>/^device-preview(?:-api-(?:29|[3-9][0-9]))?\.ini$/.test(file))
    .map(file=>file.slice(0,-4)).sort((a,b)=>a.length-b.length);
  const images=[];
  for(const name of variants){
    const ini=await readFile(join(avd,name+'.ini'),'utf8').catch(()=>'');
    const api=Number(ini.match(/^target=android-(\d+)/m)?.[1]);
    if(api<29||!api||name!=='device-preview'&&name!=='device-preview-api-'+api)continue;
    const cfg=await readFile(join(avd,name+'.avd','config.ini'),'utf8').catch(()=>'');
    const spec=cfg.match(/^image.sysdir.1\s*=\s*(.+)/m)?.[1].trim();
    if(spec&&spec.replaceAll('\\','/').includes('/android-'+api+'/')&&existsSync(join(sdk,spec,'system.img')))images.push({name,api,aosp:spec.replaceAll('\\','/').includes('/default/')&&!/^PlayStore\.enabled\s*=\s*yes/im.test(cfg)});
  }
  return {adb,emulator,aapt,images,tap:configuredTap(config.bridgedTap),installed:inspect?await installedApis(sdk):undefined,env:{...process.env,ANDROID_AVD_HOME:avd,ANDROID_HOME:sdk,ANDROID_SDK_ROOT:sdk}};
}
function guard(s){
  if(s!==current||s.closing)throw Error('closed');
}
async function adb(s,args,extra={}){
  guard(s);
  const out=await run(s.adb,['-s',s.serial,...args],{...options,...extra,signal:s.cancel.signal});
  guard(s);
  return out.stdout;
}


// Only connect to the protected interface advertised by our own child.
// The token never crosses the local server/browser boundary.
async function controllerConnection(s){
  if(!s.controlPort||s.mumu||!s.verified||!s.discovery)throw Error('audio');
  if(s.channel&&!s.channel.closed&&!s.channel.destroyed)return s.channel;
  const text=await readFile(s.discovery,'utf8');
  const fields=Object.fromEntries(text.trim().split(/\r?\n/).map(l=>[l.split('=')[0],l.slice(l.indexOf('=')+1)]));
  if(fields['avd.name']!==s.avd||fields['grpc.port']!==String(s.controlPort)||!fields['grpc.token'])throw Error('audio');
  guard(s);
  if(s.channel&&!s.channel.closed&&!s.channel.destroyed)return s.channel;
  const channel=connect('http://127.0.0.1:'+s.controlPort);
  channel.on('error',()=>channel.destroy());
  channel.auth='Bearer '+fields['grpc.token'];
  return s.channel=channel;
}
function packet(body){
  const header=Buffer.alloc(5);
  header.writeUInt32BE(body.length,1);
  return Buffer.concat([header,body]);
}
function controllerRpc(channel,name){
  const stream=channel.request({':method':'POST',':path':'/android.emulation.control.EmulatorController/'+name,
    'content-type':'application/grpc',te:'trailers',authorization:channel.auth});
  const check=h=>{if(Number(h['grpc-status']||0)!==0)stream.destroy(Error('audio'))};
  stream.on('response',check).on('trailers',check).on('error',()=>{});
  return stream;
}
function samples(message){
  let offset=0;
  function next(){
    let n=0;
    for(let i=0;i<10&&offset<message.length;i++){
      const b=message[offset++];n+=(b&127)*2**(7*i);
      if(!(b&128))return n;
    }
    throw Error('audio');
  }
  while(offset<message.length){
    const tag=next();
    if(tag===16){next();continue}
    if(tag!==10&&tag!==26)throw Error('audio');
    const size=next();
    if(offset+size>message.length)throw Error('audio');
    if(tag===26)return message.subarray(offset,offset+size);
    offset+=size;
  }
  return Buffer.alloc(0);
}
// AudioFormat.samplingRate is a protobuf varint. Both paths must match Web Audio.
function varint(n){
  const bytes=[];
  while(n>=128){bytes.push((n&127)|128);n>>>=7}
  return [...bytes,n];
}
const rate=varint(48000);
export const speakerFormat=Buffer.from([8,...rate,16,1,24,1]); // stereo S16
const micFormat=[8,...rate,24,1,32,1]; // mono S16, real-time delivery
const micBytes=1920*2;
export const micHeader=Buffer.from([10,micFormat.length,...micFormat,26,...varint(micBytes)]);
async function streamAudio(s,res){
  if(s.output)return res.writeHead(409).end();
  const stream=s.output=controllerRpc(await controllerConnection(s),'streamAudio');
  res.on('close',()=>stream.close());
  stream.end(packet(speakerFormat));
  let bytes=Buffer.alloc(0);
  try{
    res.writeHead(200,{'Content-Type':'application/octet-stream'});res.flushHeaders();
    for await(const chunk of stream){
      bytes=Buffer.concat([bytes,chunk]);
      while(bytes.length>=5){
        const size=bytes.readUInt32BE(1);
        if(bytes[0]||size>131072)throw Error('audio');
        if(bytes.length<5+size)break;
        const pcm=samples(bytes.subarray(5,5+size));
        if(res.destroyed||res.writableEnded)return;
        if(!res.write(pcm))await once(res,'drain',{signal:AbortSignal.timeout(1500)});
        bytes=bytes.subarray(5+size);
      }
    }
  }catch(error){
    // Cancellation, a stalled consumer or a controller error can occur
    // after HTTP 200. End this response without sending a second header.
    if(!res.headersSent&&!res.destroyed)throw error;
    if(!res.destroyed)res.destroy();
  }finally{stream.close();s.output=null;if(!res.destroyed)res.end()}
}
function stopInput(s){
  clearTimeout(s.micIdle);
  if(s.input&&!s.input.closed&&!s.input.destroyed){
    // Give the client-streaming RPC a chance to finish before disconnecting.
    s.finishingInput=once(s.input,'close').catch(()=>{});
    s.input.end();
  }
  s.input=null;
}
async function micPacket(s,req,res){
  if(!s.audio||Number(req.headers['content-length'])!==micBytes)return res.writeHead(400).end();
  const chunks=[];
  for await(const buf of req)chunks.push(buf);
  const data=Buffer.concat(chunks);
  if(data.length!==micBytes)return res.writeHead(400).end();
  guard(s);
  if(!s.input){
    const channel=await controllerConnection(s);
    if(!s.input){
      const input=s.input=controllerRpc(channel,'injectAudio');
      input.resume();
      input.on('error',()=>{s.micFailed=true});
    }
  }
  if(s.micFailed||s.input.closed||s.input.destroyed){
    stopInput(s);s.micFailed=false;
    return res.writeHead(503).end();
  }
  // 40 ms, mono S16 48 kHz. Drop instead of growing a stale microphone queue.
  const frame=Buffer.concat([micHeader,data]);
  if(!s.input.writableNeedDrain)s.input.write(packet(frame));
  clearTimeout(s.micIdle);
  s.micIdle=setTimeout(()=>stopInput(s),1500);
  res.writeHead(204).end();
}

// ADB may list a stale offline transport after the emulator process exits.
async function waitForDisconnect(s,timeout){
  const deadline=Date.now()+timeout;
  do{
    const {stdout}=await run(s.adb,['devices'],{...options,timeout:2500});
    if(!stdout.split(/\r?\n/).some(l=>l.split(/\s+/)[0]===s.serial))return true;
    await delay(250);
  }while(Date.now()<deadline);
  return false;
}
// Only auto-select hardware for multi-display previews with ample free VRAM.
// Missing vendor diagnostics or ambiguous adapters leave the choice to the emulator.
async function preferHost(s){
  if(s.views.length<2||s.profile.gpu!=='auto'||process.platform!=='win32')return false;
  try{
    const exe=join(process.env.SystemRoot,'System32','nvidia-smi.exe');
    if(!existsSync(exe))return false;
    const {stdout}=await run(exe,['--query-gpu=memory.free','--format=csv,noheader,nounits'],{...options,timeout:1500});
    return /^\d+$/.test(stdout.trim())&&Number(stdout)>=4096;
  }catch{return false}
}
export function retrySoftware(s,error){
  return s.views.length>1&&s.profile.gpu==='auto'&&s.exited&&!s.verified&&error.message==='boot';
}
async function boot(s){
  const prefer=await preferHost(s);
  guard(s);
  try{
    await launchEmulator(s,prefer?'host':s.profile.gpu);
  }catch(error){
    guard(s);
    // Retry only after our own failed child is gone and before installing an APK.
    if(!retrySoftware(s,error))throw error;
    s.exited=false;s.discovery=null;s.controlPort=null;
    await launchEmulator(s,'software');
    s.fallback=true;
  }
  if(s.views.length>1){
    const line=await adb(s,['shell','dumpsys','SurfaceFlinger','|','grep','GLES:'],{timeout:2000}).catch(()=>'');
    if(/SwiftShader|llvmpipe|software rasterizer/i.test(line))s.renderer='software';
    else if(/NVIDIA|Radeon|Intel.*Graphics/i.test(line))s.renderer='host';
  }
}
async function launchEmulator(s,gpu){
  // Only a newly launched dedicated AVD may receive commands. Refuse a busy port.
  if(!await waitForDisconnect(s,1800))throw Error('busy');
  guard(s);
  const args=googleArguments({...s.profile,gpu});
  const avd=s.avd||'device-preview';
  if(!s.images.some(x=>x.name===avd))throw Error('profile');
  args[1]=avd;
  if(s.dev.phone)args.push('-phone-number',s.dev.phone);
  if(s.dev.tap)args.push('-net-tap',s.dev.tap);
  if(s.profile.fps!==60)args.push('-vsync-rate',String(s.profile.fps));
  if(s.views.length>1){
    args[args.indexOf('-QuickbootFileBacked')]= '-QuickbootFileBacked,MultiDisplay';
  }
  if(s.requested.vulkanOff)args[args.indexOf('-feature')+1]+=',-Vulkan';
  if(s.audio||s.views.length>1){
    const probe=createServer();
    probe.listen(0,'127.0.0.1');
    await once(probe,'listening');
    s.controlPort=probe.address().port;
    await new Promise(resolve=>probe.close(resolve));
    guard(s);
    args.push('-grpc',String(s.controlPort),'-grpc-use-token');
  }
  const child=s.child=spawn(s.emulator,args,
    {env:s.env,windowsHide:true,stdio:s.controlPort?['ignore','pipe','ignore']:'ignore'});
  if(s.controlPort){
    let tail='';
    child.stdout.setEncoding('utf8').on('data',chunk=>{
      if(s.discovery||s.child!==child)return;
      tail=(tail+chunk).slice(-8192);
      const file=tail.match(/Advertising in: ([^\r\n]+[\\/]avd[\\/]running[\\/]pid_\d+(?:_info)?\.ini)/i);
      if(file)s.discovery=file[1];
    });
  }
  child.on('error',()=>{if(s.child===child)s.exited=true});
  child.on('exit',()=>{if(s.child===child)s.exited=true});
  for(let attempt=0;attempt<120;attempt++){
    guard(s);
    if(s.exited)throw Error('boot');
    const ready=await adb(s,['shell','getprop','sys.boot_completed'],{timeout:3000}).catch(()=>'');
    if(ready.trim()==='1'){
      const name=await adb(s,['emu','avd','name']);
      const virtual=await adb(s,['shell','getprop','ro.kernel.qemu']);
      if(!(avd==='device-preview'?isPreviewAvd(name,virtual):name.split(/[\r\n]/,1)[0].trim()===avd&&virtual.trim()==='1')||s.exited)throw Error('boot');
      s.verified=true;
      await adb(s,['shell','input','keyevent','82']);
      return;
    }
    await delay(1000,undefined,{signal:s.cancel.signal});
  }
  throw Error('boot');
}

// Check the effective size before mapping taps, even if an engine reports success.
async function applyDisplay(s) {
  const {width,height,dpi}=s.profile;
  const size=width+'x'+height;
  for(const [key,value] of [['size',size],['density',String(dpi)]]){
    const read=async()=> (await adb(s,['shell','wm',key])).trim().split(/\s+/).at(-1);
    if(await read()!==value)await adb(s,['shell','wm',key,value]);
    if(await read()!==value)throw Error('profile');
  }
}


// Query the guest after each change. The emulator console can report KO even
// when the display exists, and guest IDs are not emulator slot numbers.
function displays(text){
  return [...text.matchAll(/^Display id (\d+): .*?real (\d+) x (\d+).*?uniqueId "virtual:com\.android\.emulator\.multidisplay:[^"]+".*?density (\d+)/gm)]
    .map(([,id,w,h,d])=>({id:+id,width:+w,height:+h,dpi:+d}));
}
async function clearDisplays(s){
  if(!s.verified||s.mumu||s.exited)return;
  const exec=(...args)=>run(s.adb,['-s',s.serial,...args],{...options,timeout:3000});
  for(const slot of [3,2,1]){
    if(s.exited)return;
    await exec('emu','multidisplay','del',String(slot)).catch(()=>{});
  }
  for(let n=0;n<12&&!s.exited;n++){
    const result=await exec('shell','cmd','display','get-displays');
    if(!displays(result.stdout).length)return;
    await delay(120);
  }
  if(!s.exited)throw Error('profile');
}
async function addScreens(s){
  const list=async()=>displays(await adb(s,['shell','cmd','display','get-displays']));
  // The emulator persists hw.displayN even for read-only AVDs.
  // Clear only the three slots owned by this dedicated preview AVD.
  if((await list()).length){
    await clearDisplays(s);
    if((await list()).length)throw Error('profile');
  }
  if(s.views.length>1)s.views[0].dir=await mkdtemp(join(tmpdir(),'preview-display-'));
  let previous=[];
  for(const view of s.views.slice(1)){
    const {width,height,dpi}=view.profile;
    await adb(s,['emu','multidisplay','add',String(view.slot),String(width),String(height),String(dpi),'0'])
      .catch(()=>guard(s));
    for(let n=0;n<30;n++){
      await delay(180);
      const next=await list();
      const found=next.filter(d=>!previous.some(p=>p.id===d.id));
      if(found.length===1&&found[0].width===width&&found[0].height===height&&found[0].dpi===dpi){
        view.id=found[0].id;
        previous=next;
        break;
      }
    }
    if(!view.id){console.error('Display not found',view.slot,width,height,dpi,await list());throw Error('profile')}
    view.dir=await mkdtemp(join(tmpdir(),'preview-display-'));
    guard(s);
  }
}
function foreground(text){
  const tasks=new Map();
  for(const block of text.split(/^Display #/m).slice(1)){
    const match=block.match(/topResumedActivity=ActivityRecord\{[^}]*?\bu0 ([\w.]+)\/\S+ t(\d+)/);
    if(match)tasks.set(parseInt(block,10),{pkg:match[1],task:match[2]});
  }
  return tasks;
}
const currentTasks=async s=>foreground(await adb(s,['shell','dumpsys','activity','activities']));
// One private, read-only command loop per session. Query every gesture:
// caching a previous package could deliver a linked tap to another app.
function watchTasks(s){
  const child=spawn(s.adb,['-s',s.serial,'shell','-T',
    'while read line; do dumpsys activity activities | grep -E "^Display #|topResumedActivity="; echo DP_END; done'],
    {windowsHide:true,stdio:['pipe','pipe','ignore']});
  let pending,timer,text='';
  function stop(){
    clearTimeout(timer);
    if(s.tasks===reader)s.tasks=null;
    pending?.(null);
    pending=null;
    if(!child.killed&&child.exitCode===null)child.kill();
  }
  const reader={stop,read(){
    if(pending||child.killed)return null;
    return new Promise(resolve=>{
      pending=resolve;
      clearTimeout(timer);
      timer=setTimeout(stop,650);
      child.stdin.write('next\n');
    });
  }};
  child.stdout.setEncoding('utf8').on('data',chunk=>{
    text+=chunk;
    if(text.length>65536)return stop();
    if(!/DP_END\r?\n$/.test(text))return;
    clearTimeout(timer);
    pending?.(foreground(text));
    pending=null;
    text='';
    timer=setTimeout(stop,15000);
  });
  child.on('error',stop).on('exit',stop);
  child.stdin.on('error',stop);
  child.stdout.on('error',stop);
  return reader;
}
async function linkedTasks(s){
  if(!s.inputSupported)return currentTasks(s);
  guard(s);
  const tasks=await (s.tasks??=watchTasks(s)).read();
  guard(s);
  return tasks?.size?tasks:currentTasks(s);
}

async function linkedViews(s,v,req){
  if(req.headers['x-link']!=='1'||s.views.length<2||s.replacing)return [v];
  const tasks=await linkedTasks(s);
  if(s.replacing)return [v];
  if(tasks.get(v.id)?.pkg!==v.pkg)return [v];
  return [v,...s.views.filter(other=>other!==v&&other.pkg===v.pkg&&tasks.get(other.id)?.pkg===v.pkg)];
}
async function launchOn(s,view,app,fresh=true){
  const args=['shell','am','start','-W','--user','0','--display',String(view.id)];
  if(fresh)args.push('-f','0x18000000');
  const out=await adb(s,[...args,'-n',app.component],{timeout:30000});
  if(!out.includes('Status: ok'))throw Error('launch');
  Object.assign(view,app);
}
async function checkTasks(s){
  // Let newly placed tasks finish resuming before marking a display incompatible.
  let valid=await readTasks(s);
  for(const ms of [150,350]){
    if(valid.every(Boolean))break;
    await delay(ms,undefined,{signal:s.cancel.signal});
    valid=await readTasks(s);
  }
  return valid;
}
async function readTasks(s){
  const tasks=await currentTasks(s), seen=new Set();
  return s.views.map(v=>{
    const task=tasks.get(v.id);
    if(!task||v.pkg!==task.pkg||seen.has(task.task))return false;
    seen.add(task.task);
    return true;
  });
}
// ImageFormat uses PNG by default. Ask for the visible pixel footprint only.
// Android layout, pointer coordinates and user-requested screenshots stay native.
async function previewPng(s,v,edge){
  const {width,height}=v.size??v.profile;
  const main=s.views[0].size??s.profile;
  if(width!==v.profile.width||height!==v.profile.height)throw Error('rotation');
  const scale=Math.min(1,edge/Math.max(width,height));
  const w=Math.round(width*scale),h=Math.round(height*scale);
  // Some emulator versions fit the requested display into the main display's
  // aspect ratio. Obtain enough samples on both axes, then undo that mapping.
  const factor=Math.max(w/main.width,h/main.height);
  if(factor>1.02)throw Error('native detail');
  const reqWidth=Math.ceil(main.width*factor),reqHeight=Math.ceil(main.height*factor);
  const uint=n=>n<128?[n]:[(n&127)|128,n>>7];
  const stream=controllerRpc(await controllerConnection(s),'getScreenshot');
  const timeout=setTimeout(()=>stream.destroy(Error('timeout')),1200);
  try{
    stream.end(packet(Buffer.from([24,...uint(reqWidth),32,...uint(reqHeight),40,v.slot])));
    const chunks=[];
    let length=0;
    for await(const chunk of stream){
      length+=chunk.length;
      if(length>width*height*5+65536)throw Error('size');
      chunks.push(chunk);
    }
    const data=chunks.length===1?chunks[0]:Buffer.concat(chunks,length);
    if(data[0]!==0||data.readUInt32BE(1)!==length-5)throw Error('response');
    let pos=5;
    function readUint(){
      let value=0;
      for(let i=0;i<10&&pos<length;i++){
        const b=data[pos++];
        value+=(b&127)*2**(7*i);
        if(b<128)return value;
      }
      throw Error('field');
    }
    while(pos<length){
      const tag=readUint();
      if((tag&7)===0){readUint();continue}
      if((tag&7)!==2)throw Error('wire');
      const size=readUint();
      if(pos+size>length)throw Error('size');
      if(tag!==34){pos+=size;continue}
      const png=data.subarray(pos,pos+size);
      if(png.readUInt32BE(0)!==0x89504e47)throw Error('png');
      const x=png.readUInt32BE(16),y=png.readUInt32BE(20);
      const matches=(a,b)=>Math.abs(x*b-y*a)<=2*Math.max(a,b);
      if(x<w-2||y<h-2||(!matches(width,height)&&!matches(main.width,main.height)))throw Error('geometry');
      return {png,w,h};
    }
    throw Error('empty');
  }finally{clearTimeout(timeout);stream.close()}
}

async function screenshot(s,v,settled=false){
  if(!v.slot&&(!settled||!v.dir))return adb(s,['exec-out','screencap','-p'],{encoding:'buffer'});
  if(v.capture)return v.capture;
  v.capture=(async()=>{
    await adb(s,['emu','screenrecord','screenshot','--display',String(v.slot),v.dir]);
    // Each slot has a private empty directory. Never read another user's screenshots.
    const names=(await readdir(v.dir)).filter(n=>/\.png$/i.test(n));
    if(names.length!==1){await Promise.all(names.map(n=>rm(join(v.dir,n),{force:true})));throw Error('stream')}
    const path=join(v.dir,names[0]);
    try{
      const png=await readFile(path);
      const {width,height}=v.profile;
      const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
      if(!((w===width&&h===height)||(w===height&&h===width)))throw Error('profile');
      return png;
    }finally{await rm(path,{force:true})}
  })();
  try{return await v.capture}
  catch(error){
    if(v.slot)throw error;
    return adb(s,['exec-out','screencap','-p'],{encoding:'buffer'});
  }finally{v.capture=null}
}
async function replaceApp(s,v,req){
  const size=Number(req.headers['content-length']);
  if(!(size>0&&size<=limit)||s.replacing)return null;
  s.replacing=true;
  let dir;
  try{
    dir=await mkdtemp(join(tmpdir(),'device-preview-'));
    const file=join(dir,'input.apk');
    const app=await readApk(s,req,file);
    const same=s.apps.get(app.pkg);
    if(same && same.digest!==app.digest)throw Error('conflict');
    if(!same){
      await install(s,app);
      s.apps.set(app.pkg,app);
      await allowBackground(s,app,adb);
    }
    await launchOn(s,v,app);
    return {pkg:app.pkg,valid:await checkTasks(s)};
  }finally{
    s.replacing=false;
    if(dir)await rm(dir,{recursive:true,force:true,maxRetries:3});
  }
}
async function readApk(s,req,file){
  guard(s);
  await pipeline(req,createWriteStream(file,{flags:'wx',mode:0o600}),{signal:s.cancel.signal});
  const parts=await packageParts(s,file,req.headers['x-package-format']);
  const components=[];
  for(const path of parts){
    const {stdout}=await run(s.aapt,['dump','badging',path],{...options,signal:s.cancel.signal});
    const line=stdout.match(/^package: .+$/m)?.[0]||'';
    const pkg=line.match(/\bname='([\w.]+)'/)?.[1];
    const split=line.match(/\bsplit='([^']+)'/)?.[1]||'';
    const version=line.match(/\bversionCode='(\d+)'/)?.[1];
    const activity=stdout.match(/^launchable-activity: name='([\w.$]+)'/m)?.[1];
    components.push({pkg,split,version,activity,path});
  }
  const app=samePackage(components);
  if(s.views.length>1){
    const hash=createHash('sha256');
    await pipeline(createReadStream(file),hash,{signal:s.cancel.signal});
    app.digest=hash.digest('hex');
  }
  return app;
}
async function install(s,app){
  const method=app.parts.length===1?'install':'install-multiple';
  const installed=await adb(s,[method,'-r','--user','0',...app.parts],{timeout:120000});
  if(!installed.includes('Success'))throw Error('install');
  delete app.parts;
}

async function start(s,req){
  Object.assign(s,await tools());
  const image=s.images?.find(x=>x.name===s.avd);
  s.dev=devOptions(s.requested,{aosp:image?.aosp,tap:s.tap});
  s.adapter=selectedAdapter(s.profile,s.requested,s.requested.adapter?await hostAdapters():[]);
  if(s.adapter)s.env={...s.env,ANDROID_EMU_VK_SELECT_GPU:s.adapter};
  if(s.mumu&&(s.dev.phone||s.dev.root||s.dev.tap||s.requested.keepActive))throw Error('profile');
  guard(s);
  const dir=await mkdtemp(join(tmpdir(),'device-preview-'));
  const file=join(dir,'input.apk');
  try{
    guard(s);
    s.phase='apk';
    const app=await readApk(s,req,file);
    s.apps=new Map([[app.pkg,app]]);
    s.component=app.component;
    if(s.mumu&&s.views.length>1)throw Error('profile');
    if(s.mumu && s.profile.gpu!=='auto')throw Error('profile');
    s.phase='boot';
    if(s.mumu) await (await import('./mumu.mjs')).startMuMu(s,adb,guard);
    else {
      await boot(s);
      s.phase='debug';
      await prepareDebug(s,adb);
    }
    s.phase='profile';
    await applyDisplay(s);
    if(!s.mumu&&s.views.length>1&&s.images.find(i=>i.name===s.avd)?.api===35){
      const read=path=>readFile(path,'utf8').catch(()=>'');
      const version=await read(join(s.emulator,'..','source.properties'));
      const config=await read(join(s.env.ANDROID_AVD_HOME,s.avd+'.avd','config.ini'));
      s.inputSupported=verifiedInput(version,config,s.profile);
    }
    if(!s.mumu)await addScreens(s);
    s.phase='install';
    await install(s,app);
    await allowBackground(s,app,adb);
    s.phase='launch';
    for(const view of s.views){
      try{await launchOn(s,view,app,view.slot>0)}
      catch(e){if(!view.slot)throw e; Object.assign(view,app)}
    }
    if(s.views.length>1)s.valid=await checkTasks(s);
    s.phase='live';
    s.last=Date.now();
  }finally{await rm(dir,{recursive:true,force:true,maxRetries:3})}
}

async function closeSession(s){
  if(s.closing)return s.closing;
  s.closing=(async()=>{
    clearInterval(s.watch);
    s.cancel.abort();
    s.video?.kill();
    s.tasks?.stop();
    if(s.touch&&!s.touch.destroyed)s.touch.end();
    stopInput(s);
    if(s.finishingInput)await Promise.race([s.finishingInput,delay(1500)]);
    s.channel?.destroy();
    if(s.views.length>1)await clearDisplays(s).catch(()=>{s.shutdownFailed=true});
    if(s.shutdown)await s.shutdown().catch(()=>{s.shutdownFailed=true});
    if(s.child&&!s.exited){
      if(s.verified)await run(s.adb,['-s',s.serial,'emu','kill'],{...options,timeout:4000}).catch(()=>{});
      else if(process.platform==='win32' && s.child.pid && !s.exited){
        // The Windows launcher spawns a separate QEMU process even before ADB is ready.
        const kill=join(process.env.SystemRoot,'System32','taskkill.exe');
        await run(kill,['/pid',String(s.child.pid),'/t','/f'],options).catch(()=>{if(!s.exited)s.shutdownFailed=true});
      }else s.child.kill();
      if(!s.exited)await Promise.race([once(s.child,'exit').catch(()=>{}),delay(6000)]);
      if(!s.exited)s.child.kill();
    }
    if(s.verified&&!s.mumu&&!await waitForDisconnect(s,6500).catch(()=>false))s.shutdownFailed=true;
    for(const view of s.views){
      await view.capture?.catch(()=>{});
      if(view.dir)await rm(view.dir,{recursive:true,force:true,maxRetries:4}).catch(()=>{s.shutdownFailed=true});
    }
    if(current===s)current=null;
  })();
  return s.closing;
}

async function video(s,res){
  if(s.video)return res.writeHead(409).end();
  const child=s.video=spawn(s.adb,['-s',s.serial,'exec-out','screenrecord','--output-format=h264',
    '--bit-rate','4000000','--time-limit','170','-'],{windowsHide:true,stdio:['ignore','pipe','ignore']});
  child.on('error',()=>res.destroy());
  res.on('close',()=>child.kill());
  res.writeHead(200,{'Content-Type':'application/octet-stream'});
  res.flushHeaders();
  try {
    for await(const data of packets(child.stdout)){
      if(res.destroyed)break;
      if(!res.write(data))await once(res,'drain',{signal:AbortSignal.timeout(4000)});
    }
  }finally{child.kill();s.video=null;res.end()}
}

export function verifiedInput(version,config,profile){
  const fields=Object.fromEntries(config.split(/\r?\n/).map(line=>line.split('=').map(part=>part.trim())));
  return /^Pkg\.Revision=37\.3\.10\s*$/m.test(version)&&fields['abi.type']==='x86_64'&&
    Number(fields['hw.lcd.width'])===profile.width&&Number(fields['hw.lcd.height'])===profile.height;
}

// The verified x86_64 image normalizes all virtual touch devices against
// display 0, using emulator slots (not Android display IDs). Each contact
// needs its own identifier. Never retry a gesture after writing any event.
async function streamTaps(s,targets,p){
  if(!s.inputSupported||targets.length<2||targets.some(v=>v.size&&(v.size.width!==v.profile.width||v.size.height!==v.profile.height)))return false;
  if(!s.touch){
    try{
      const stream=controllerRpc(await controllerConnection(s),'streamInputEvent');
      stream.on('close',()=>{s.inputSupported=false});
      stream.resume();
      s.touch=stream;
    }catch{return false}
  }
  const [x,y]=touchPixels(p,s.profile);
  const uint=n=>n<128?[n]:[(n&127)|128,n>>7];
  for(const {slot} of targets){
    for(const pressure of [1,0]){
      guard(s);
      if(s.touch.closed||s.touch.destroyed)throw Error('touch');
      const contact=[8,...uint(x),16,...uint(y),24,slot,32,pressure];
      s.touch.write(packet(Buffer.from([18,contact.length+4,10,contact.length,...contact,16,slot])));
      if(pressure)await delay(16);
    }
  }
  return true;
}

async function dispatchTouch(s,v,req,p){
  guard(s);
  const targets=await linkedViews(s,v,req);
  const commands=targets.map(target=>{
    const [x,y,endX,endY]=touchPixels(p,target.size??target.profile);
    const tap=Math.hypot(endX-x,endY-y)<9&&p[4]<400;
    const gesture=tap?['tap',x,y]:['swipe',x,y,endX,endY,Math.round(Math.max(80,Math.min(p[4],1500)))];
    return ['input','-d',target.id,...gesture].map(String);
  });
  if(commands.every(a=>a[3]==='tap')){
    if(!await streamTaps(s,targets,p))await adb(s,['shell',commands.map(a=>a.join(' ')).join(' && sleep 0.055 && ')]);
  }else await Promise.all(commands.map(a=>adb(s,['shell',...a])));
  return targets.map(t=>t.slot);
}

export async function handle(req,res,path){
  res.setHeader('Cache-Control','no-store');
  const id=req.headers['x-session'];
  if(!/^[a-f0-9-]{36}$/.test(id))return res.writeHead(403).end();
  if(path==='adapters')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(await hostAdapters()));
  if(path==='engine'){
    res.setHeader('X-Android-Displays','4');
    try{
      const setup=await tools(true);
      if(!setup.mumu&&process.platform==='win32')res.setHeader('X-Package-Archives','1');
      if(setup.installed)res.setHeader('X-Installed-Apis',JSON.stringify(setup.installed));
      if(setup.tap)res.setHeader('X-Bridge-Ready','1');
      if(setup.images)res.setHeader('X-Preview-Images',JSON.stringify(setup.images));
      return res.end(setup.mumu?'MuMu':'Google Android Emulator')}
    catch{const sdk=await readFile(new URL('../android.local.json',import.meta.url),'utf8').then(raw=>JSON.parse(raw).sdk).catch(()=>null);
      res.setHeader('X-Installed-Apis',JSON.stringify(await installedApis(sdk)));
      return res.writeHead(503).end('setup')}
  }
  if(path==='start'){
    if(current)return res.writeHead(409).end('busy');
    const size=Number(req.headers['content-length']);
    if(!(size>0&&size<=limit))return res.writeHead(400).end('apk');
    let profile,views,avd,audio,requested;
    try {
      const o=JSON.parse(req.headers['x-options']??'{}');
      requested={adapter:o.adapter,keepActive:o.keepActive===true,vulkanOff:o.vulkanOff===true,adbRoot:o.adbRoot,bridge:o.bridge,testNumber:o.testNumber};
      profile=androidProfile(req.headers['x-screen'],req.headers['x-performance'],o);
      if(![15,30,60,90,120].includes(o.fps??60))throw Error('profile');
      audio=o.audio===true;profile.fps=o.fps??60;avd=o.avd??'device-preview';
      if(typeof avd!=='string')throw Error('profile');
      views=[profile,...peerProfiles(profile.id,o)].map((profile,slot)=>({profile,slot,id:slot?null:0}));
    }catch {return res.writeHead(400).end('profile')}
    const s=current={id,profile,views,avd,audio,requested,serial:'emulator-5580',phase:'setup',last:Date.now(),cancel:new AbortController()};
    s.watch=setInterval(()=>{if(Date.now()-s.last>90000||(s.exited&&s.phase!=='boot'))void closeSession(s)},5000);
    res.on('close',()=>{if(!res.writableEnded)void closeSession(s)});
    try{
      await start(s,req);
      guard(s);
      if(views.length>1)return res.end(JSON.stringify({pkg:views[0].pkg,valid:s.valid,renderer:s.renderer,fallback:s.fallback}));
      return res.end(s.mumu?'MuMu':'Google Android Emulator');
    }catch(err){
      await closeSession(s);
      return res.writeHead(400).end(s.shutdownFailed?'shutdown':['archive','busy','profile'].includes(err.message)?err.message:s.phase);
    }
  }
  const s=current;
  if(!s||s.id!==id)return res.writeHead(404).end('stream');
  if(path==='stop'){await closeSession(s);return s.shutdownFailed?res.writeHead(503).end('shutdown'):res.end()}
  if(path==='pulse'){
    s.last=Date.now();
    if(s.phase==='live'&&!s.closing&&req.headers['x-visible']==='1'){
      const info=await adb(s,['shell','cmd','display','get-displays']);
      for(const row of info.split('\n')){
        const match=row.match(/^Display id (\d+): .*?real (\d+) x (\d+)/);
        if(!match)continue;
        const view=s.views.find(v=>v.id===Number(match[1]));
        if(view){
          const width=Number(match[2]),height=Number(match[3]);
          const previous=view.size??view.profile;
          if(previous.width!==width||previous.height!==height)view.retryAfter=0;
          view.size={width,height};
        }
      }
      const main=s.views[0].size;
      if(main)res.setHeader('X-Guest-Size',main.width+'x'+main.height);
    }
    return res.end(s.phase);
  }
  if(s.phase!=='live'||s.closing||s.exited)return res.writeHead(409).end('stream');
  const slot=Number(req.headers['x-slot']??0);
  const v=s.views[slot];
  if(!Number.isInteger(slot)||!v)return res.writeHead(400).end('profile');
  if(['inspect','files','import','export'].includes(path))return devAction(path,s,req,res,adb);
  if(path==='audio'&&s.audio)return streamAudio(s,res);
  if(path==='mic')return micPacket(s,req,res);
  if(path==='mic-stop'){stopInput(s);return res.writeHead(204).end()}
  if(path==='replace'&&s.views.length>1){
    try{
      const result=await replaceApp(s,v,req);
      if(result)return res.end(JSON.stringify(result));
    }catch(e){return res.writeHead(400).end(['archive','conflict'].includes(e.message)?e.message:'install')}
    return res.writeHead(409).end('busy');
  }
  if(path==='video'&&slot===0)return video(s,res);
  if(path==='still'){
    const edge=Number(req.headers['x-peer-edge']);
    let png;
    if(slot&&Number.isInteger(edge)&&edge>=256&&edge<=4096){
      if(!(v.retryAfter>Date.now())){
        try{
          const frame=await previewPng(s,v,edge);
          png=frame.png;
          res.setHeader('X-Preview-Size',frame.w+'x'+frame.h);
          res.setHeader('X-Preview-Fast','1');
        }catch(error){
          if(s.closing)throw error;
          guard(s);v.retryAfter=Date.now()+(error.message==='rotation'?3000:30000);
        }
      }
      png??=await screenshot(s,v);
      const stamp=createHash('sha256').update(png).digest('hex');
      if(stamp===req.headers['x-last-frame'])return res.writeHead(204).end();
      res.setHeader('X-Frame',stamp);
    }else png=await screenshot(s,v,req.headers['x-settled']==='1');
    return res.writeHead(200,{'Content-Type':'image/png'}).end(png);
  }
  if(['back','home','recent','resume'].includes(path)){
    const key={back:'4',home:'3',recent:'187'}[path];
    try{
      if(key){
        const targets=path==='back'?await linkedViews(s,v,req):[v];
        await Promise.all(targets.map(target=>adb(s,['shell','input','-d',String(target.id),'keyevent',key])));
        return res.end(JSON.stringify(targets.map(t=>t.slot)));
      }
      else if(s.views.length>1){
        await launchOn(s,v,v,true);
        return res.end(JSON.stringify({valid:await checkTasks(s)}));
      }
      else {
        const out=await adb(s,['shell','am','start','-W','--user','0','-n',s.component],{timeout:30000});
        if(!out.includes('Status: ok'))throw Error('launch');
      }
      return res.end();
    }catch{return res.writeHead(409).end('control')}
  }
  if(path==='touch'&&Number(req.headers['content-length'])<=160){
    let data='';
    for await(const buf of req)data+=buf;
    const p=JSON.parse(data);
    if(!Array.isArray(p)||p.length!==5||!p.every(Number.isFinite)||p.slice(0,4).some(v=>v<0||v>1))return res.writeHead(400).end();
    // Keep gesture order without building an unbounded queue of stale inputs.
    if(s.pending>=4)return res.writeHead(409).end('busy');
    s.pending=(s.pending??0)+1;
    const job=(s.gesture??Promise.resolve()).then(()=>dispatchTouch(s,v,req,p));
    s.gesture=job.then(()=>{},()=>{});
    try{return res.end(JSON.stringify(await job))}
    catch{return res.writeHead(409).end('control')}
    finally{s.pending--}
  }
  res.writeHead(404).end();
}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{
  if(current)await closeSession(current);
  process.exit();
});
