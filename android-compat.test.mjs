import test from 'node:test';
import assert from 'node:assert/strict';
import {selectedAdapter, samePackage, runtimeInfo, allowBackground, packageParts} from './preview/android-compat.mjs';

test('choose only an available host Vulkan adapter',()=>{
  const names=['Example GPU'],request={adapter:names[0]};
  assert.equal(selectedAdapter({gpu:'host'},request,names),names[0]);
  assert.equal(selectedAdapter({gpu:'auto'},{},[]),'');
  for(const [gpu,opts] of [['auto',request],['host',{...request,vulkanOff:true}],['host',{adapter:'unknown'}]]){
    assert.throws(()=>selectedAdapter({gpu},opts,names),/profile/);
  }
});
test('one launchable base, unique splits and one package and version',async()=>{
  const base={pkg:'test.app',activity:'test.app.Main',version:'3',split:'',path:'base.apk'};
  const part={...base,activity:undefined,split:'config.zh',path:'zh.apk'};
  assert.deepEqual(samePackage([part,base]).parts,['base.apk','zh.apk']);
  for(const set of [[part],[base,base],[base,part,part],[base,{...part,version:'2'}],[base,{...part,pkg:'other'}]]){
    assert.throws(()=>samePackage(set));
  }
  assert.deepEqual(await packageParts({},base.path,'apk'),['base.apk']);
  await assert.rejects(packageParts({mumu:true},base.path,'apks'),/archive/);
});
test('report guest timing and renderer separately from the host preference',async()=>{
  const s={adapter:'Requested',apps:new Map()};
  const info=await runtimeInfo(s,async(_,args)=>({
    gpu:'{"deviceName":"Actual"}',display:'Display id 0: renderFrameRate 60.000004',SurfaceFlinger:'8333333\n'
  }[args[2]]));
  assert.equal(info.requested,'Requested');
  assert.deepEqual(info.vk,['Actual']);
  assert.equal(info.refresh,120);
  assert.equal(info.hz,60);
  const missing=await runtimeInfo(s,async()=>{throw Error('unavailable')});
  assert.deepEqual(missing.vk,[]);
  assert.equal(missing.refresh,null);
});
test('background exemption requires verified Google session, installed app and opt-in',async()=>{
  const app={pkg:'test.app'},s={requested:{keepActive:true},verified:true,apps:new Map([[app.pkg,app]])};
  let calls=0;
  const adb=async()=>{calls++;return 'user,test.app,10001'};
  for(const override of [{mumu:true},{verified:false},{requested:{}},{apps:new Map()}]){
    await allowBackground({...s,...override},app,adb);
  }
  assert.equal(calls,0);
  await allowBackground(s,app,adb);
  assert.equal(app.exempt,true);
  assert.equal(calls,2);
});

test('48 kHz PCM matches browser playback and 40 ms microphone packets',async()=>{
  const {speakerFormat,micHeader}=await import('./preview/android-server.mjs');
  const read=(bytes,start)=>{
    let n=0,shift=0;
    for(const b of bytes.subarray(start)){
      n+=(b&127)*2**shift;
      if(b<128)return n;
      shift+=7;
    }
    throw Error('truncated varint');
  };
  assert.equal(read(speakerFormat,1),48000);
  assert.equal(read(micHeader,3),48000);
  assert.equal(read(micHeader,3+micHeader[1]),48000*0.04*2);
});
