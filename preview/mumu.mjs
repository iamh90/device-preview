// Local opt-in only. Never fall back to index 0 or an arbitrary adb device.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {setTimeout as delay} from 'node:timers/promises';

const run=promisify(execFile);
const opts={windowsHide:true,timeout:12000};
export async function startMuMu(s,adb,guard){
  const {manager,index,created}=s.mumu;
  if(!Number.isInteger(index)||index<1||!created)throw Error('setup');
  const cli=async (verb,...args)=>(await run(manager,[verb,'-v',String(index),...args],opts)).stdout;
  async function info(){
    const data=JSON.parse(await cli('info'));
    const vm=data[index]??data;
    if(Number(vm.index)!==index||vm.name!=='device-preview'||vm.created_timestamp!==created)throw Error('setup');
    return vm;
  }
  const vm=await info();
  guard(s);
  if(vm.is_process_started)throw Error('busy');
  // Write only to the previously verified, powered-off preview instance.
  const {cores,memoryMB,width,height,dpi}=s.profile;
  const values={
    performance_mode:'custom', 'performance_cpu.custom':cores, 'performance_mem.custom':memoryMB/1024,
    resolution_mode:'custom','resolution_width.custom':width,
    'resolution_height.custom':height,'resolution_dpi.custom':dpi
  };
  const mismatch=data=>Object.entries(values).filter(([k,v])=>
    typeof v==='number'?Number(data[k])!==v:data[k]!==v);
  const read=async()=>JSON.parse(await cli('setting','-aw'));
  const changes=mismatch(await read());
  guard(s);
  if(changes.length){
    await cli('setting',...changes.flatMap(([k,v])=>['-k',k,'-val',String(v)]));
    if(mismatch(await read()).length)throw Error('profile');
  }
  if((await info()).is_process_started)throw Error('busy');
  guard(s);
  const launch=cli('control','launch');
  s.shutdown=async()=>{
    await launch.catch(()=>{});
    if(s.serial)await run(s.adb,['disconnect',s.serial],opts).catch(()=>{});
    await info();
    await cli('control','shutdown');
    for(let i=0;i<20;i++) {
      if(!(await info()).is_process_started)return;
      await delay(400);
    }
    throw Error('shutdown');
  };
  await launch;
  for(let i=0;i<90;i++){
    guard(s);
    const vm=await info();
    if(vm.is_process_started && !s.hidden) {
      await cli('control','hide_window');
      s.hidden=true;
    }
    if(vm.is_android_started && vm.adb_host_ip==='127.0.0.1' && Number(vm.adb_port)>1024 && Number(vm.adb_port)<=65535){
      guard(s);
      s.serial='127.0.0.1:'+Number(vm.adb_port);
      await run(s.adb,['connect',s.serial],opts);
      const ready=await adb(s,['shell','getprop','sys.boot_completed']).catch(()=>'');
      if(ready.trim()==='1'){
        const check=await info();
        guard(s);
        if(!check.is_android_started || check.adb_port!==vm.adb_port)throw Error('boot');
        return;
      }
    }
    await delay(1000,undefined,{signal:s.cancel.signal});
  }
  throw Error('boot');
}
