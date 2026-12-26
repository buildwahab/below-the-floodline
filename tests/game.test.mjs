import test from 'node:test';
import {strict as assert} from 'node:assert';
import {Game,trace,PUZZLE_START,PUMP,WATER_LOW} from '../src/game.js';
test('the hydraulic circuit has exactly one solution, routed through all six elbows',()=>{
  const correct=[];
  for(let k=0;k<4096;k++){
    const t=Array.from({length:6},(_,i)=>(k>>(i*2))&3);
    if(trace(t).connected)correct.push(t);
  }
  assert.deepEqual(correct,[[1,2,1,3,0,3]]);
  assert.equal(trace(PUZZLE_START).connected,false);
});
test('substepping cannot tunnel through the barrier',()=>{
  const g=new Game();g.start();g.player.yaw=0;g.update(10,{z:1,run:true});
  assert.ok(g.player.z> -6.5&&g.player.z< -6.2);
});
test('door hints are silent along the route and point back only after overshooting',()=>{
  const g=new Game();g.start();
  Object.assign(g.player,{x:.6,z:-.72,yaw:0});
  assert.equal(g.prompt,'');
  g.update(3,{z:1});
  assert.equal(g.prompt,'behind');
  g.look(Math.PI,0);assert.equal(g.prompt,'entrance');
  Object.assign(g.player,{x:-3.17,z:-15.17,yaw:0});
  assert.equal(g.prompt,'behind');
  g.look(-Math.PI,0);assert.equal(g.prompt,'rear');
  g.player.z=-12.88;assert.equal(g.prompt,'');
});
test('pause, flashlight, jump, resume and wading',()=>{
  const g=new Game();g.start();g.flashlight();g.jump();g.update(.24,{z:1});
  assert.ok(g.player.foot>.74);assert.equal(g.torch,0);
  g.pause();const t=g.t;g.update(5,{z:1});assert.equal(g.t,t);
  g.resume();g.update(2,{z:1});assert.ok(g.rippleCount>1);assert.equal(g.player.grounded,true);
});
test('pump proximity, routing, drainage, checkpoint, stairs and exit',()=>{
  const events=[];const g=new Game((...e)=>events.push(e));g.start(1);
  g.use();assert.equal(g.mode,'play');
  Object.assign(g.player,{x:PUMP.x,z:PUMP.z+1.77,yaw:0});
  g.use();assert.equal(g.mode,'panel');
  for(const i of [3,0,1,4,5,2])while((g.turns[i]&3)!==[1,2,1,3,0,3][i])g.rotate(i);
  assert.equal(g.checkpoint,2);g.update(6);
  assert.equal(g.gate,1);assert.ok(Math.abs(g.water-WATER_LOW)<.001);
  assert.equal(g.mode,'play');
  g.recall();assert.equal(g.checkpoint,2);
  Object.assign(g.player,{x:1.21,yaw:0});
  g.update(7,{z:1});assert.equal(g.mode,'end');assert.ok(g.player.foot>3.9);
  assert.ok(events.some(([e])=>e==='finish'));
});
test('draining starts at the present flood level and a saved result survives reload',()=>{
  const g=new Game();g.start(1);g.update(54);
  Object.assign(g.player,{x:PUMP.x,z:PUMP.z+1.73,yaw:0});
  g.use();g.update(.55);
  const high=g.water;
  for(const i of [3,0,0,1,4,4,5,5,5,2,2])g.rotate(i);
  g.update(.11);
  assert.equal(g.water,high);
  for(let i=0;i<200;i++){
    const t=g.water;g.update(.033);assert.ok(t>=g.water);
  }
  const saved={checkpoint:g.checkpoint,elapsed:g.elapsed,moves:g.moves};
  const h=new Game();h.start(saved.checkpoint,saved);
  assert.equal(h.moves,11);assert.equal(h.elapsed,g.elapsed);
  assert.equal(h.water,WATER_LOW);assert.ok(h.cleared);
  h.start(0,saved);assert.equal(h.elapsed,0);assert.equal(h.moves,0);
});
test('jump hint is only visible while approaching the trolley',()=>{
  const g=new Game();g.start();
  Object.assign(g.player,{x:-3.14,z:-6.06,yaw:0});
  g.update(.1);assert.equal(g.prompt,'jump');
  g.jump();g.update(.88,{z:1});
  assert.ok(g.player.z<-7.2);assert.equal(g.prompt,'');
  g.look(Math.PI,0);assert.equal(g.prompt,'jump');
});
test('a jump from rest while pressed against the trolley clears it',()=>{
  for(const x of [-3.95,-3.19]){
    for(const run of [true,false]){
      const g=new Game();g.start();Object.assign(g.player,{x,z:-4.5,yaw:0});
      g.update(1.85,{z:1,run});
      assert.ok(g.player.z>-6.5);
      assert.equal(g.prompt,'jump');g.jump();
      g.update(1.13,{z:1,run});
      assert.ok(g.player.z<-8,'the jump should carry a wading player forward');
    }
  }
});
test('returning to a checkpoint during drainage leaves the gate interlocked',()=>{
  const g=new Game();g.start(1);
  Object.assign(g.player,{x:PUMP.x,z:PUMP.z+1.77,yaw:0});
  g.use();for(const i of [3,0,0,1,4,4,5,5,5,2,2])g.rotate(i);
  g.update(2);g.pause();g.recall();
  assert.equal(g.checkpoint,2);
  assert.equal(g.mode,'play');assert.equal(g.gate,0);
  g.update(1.8,{z:1,run:true});
  assert.ok(g.player.z>-23.35);
  // Face up the stairs towards the centre turnstile.
  g.look(-g.player.yaw,0);
  g.update(5,{z:1,run:true});
  assert.equal(g.mode,'end');
});
test('a forward walk through the centre aisle glances off the round poles',()=>{
  for(const x of [-3.6,-3.58,-3.56]){
    const g=new Game();g.start();
    Object.assign(g.player,{x,z:-.695,yaw:0});
    for(let frame=0;frame<240;frame++){
      g.update(1/60,{z:1});
      assert.ok(Math.hypot(g.player.x+3.58,g.player.z+2.3)>.256);
    }
    assert.ok(g.player.z<-6.3&&g.player.z>-6.5);
    assert.equal(g.prompt,'jump');
  }
});
test('first input keeps water phase and the title pose, then eases into walking height',()=>{
  for(const aspect of [16/9,.46]){
    const g=new Game();g.update(3.438);
    const before=g.camera(aspect),water=g.water;
    g.start();
    const after=g.camera(aspect);
    for(const name of ['x','y','z','yaw','pitch','roll','fov'])assert.ok(Math.abs(after[name]-before[name])<1e-6);
    assert.equal(g.water,water);assert.equal(g.elapsed,0);
    g.update(1.3);
    const settled=g.camera(aspect);
    assert.equal(settled.x,g.player.x);assert.equal(settled.yaw,g.player.yaw);
  }
});
