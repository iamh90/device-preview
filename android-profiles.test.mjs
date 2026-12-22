import assert from 'node:assert/strict';
import {test} from 'node:test';
import {peerProfiles,screens,performanceModes,androidProfile,googleArguments,touchPixels,isPreviewAvd} from './preview/android-profiles.mjs';

test('screen geometry, input mapping and Google launch arguments',()=>{
  assert.equal(screens.size,30);
  for(const id of screens.keys()){
    for(const mode of performanceModes.keys()){
      const p=androidProfile(id,mode);
      const {width,height,dpWidth,dpHeight,dpi}=p;
      assert.equal(width*160/dpi,dpWidth);
      assert.equal(height*160/dpi,dpHeight);
      assert.deepEqual(touchPixels([0,0,1,1],p),[0,0,width-1,height-1]);
      assert.deepEqual(touchPixels([.5,.5,0,0],p),[width/2,height/2,0,0]);
      const args=googleArguments(p);
      assert.equal(args[args.indexOf('-cores')+1],mode==='light'?'2':'4');
      assert.equal(args[args.indexOf('-memory')+1],mode==='light'?'2048':'4096');
      assert.equal(args[args.indexOf('-gpu')+1],'auto');
      assert(args.includes('-no-window'));
      assert.equal(args[args.indexOf('-feature')+1],'-QuickbootFileBacked');
      assert.equal(args[args.indexOf('-avd')+1],'device-preview');
    }
  }
});
test('reject unexpected screen and performance input',()=>{
  assert.throws(()=>androidProfile('unknown'));
  assert.throws(()=>androidProfile('pixel-9','-memory 10000'));
});

test('only the dedicated emulator passes the ADB name check',()=>{
  for(const eol of ['\n','\r\n','\r\r\n']){
    assert.ok(isPreviewAvd('device-preview'+eol+'OK'+eol,'1\n'));
    assert.ok(!isPreviewAvd('device-preview-old'+eol,'1'));
    assert.ok(!isPreviewAvd('other'+eol+'device-preview','1'));
    assert.ok(!isPreviewAvd('device-preview'+eol,'0'));
  }
});

test('custom settings stay bounded and cannot inject emulator flags',()=>{
  const p=androidProfile('galaxy-s25-ultra','light',{width:1440,height:720,dpi:240,cores:4,memoryMB:3072,gpu:'software'});
  assert.deepEqual([p.dpWidth,p.dpHeight],[960,480]);
  const args=googleArguments(p);
  for(const [flag,value] of [['-gpu','software'],['-memory','3072'],['-cores','4'],['-feature','-QuickbootFileBacked']])
    assert.equal(args[args.indexOf(flag)+1],value);
  for(const input of [null,[],{cores:200},{memoryMB:64000},{gpu:'-port'},{width:101},{width:3200,height:3200},{dpi:0},{dpi:"-s"}])
    assert.throws(()=>androidProfile(undefined,undefined,input),/profile/);
});

test('deliver each completed H264 picture as soon as the next header arrives',async()=>{
  const {packets}=await import('./preview/annex.mjs');
  const nal=(...bytes)=>Buffer.from([0,0,0,1,...bytes]);
  const first=Buffer.concat([nal(103,100,1,32),nal(104,81),nal(101,128,22),nal(101,64,99)]);
  const next=nal(65,128,34);
  const stream=Buffer.concat([first,next,nal(65,128,42)]);
  for(let cut=1;cut<stream.length;cut++){
    const out=[];
    for await(const frame of packets([stream.subarray(0,cut),stream.subarray(cut)]))out.push(frame);
    assert.equal(out.length,2);
    assert.deepEqual(out[0].subarray(5),first);
    assert.equal(out[0][4],1);
    assert.deepEqual(out[1].subarray(5),next);
    assert.equal(out[1][4],0);
  }
  let bytesRead=0;
  async function* input(){
    for(const n of stream){bytesRead++;yield Buffer.from([n])}
  }
  for await(const frame of packets(input())){
    assert.equal(bytesRead,first.length+6);
    assert.deepEqual(frame.subarray(5),first);
    break;
  }
  assert.ok(bytesRead<stream.length);
});

import {retrySoftware,verifiedInput} from './preview/android-server.mjs';

test('only retry automatic multi-display startup after failed emulator exited',()=>{
  const s={profile:{gpu:'auto'},views:[{},{}],exited:true};
  const error=new Error('boot');
  assert.equal(retrySoftware(s,error),true);
  for(const change of [{views:[{}]},{exited:false},{verified:true},{profile:{gpu:'host'}},{profile:{gpu:'software'}}]){
    assert.equal(retrySoftware({...s,...change},error),false);
  }
  assert.equal(retrySoftware(s,new Error('busy')),false);
});

test('stream touch compatibility checks the emulator, architecture and native size',()=>{
  const version='Pkg.Revision=37.3.10\r\n';
  const cfg='abi.type = x86_64\r\nhw.lcd.height = 1664\r\nhw.lcd.width = 768\r\n';
  const profile=androidProfile();
  for(const text of [cfg,cfg.replaceAll(' ','')])assert.equal(verifiedInput(version,text,profile),true);
  assert.equal(verifiedInput('Pkg.Revision=37.3.100',cfg,profile),false);
  assert.equal(verifiedInput(version,cfg.replace('x86_64','arm64'),profile),false);
  assert.equal(verifiedInput(version,cfg,{width:1664,height:768}),false);
  assert.equal(verifiedInput(version,'',profile),false);
});

test('secondary display rotation swaps px and dp per slot and leaves the presets intact',()=>{
  for (const [key,base] of screens) {
    const [p]=peerProfiles('custom',{peers:[key],rotatedPeers:[key]});
    assert.deepEqual([p.width,p.height,p.dpWidth,p.dpHeight,p.dpi],
      [base.height,base.width,base.dpHeight,base.dpWidth,base.dpi]);
    assert.deepEqual(touchPixels([0,0,1,1],p),[0,0,base.height-1,base.width-1]);
    assert.deepEqual(peerProfiles('custom',{peers:[key]})[0],androidProfile(key));
  }
  const [a,b]=peerProfiles('pixel-9',{peers:['iphone-16','custom-fold'],rotatedPeers:['custom-fold'],
    customPeers:{'custom-fold':{width:1200,height:1600,dpi:320}}});
  assert.deepEqual(a,androidProfile('iphone-16'));
  assert.deepEqual([b.width,b.height,b.dpWidth,b.dpHeight],[1600,1200,800,600]);
  for(const rotatedPeers of [true,'iphone-16',['pixel-9'],['iphone-16','iphone-16']]){
    assert.throws(()=>peerProfiles('pixel-9',{peers:['iphone-16','ipad-mini'],rotatedPeers}),/profile/);
  }
  assert.throws(()=>peerProfiles('pixel-9',{peers:['pixel-9']}),/profile/);
});
