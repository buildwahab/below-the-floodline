// Simulate display and storage limitations in the test page only. The
// release game still runs its ordinary initialization and renderer.
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {openBrowser,watch} from './browser.mjs';
import {route,applyControl} from './route.mjs';
import {Game} from '../src/game.js';
import {testHost} from './test-host.mjs';

const folder=process.env.RESULTS||'test-results';
await mkdir(folder,{recursive:true});
const host=await testHost(),browser=await openBrowser();
try{
  const noWebGL=await browser.newPage({viewport:{width:720,height:405}});
  await noWebGL.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return kind==='webgl2'?null:get.call(this,kind,...args);
    };
  });
  await noWebGL.goto(host.url,{waitUntil:'domcontentloaded'});
  await noWebGL.locator('#loading.error').waitFor();
  assert.match(await noWebGL.locator('#loading').textContent(),/WebGL 2/);
  assert.equal(await noWebGL.locator('#begin').isVisible(),false);
  await noWebGL.screenshot({path:folder+'/no-webgl.png'});
  await noWebGL.close();
  console.log('Missing WebGL 2 produces a readable launch message.');

  const page=await browser.newPage({viewport:{width:720,height:405}});
  const errors=watch(page);
  // Exercise the unsigned-byte framebuffer fallback and blocked-storage path.
  await page.addInitScript(()=>{
    const get=WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension=function(name){
      return name.toLowerCase()==='ext_color_buffer_float'?null:get.call(this,name);
    };
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage unavailable in test.','SecurityError');}});
  });
  await page.goto(host.url+'?qa=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.stationQA,null,{timeout:150000});
  const summary=()=>page.evaluate(()=>window.stationQA.info());
  assert.equal((await summary()).fp,false);
  await page.locator('#begin').click();
  const {frames,events}=route();
  const save=events.find(e=>e.name==='save').f;
  // A save fires on crossing the door in a physics substep. The subsequent
  // end-of-frame time may be up to one frame later than that exact event.
  let savedAt;
  const model=new Game(event=>{if(event==='save')savedAt=model.elapsed;});
  model.start();
  for(let i=0;i<=save;i++)applyControl(model,frames[i].command);
  const state=await page.evaluate(commands=>{
    for(const command of commands)window.stationQA.frame({...command,noDraw:true});
    return window.stationQA.frame({dt:0});
  },frames.slice(0,save+1).map(f=>f.command));
  assert.equal(state.checkpoint,1);
  await page.screenshot({path:folder+'/no-storage.png'});
  await page.keyboard.press('p');
  await page.locator('#quit').click();
  assert.equal(await page.locator('#begin b').textContent(),'Continue');
  await page.locator('#begin').click();
  const resumed=await summary();
  assert.equal(resumed.checkpoint,1);
  assert.equal(resumed.elapsed,savedAt);
  assert.ok(state.elapsed>=savedAt&&state.elapsed-savedAt<frames[save].command.dt);
  console.log('No storage and no floating-point color buffer. Continue restored the first checkpoint in memory.');

  const supported=await page.evaluate(()=>{
    const gl=document.getElementById('game').getContext('webgl2');
    window.testLoss=gl.getExtension('WEBGL_lose_context');
    if(!window.testLoss)return false;
    window.testLoss.loseContext();
    return true;
  });
  if(!supported)throw new Error('This browser does not expose WEBGL_lose_context for the recovery test.');
  await page.locator('#recovery').waitFor({state:'visible'});
  assert.equal((await summary()).mode,'pause');
  await page.keyboard.press('p');
  assert.equal((await summary()).mode,'pause');
  await page.screenshot({path:folder+'/display-lost.png'});
  await page.evaluate(()=>window.testLoss.restoreContext());
  await page.locator('#recovery').waitFor({state:'hidden',timeout:150000});
  await page.locator('#back').click();
  const restored=await page.evaluate(()=>{
    const data=window.stationQA.frame({dt:.31});
    const gl=document.getElementById('game').getContext('webgl2');
    const pixels=new Uint8Array(24*24*4);
    gl.readPixels(300,200,24,24,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return {data,error:gl.getError(),visible:pixels.some((v,i)=>i%4!==3&&v>30)};
  });
  assert.equal(restored.data.mode,'play');
  assert.equal(restored.data.checkpoint,1);
  assert.equal(restored.data.player.z,resumed.player.z);
  assert.equal(restored.error,0);
  assert.ok(restored.visible);
  await page.screenshot({path:folder+'/display-restored.png'});
  assert.deepEqual(errors,[]);
  console.log('Context loss paused the game. Restoration, visible rendering and deliberate resume passed.');
}finally{
  await browser.close();host.close();
}
