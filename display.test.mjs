import test from 'node:test';
import assert from 'node:assert/strict';
import {localSize, lookup, parseArea} from './preview/monitor-lookup.mjs';
const d={model:'DELL U2723QE',modelCode:'DEL1234',widthPx:3840,heightPx:2160,widthMm:600,heightMm:340,source:'windows'};
test('EDID 优先，冲突或比例异常保留系统值', async()=>{
  const local=localSize({...d,timings:[[597,336]]});
  assert.equal(local.widthMm,597);
  let calls=0;
  assert.equal((await lookup(local,()=>calls++)).status,'local');
  assert.equal(calls,0);
  for(const timings of [[[597,336],[599,338]],[[300,300]],[]]) assert.deepEqual(localSize({...d,timings}),d);
});
test('只读官网明确标为可视区域的毫米值',()=>{
  assert.equal(parseArea('Product Dimensions 596 x 336 mm'),undefined);
  assert.deepEqual(parseArea('Active Display Size (HxV) (mm) 697.306 (H) x 392.234 (V) mm'),[697.306,392.234]);
  assert.equal(parseArea('Display area 596 x 336 mm Active area 597 x 337 mm'),undefined);
});
test('官网检索限制来源、型号和尺寸',async()=>{
  for(const [title,w,status] of [['U2723QE',596.74,'verified'],['U2723QEX',596,'manual'],['U2723QE',700,'manual']]){
    const seen=[];
    const result=await lookup(d,async url=>{
      seen.push(url);
      return {url,html:url.includes('bing.com')?'<link>https://dell.com.example.org/u2723qe</link><link>https://www.dell.com/support/u2723qe</link>':'<title>'+title+'</title>Active area '+w+' × 335.66 mm'};
    });
    assert.equal(result.status,status);
    assert.equal(seen.length,2);
    assert.equal(new URL(seen[1]).hostname,'www.dell.com');
  }
});
test('未识别品牌不向未知网站发请求',async()=>{
  assert.equal((await lookup({...d,modelCode:'ZZZ0000'},()=>assert.fail())).status,'manual');
});
