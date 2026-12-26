// Browser interaction regression suite. Uses the exported HTML and normal
// mouse/key/touch events. Test mode advances the simulation clock on demand.
import {openBrowser,watch} from './browser.mjs';
import {testHost} from './test-host.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {PI,H} from '../src/geo.js';
const folder=process.env.RESULTS||'test-results';
await mkdir(folder,{recursive:true});
const host=await testHost(),browser=await openBrowser(),report=[];
const full=process.env.CHECK_IMAGES!=='0';
const which=process.env.CHECK_ONLY||'both';
async function run(mobile){
  const w=mobile?844:960,h=mobile?390:540;
  const label=mobile?'touch':'desktop';
  const context=await browser.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const page=await context.newPage();
  const errors=watch(page),cdp=await context.newCDPSession(page);
  const key=page.keyboard;
  const url=host.url+'?qa=1';
  const timing=Date.now();
  const info=()=>page.evaluate(()=>window.stationQA.info());
  const step=(dt=0,draw=false)=>page.evaluate(({dt,noDraw})=>window.stationQA.frame({dt,noDraw}),{dt,noDraw:!draw});
  const note=(name,i)=>{
    const row={label,name,mode:i.mode,x:+i.player.x.toFixed(3),z:+i.player.z.toFixed(3),yaw:+i.player.yaw.toFixed(3),time:+i.elapsed.toFixed(2),checkpoint:i.checkpoint,objective:i.objective};
    report.push(row);console.log(label,name,JSON.stringify(row));
  };
  async function photo(name,force=false){
    const i=await step(0,full||force);
    note(name,i);
    if(full||force)await page.screenshot({path:folder+'/'+label+'-'+name+'.png'});
    return i;
  }
  // CDP can acknowledge a touch move before Chromium delivers the coalesced
  // pointer event. Wait on the DOM event itself, independently of game state,
  // before advancing the controlled simulation clock.
  const moved=(x,y)=>page.waitForFunction(([x,y])=>{
    for(const [a,b] of window.testTouchMoves.values())
      if(Math.abs(a-x)<1&&Math.abs(b-y)<1)return true;
    return false;
  },[x,y],{timeout:15000});
  const touch=async(x,y,type='touchStart',id=1)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id,force:.9,radiusX:3,radiusY:3}]});
    if(type==='touchMove')await moved(x,y);
  };
  const click=async id=>mobile?page.locator(id).tap():page.locator(id).click();
  async function spin(angle){
    if(mobile){
      let dx=-angle*Math.min(w,h)/2.14;
      const x=dx>0?w*.44:w*.918,y=h*.588;
      await touch(x,y);await touch(x+dx,y,'touchMove');await touch(0,0,'touchEnd');
      await step(.075);
    }else{
      const code=angle<0?'ArrowRight':'ArrowLeft';
      await key.down(code);await step(Math.abs(angle)/1.927);await key.up(code);
    }
    return step(.2);
  }
  async function move(time,side=0){
    let result;
    if(mobile){
      const pad=await page.locator('#pad').boundingBox();
      const x=pad.x+pad.width*.5,y=pad.y+pad.height*.5;
      await touch(x,y);
      await touch(x+pad.width*.45*side,side?y:y-pad.width*.45,'touchMove');
      result=await step(time);await touch(0,0,'touchEnd');
    }else{
      const code=side?(side===1?'KeyD':'KeyA'):'KeyW';
      await key.down(code);result=await step(time);await key.up(code);
    }
    return step(.58);
  }
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!window.stationQA);
    if(mobile)await page.evaluate(()=>{
      const moves=window.testTouchMoves=new Map();
      const clear=e=>moves.delete(e.pointerId);
      for(const type of ['pointerdown','pointerup','pointercancel'])window.addEventListener(type,clear,true);
      window.addEventListener('pointermove',e=>{
        if(e.pointerType==='touch')moves.set(e.pointerId,[e.clientX,e.clientY]);
      },true);
    });
    assert.equal((await info()).mode,'title');
    console.log(label,'ready in',Date.now()-timing,'ms');
    // The first deliberate gesture comes before any warm-up or recording.
    await click('#begin');let state=await step(.36);
    assert.equal(state.mode,'play');assert.ok(state.torch>.95);
    if(mobile)await click('#light');else await key.press('f');
    state=await step(.36);assert.ok(state.torch<.04);
    if(mobile)await click('#light');else await key.press('f');
    await step(.22);await photo('start');
    if(mobile)await click('#pause');else await key.press('p');
    assert.equal((await step(.25)).mode,'pause');await click('#back');
    assert.equal((await step(.13)).mode,'play');
    if(!mobile){
      // The settings can be changed in-game without a forced restart.
      await key.press('p');
      assert.equal((await step(.02)).mode,'pause');
      await page.locator('#motion').check();
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('floodline:reduced'))),true);
      await page.locator('#motion').uncheck();
      await page.locator('#quality').selectOption('medium');
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('floodline:quality'))),'medium');
      await page.locator('#quality').selectOption('auto');
      await click('#back');await step(.1);
      const x=w*.54,y=h*.59;
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+48,y+7,{steps:2});await page.mouse.up();
      state=await step(.1);
      assert.ok(state.player.yaw<0,'drag look should change aim');
      await page.mouse.move(x+48,y+7);await page.mouse.down();await page.mouse.move(x,y,{steps:2});await page.mouse.up();
    }
    await spin(-.098);
    state=await move(4.299);note('platform',state);
    assert.ok(Math.abs(state.player.z+.68)<.13);
    await spin(H);await photo('door');
    state=await move(1.616);assert.ok(state.player.x< -3.04&&state.player.x> -3.27);
    await spin(-H);await photo('carriage');
    state=await move(2.279);assert.equal(state.prompt,'jump');await photo('obstacle');
    if(mobile)await click('#jump');else await key.press('Space');
    state=await move(2.879);note('jumped',state);assert.ok(state.player.z< -12.51&&state.player.z> -13.375);
    await spin(-H);await photo('second-door');
    state=await move(2.222);assert.equal(state.checkpoint,1);await spin(H);
    state=await move(.882);assert.equal(state.prompt,'pump');await photo('pump');
    if(mobile)await click('#use');else await key.press('e');
    state=await step(.7,true);assert.equal(state.mode,'panel');
    await photo('puzzle');
    const proj=h*.425/(2*(1.11+.036*Math.tan(33*PI/180)));
    for(const [j,cell] of [3,0,0,1,4,4,5,5,5,2,2].entries()){
      const x=w*.5+(cell%3-1)*proj,y=h*.5+(cell<3?-.455:.545)*proj;
      if(mobile)await page.touchscreen.tap(x,y);
      else if(j===0)await key.press('e');else await page.mouse.click(x,y);
      state=await step(.224);
      if(j===5)await photo('half-routed');
    }
    console.log('flow',state.flow,'turns',state.turns);
    assert.ok(state.flow.connected,'route should now conduct');assert.equal(state.checkpoint,2);
    await photo('connected');await step(2.62);await photo('pumping');
    state=await step(3.65);assert.equal(state.gate,1);assert.ok(state.water<0);
    await photo('drained');
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('floodline:progress')));
    assert.ok(saved.checkpoint===2&&saved.moves===11&&saved.elapsed>15);
    if(!mobile&&process.env.CHECK_RELOAD==='1'){
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>!!window.stationQA);
      assert.equal(await page.locator('#begin b').textContent(),'Continue');
      await click('#begin');
      state=await step(.12);
      assert.ok(state.checkpoint===2&&state.gate===1&&state.water<0);
      assert.ok(Math.abs(state.elapsed-saved.elapsed-.12)<.001);
      await spin(.189);
      await move(.168);await move(.344,1);
      note('restore',await info());
    }else{
    await move(.661,-1);state=await move(1.062);note('behind-pump',state);
    await move(.426,1);
    }
    await photo('stairs');
    state=await move(2.35);note('above-water',state);
    await photo('ascent');
    state=await move(1.972);await photo('concourse');state=await move(1.756);assert.equal(state.mode,'end');await step(1.52);
    await photo('end');
    assert.match(await page.locator('#result').textContent(),/11 pipe turns/);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('floodline:checkpoint'))),0);
    await click('#replay');state=await step(.33);assert.equal(state.mode,'play');assert.equal(state.checkpoint,0);
    if(mobile){
      // Real simultaneous touch points. The left thumb remains engaged while
      // the right thumb taps Jump, then both fingers are lifted together.
      const pad=await page.locator('#pad').boundingBox();
      const jump=await page.locator('#jump').boundingBox();
      const x=pad.x+pad.width*.5,y=pad.y+pad.height*.5;
      const held={x,y:y-pad.height*.406,id:1,force:.8,radiusX:3,radiusY:3};
      await touch(x,y);await touch(held.x,held.y,'touchMove');
      const press={x:jump.x+jump.width/2,y:jump.y+jump.height/2,id:2,force:.77,radiusX:3,radiusY:3};
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[held,press]});
      state=await step(.245);
      assert.ok(state.player.foot>.7&&state.player.z<9,'simultaneous stick and jump');
      await touch(0,0,'touchEnd');
      note('two-thumbs',state);
      await step(.761);
      const twilight=await page.locator('#light').boundingBox();
      const lamp={...press,x:twilight.x+twilight.width/2,y:twilight.y+twilight.height/2};
      const start=(await info()).player;
      await touch(x,y);await touch(held.x,held.y,'touchMove');
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[held,lamp]});
      state=await step(.259);
      assert.ok(state.player.z<start.z-.25&&state.torch<.04,'simultaneous stick and lamp');
      assert.equal(await page.locator('#light').getAttribute('aria-pressed'),'false');
      await touch(0,0,'touchEnd');
      note('stick-and-lamp',state);
      const aim={...press,x:w*.61,y:h*.45};
      const before=state.player;
      await touch(x,y);await touch(held.x,held.y,'touchMove');
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[held,aim]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[held,{...aim,x:aim.x+60}]});
      await moved(aim.x+60,aim.y);
      state=await step(.26);
      assert.ok(state.player.z<before.z-.25&&Math.abs(state.player.yaw-before.yaw+60*2.14/h)<.012,'simultaneous stick and look');
      await touch(0,0,'touchEnd');
      note('stick-and-look',state);
    }
    assert.deepEqual(errors,[]);
    console.log(label,'PASS',Date.now()-timing,'ms');
  }catch(err){
    console.error(label,'failure',err,errors,await info().catch(()=>({})));
    await step(0,true).catch(()=>{});
    await page.screenshot({path:folder+'/'+label+'-failed.png'}).catch(()=>{});
    throw err;
  }finally{
    await context.close();
    await writeFile(folder+'/route-log.json',JSON.stringify(report,null,2));
  }
}
try{
  if(which!=='touch')await run(false);
  if(which!=='desktop')await run(true);
}finally{
  await browser.close();host.close();
}
