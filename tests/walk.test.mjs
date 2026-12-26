import test from 'node:test';
import {strict as assert} from 'node:assert';
import {Game,PUMP} from '../src/game.js';
for(const [name,intervals] of Object.entries({
  '60 Hz':[1/60],
  '30 Hz':[1/30],
  '144 Hz':[1/144],
  'changing frame times':[1/120,.096,.064,1/60,.038,.026,.093,1/30]
}))test('continuous walk through both doors, pump and exit at '+name,()=>{
  const notices=[];
  const g=new Game((...args)=>notices.push(args));g.start(0);
  const p=g.player;
  let tick=0;
  function to(x,z,autoJump=false){
    let jumped=false;
    for(let i=0;i<1200;i++){
      const dx=x-p.x,dz=z-p.z;
      const dist=Math.hypot(dx,dz);
      if(dist<.094)return;
      g.look(Math.atan2(-dx,-dz)-p.yaw,-p.pitch);
      if(autoJump&&!jumped&&p.z< -5.86){g.jump();jumped=true;}
      g.update(intervals[tick++%intervals.length],{z:Math.min(1,dist*4)});
    }
    assert.fail('Stopped at '+JSON.stringify(p)+' going to '+x+', '+z+' in '+g.mode);
  }
  to(.3,4.439);
  to(-.917,-.68);
  to(-3.165,-.68);
  assert.equal(g.inCar,true);
  to(-3.155,-5.37);
  to(-3.155,-10.44,true);
  to(-3.111,-12.91);
  to(-.354,-12.91);
  assert.equal(g.checkpoint,1);
  to(PUMP.x,PUMP.z+1.9);
  g.look(-p.yaw,-p.pitch);
  g.use();
  assert.equal(g.mode,'panel');
  for(const i of [3,0,0,1,4,4,5,5,5,2,2]){g.rotate(i);g.update(.22);}
  assert.ok(g.cleared);
  g.update(5.938);
  to(-.142,-15.28);to(-.172,-18.633);to(1.214,-21.581);to(1.219,-35.18);
  g.update(.45,{z:1});
  assert.equal(g.mode,'end');assert.ok(notices.some(e=>e[0]==='jump'));
});
