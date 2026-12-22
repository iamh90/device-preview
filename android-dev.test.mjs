import test from 'node:test';
import assert from 'node:assert/strict';
import {devOptions,configuredTap,prepareDebug,devAction} from './preview/android-dev.mjs';

test('isolated launch defaults, require explicit setup for sensitive options',()=>{
  assert.deepEqual(devOptions({},{}),{phone:'',root:false,tap:null});
  for(const options of [{testNumber:'123'},{testNumber:'1234567;id'},{testNumber:1234567},{adbRoot:true},{bridge:true},{bridge:1}]){
    assert.throws(()=>devOptions(options,{}),/profile/);
  }
  const setup={aosp:true,tap:configuredTap('Test TAP')};
  assert.equal(configuredTap('-help'),null);
  assert.equal(configuredTap('tap,x'),null);
  assert.throws(()=>devOptions({bridge:true,adbRoot:true},setup),/profile/);
  assert.equal(devOptions({bridge:true},setup).tap,'Test TAP');
  assert.equal(devOptions({adbRoot:true,testNumber:'+15555550129'},setup).root,true);
});
test('reject unverified targets, require confirmed debugging permissions',async()=>{
  const s={avd:'device-preview',dev:{root:true},cancel:new AbortController()};
  const calls=[];
  const adb=async(_,args)=>{calls.push(args.join(' '));return args[1]==='id'?'2000':'0'};
  await assert.rejects(prepareDebug(s,adb),/boot/);
  assert.equal(calls.length,0);
  s.verified=true;
  await assert.rejects(prepareDebug(s,adb),/debug/);
  assert(!calls.includes('root'));
});
test('no host file paths, oversized transfers or arbitrary commands',async()=>{
  const s={verified:true,phase:'live'};
  const res={writeHead(status){this.status=status;return this},end(){return this.status}};
  const adb=async(_,args)=>{assert.equal(args[1],'mkdir');return ''};
  const run=(name,size=1)=>devAction('import',s,{headers:{'x-file':encodeURIComponent(name),'content-length':size}},res,adb);
  for(const name of ['..','../file','dir/file','D:\\data','bad\nname','$(id)','file;ls','CON.txt'])assert.equal(await run(name),400);
  for(const size of [0,32*1024*1024+1])assert.equal(await run('test.png',size),413);
  s.closing=true;
  assert.equal(await run('test.png'),409);
});
