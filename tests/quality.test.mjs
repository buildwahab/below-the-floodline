import test from 'node:test';
import {strict as assert} from 'node:assert';
import {budget,Resolution} from '../src/quality.js';
test('adaptive render scale resists one cold frame and does not oscillate at 30 fps',()=>{
  const q=new Resolution();
  q.observe(.96);
  for(let i=0;i<161;i++)q.observe(1/60);
  assert.equal(q.ratio,1);
  for(let i=0;i<250;i++)q.observe(1/30);
  assert.equal(q.ratio,1);
  for(let i=0;i<22;i++)q.observe(.113);
  assert.equal(q.ratio,.46);
  for(let i=0;i<2000;i++)q.observe(.0166);
  assert.equal(q.ratio,1);
  assert.equal(q.observe(NaN),false);
});
test('pixel budget respects device pixel ratio, preset and software fallback',()=>{
  for(const [mode,w,h,dpr,mobile,soft,cap] of [
    ['high',3840,2160,2,false,false,3.72e6],
    ['auto',390,844,3,true,false,1.12e6],
    ['auto',1920,1080,1,false,true,.4e6],
    ['medium',2560,1440,1,false,false,1.46e6],
    ['low',1366,768,1,false,false,5.6e5]
  ]){
    const b=budget(mode,w,h,dpr,1,mobile,soft);
    assert.ok(b.scale<=dpr&&b.scale*b.scale*w*h<=cap+.1);
    assert.ok(b.reflection>0&&b.reflection<=1);
  }
});
test('small screens retain a resolution floor even under an unusually slow renderer',()=>{
  const {scale}=budget('auto',720,405,1,.46,true,true);
  assert.ok(scale*scale*720*405>=159999);
  assert.equal(budget('auto',360,288,1,.46,true,true).scale,1);
});
