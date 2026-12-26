// Full end-to-end keyboard run at the regular URL. By default only
// requestAnimationFrame time is controlled. The optional drag variant
// simulates a browser that refuses pointer lock and uses a mouse drag.
// Neither route reads or writes game internals.
// The route is judged by visible instructions, settings and checkpoint storage.
import {openBrowser,watch} from './browser.mjs';
import {testHost} from './test-host.mjs';
import {strict as assert} from 'node:assert';
import {mkdir,writeFile} from 'node:fs/promises';

const folder=process.env.RESULTS||'test-results';
const dragOnly=process.env.CHECK_DRAG==='1';
await mkdir(folder,{recursive:true});
const host=await testHost(),browser=await openBrowser();
const report=[];
try{
  const page=await browser.newPage({viewport:{width:720,height:405},deviceScaleFactor:1,reducedMotion:'no-preference'});
  const errors=watch(page),keyboard=page.keyboard,requests=[];
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  const click=async id=>{
    const rect=await page.locator(id).boundingBox();assert.ok(rect);
    await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
  };
  if(dragOnly)await page.addInitScript(()=>{
    HTMLCanvasElement.prototype.requestPointerLock=function(){
      return Promise.reject(new DOMException('Pointer lock unavailable in this context','NotAllowedError'));
    };
  });
  await page.addInitScript(()=>{
    const realRAF=window.requestAnimationFrame.bind(window);
    let pause=false,pending=[],tick=0,accept=null;
    window.requestAnimationFrame=cb=>{
      if(pause){pending.push(cb);return -pending.length;}
      return realRAF(t=>{
        if(accept){pause=true;tick=t;}
        cb(t);
        if(accept){accept();accept=null;}
      });
    };
    window.testClock={
      hold(){return new Promise(resolve=>{accept=resolve;});},
      advance(time){
        while(time>.0001){
          const delta=Math.min(95,time);
          time-=delta;tick+=delta;
          const work=pending;pending=[];
          if(!work.length)throw new Error('Application stopped requesting animation frames');
          for(const cb of work)cb(tick);
        }
      }
    };
  });
  const advance=async seconds=>{
    let ms=seconds*1000;
    while(ms>.0001){
      const span=Math.min(760,ms);
      await page.evaluate(dt=>{
        window.testClock.advance(dt);
        // Limit queued frames on CPU-only WebGL. A one-pixel synchronisation
        // point leaves the rendering and application state untouched.
        const gl=document.getElementById('game').getContext('webgl2');
        const p=new Uint8Array(4);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
      },span);
      ms-=span;
    }
  };
  async function note(name){
    const row=await page.evaluate(()=>{
      const get=id=>document.getElementById(id);
      const text=id=>get(id).textContent;
      return {mode:get('ui').dataset.mode,location:text('location'),goal:text('goal'),hint:text('hint'),result:text('result'),
        saved:JSON.parse(localStorage.getItem('floodline:checkpoint')||'0'),
        pointer:document.pointerLockElement===get('game'),width:get('game').width,height:get('game').height};
    });
    console.log(name,JSON.stringify(row));report.push({name,...row});
    await page.screenshot({path:folder+'/regular-'+name+'.png',timeout:120000});
    assert.deepEqual(errors,[]);return row;
  }
  const hold=async(key,seconds)=>{
    await keyboard.down(key);await advance(seconds);await keyboard.up(key);await advance(.428);
  };
  const walk=seconds=>hold('w',seconds);
  const yaw=amount=>hold(amount<0?'ArrowRight':'ArrowLeft',Math.abs(amount)/1.927);
  await page.goto(host.url,{waitUntil:'domcontentloaded'});
  await page.locator('#game[data-ready="1"]').waitFor({timeout:120000});
  assert.ok(await page.evaluate(()=>!window.stationQA&&location.search===''));
  await page.evaluate(()=>window.testClock.hold());
  assert.equal((await note('title')).mode,'title');
  await click('#begin');await advance(.87);
  const start=await note('start');assert.equal(start.mode,'play');
  await keyboard.press('m');
  if(dragOnly){
    assert.equal(start.pointer,false);
    await page.mouse.move(345,196);await page.mouse.down();
    await page.mouse.move(373,196,{steps:4});await page.mouse.up();
    await advance(.428);
  }else await yaw(-.098);
  await walk(4.299);
  await yaw(Math.PI/2);await walk(1.616);await yaw(-Math.PI/2);
  assert.match((await note('carriage')).location,/Carriage/);
  await walk(2.279);assert.match((await note('jump')).hint,/SPACE/);
  await keyboard.press('Space');await walk(2.879);
  assert.match((await note('back-door')).goal,/open doors/);
  await yaw(-Math.PI/2);await walk(2.222);await yaw(Math.PI/2);await walk(.882);
  const approach=await note('approach');
  assert.equal(approach.saved,1);assert.match(approach.hint,/Operate pump/);
  await keyboard.press('e');await advance(.536);
  assert.equal((await note('puzzle')).mode,'panel');
  for(const key of ['e','ArrowUp','e','e','ArrowRight','e','ArrowDown','e','e','ArrowRight','q','ArrowUp','e','e']){
    await keyboard.press(key);await advance(key.startsWith('Arrow')?.08:.195);
  }
  assert.equal((await note('connected')).saved,2);
  await advance(5.961);
  const go=await note('drained');assert.equal(go.mode,'play');assert.match(go.goal,/stairs/);
  await hold('a',.661);await walk(1.062);await hold('d',.426);
  await walk(2.35);assert.match((await note('ascent')).location,/Stairs/);
  await walk(1.972);assert.match((await note('concourse')).goal,/green turnstiles/);
  await walk(1.756);await advance(1.44);
  const finish=await note('end');
  assert.equal(finish.mode,'end');assert.match(finish.result,/9 pipe turns/);assert.equal(finish.saved,0);
  await click('#replay');await advance(.198);
  assert.equal((await note('replay')).mode,'play');
  assert.deepEqual(requests,[host.url]);
  if(dragOnly)assert.ok(report.every(r=>!r.pointer),'mouse lock unexpectedly active');
  console.log('Regular entry,',dragOnly?'drag without pointer lock,':'keyboard-only route,','actual checkpoint storage, ending and replay passed.');
}finally{
  await writeFile(folder+'/regular-route.json',JSON.stringify(report,null,2));
  await browser.close();host.close();
}
