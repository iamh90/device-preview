import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {dirname,join} from 'node:path';


const run=promisify(execFile);
const powershell=join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
const ps=(command,opts)=>run(powershell,['-NoProfile','-NonInteractive','-Command',command],
  {windowsHide:true,maxBuffer:65536,timeout:5000,...opts});

// Only list PCI adapters. A Windows display number is not a Vulkan index.
export async function hostAdapters(){
  if(process.platform!=='win32')return [];
  try{
    const {stdout}=await ps("[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); Get-CimInstance Win32_VideoController | Where-Object { $_.PNPDeviceID -like 'PCI*' -and $_.ConfigManagerErrorCode -eq 0 } | ForEach-Object Name");
    const names=stdout.split(/\r?\n/).map(x=>x.trim()).filter(x=>/^[A-Za-z][\w ()+.,/-]{1,95}$/.test(x));
    return names.filter(name=>names.filter(other=>other.toLowerCase().includes(name.toLowerCase())).length===1).slice(0,8);
  }catch{return []}
}
export function selectedAdapter(profile,requested,names){
  const name=requested.adapter??'';
  if(name==='')return '';
  if(profile.gpu!=='host'||requested.vulkanOff||!names.includes(name))throw Error('profile');
  return name;
}

export async function runtimeInfo(s,adb){
  const query=(...args)=>adb(s,['shell',...args],{timeout:3500,maxBuffer:2*1024*1024}).catch(()=>'');
  const [devices,display,latency,exemptions]=await Promise.all([
    query('cmd','gpu','vkjson'),query('cmd','display','get-displays'),query('dumpsys','SurfaceFlinger','--latency'),
    s.requested?.keepActive?query('dumpsys','deviceidle','whitelist'):''
  ]);
  const ns=Number(latency.split(/\r?\n/,1)[0]);
  const refresh=ns>1000000&&ns<1000000000?Math.round(1e9/ns):null;
  const vk=[...new Set(Array.from(devices.matchAll(/"deviceName"\s*:\s*"([^"\r\n]{1,150})"/g),m=>m[1]))].slice(0,4);
  const line=display.split('\n').find(x=>x.startsWith('Display id 0:'))||'';
  const hz=Number(line.match(/\brenderFrameRate\s+([\d.]+)/)?.[1])||null;
  return {vk,refresh,hz:hz?Math.round(hz*100)/100:null,requested:s.adapter||'',idleExempt:[...s.apps.values()].filter(a=>a.exempt&&exemptions.split(/\r?\n/).some(row=>row.split(',')[1]===a.pkg)).map(a=>a.pkg)};
}

// A Doze exception is temporary in this read-only AVD. It does not pin a process.
export async function allowBackground(s,app,adb){
  if(!s.requested.keepActive||!s.verified||s.mumu||!s.apps.has(app.pkg))return;
  const list=await adb(s,['shell','dumpsys','deviceidle','whitelist','+'+app.pkg]).catch(()=>'');
  if(!list.includes(app.pkg))return;
  const actual=await adb(s,['shell','dumpsys','deviceidle','whitelist']).catch(()=>'');
  app.exempt=actual.split(/\r?\n/).some(row=>row.split(',')[1]===app.pkg);
}

// Windows has a ZIP reader in .NET. Only unpack a single universal APK or one
// already-targeted set. Entries cannot choose output paths or invoke a shell.
const extract=String.raw`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead((Join-Path $PWD 'input.apk'))
try {
  if($zip.Entries.Count -gt 2048){throw 'archive'}
  $parts=@($zip.Entries | Where-Object { $_.FullName -match '\.apk$' })
  if(!$parts.Count -or $parts.Count -gt 64){throw 'archive'}
  if($zip.Entries | Where-Object { $_.FullName -match '(\.obb$|^Android/|^assets/|^asset-slices/)' }){throw 'assets'}
  [long]$sum=0
  $index=0
  $buffer=New-Object byte[] 65536
  foreach($e in $parts){
    if($e.FullName -notmatch '^[a-zA-Z0-9_. -]+\.apk$' -or $e.Length -le 0){throw 'targeted set required'}
    $sum+=$e.Length
    if($sum -gt 512MB){throw 'limit'}
    $inputStream=$e.Open()
    $out=[IO.File]::Open((Join-Path $PWD ('part'+$index+'.apk')),[IO.FileMode]::CreateNew)
    try {
      while(($n=$inputStream.Read($buffer,0,$buffer.Length)) -gt 0){
        if($out.Position+$n -gt $e.Length){throw 'limit'}
        $out.Write($buffer,0,$n)
      }
      if($out.Position -ne $e.Length){throw 'incomplete'}
    } finally {$out.Dispose();$inputStream.Dispose()}
    $index++
  }
  Write-Output $index
} finally {$zip.Dispose()}
`;
export async function packageParts(s,file,kind){
  if(!kind||kind==='apk')return [file];
  if(s.mumu||process.platform!=='win32'||!['apks','xapk'].includes(kind))throw Error('archive');
  const dir=dirname(file);
  try{
    const {stdout}=await ps(extract,{cwd:dir,timeout:60000,signal:s.cancel.signal});
    const count=Number(stdout);
    if(Number.isInteger(count)&&count>=1&&count<=64)return Array.from({length:count},(_,i)=>join(dir,'part'+i+'.apk'));
  }catch{}
  throw Error('archive');
}

// Validate package identity and split names before starting installation.
// Android's Package Manager enforces signatures, dependencies and compatibility.
export function samePackage(components){
  const base=components.filter(p=>!p.split);
  if(base.length!==1||!base[0].activity||!base[0].pkg)throw Error(components.length>1?'archive':'apk');
  const {pkg,activity,version}=base[0];
  if(components.some(x=>x.pkg!==pkg||x.version!==version)||new Set(components.map(x=>x.split)).size!==components.length)throw Error('archive');
  return {pkg,component:"'"+pkg+'/'+activity+"'",parts:[base[0].path,...components.filter(p=>p.split).map(p=>p.path)]};
}
