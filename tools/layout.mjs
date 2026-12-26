// Test the small-screen app and the same touch interface after a rotation.
// The pump screenshot is reached by replaying ordinary inputs from spawn.
import {strict as assert} from 'node:assert';
import {openBrowser,watch} from './browser.mjs';
import {testHost} from './test-host.mjs';
import {route} from './route.mjs';
import {mkdir} from 'node:fs/promises';
const folder=process.env.RESULTS||'test-results';
await mkdir(folder,{recursive:true});
const host=await testHost(),browser=await openBrowser();
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const errors=watch(page);
  const snap=async(name,buttons)=>{
    const info=await page.evaluate(()=>window.stationQA.info());
    const view=page.viewportSize();
    console.log(name,view.width,view.height,info.mode);
    for(const id of buttons){
      const b=await page.locator('#'+id).boundingBox();
      assert.ok(b&&b.x>=-.5&&b.y>=-.5&&b.x+b.width<=view.width+.5&&b.y+b.height<=view.height+.5,name+' '+id+' must fit');
    }
    await page.screenshot({path:folder+'/'+name+'.png'});
  };
  const frame=dt=>page.evaluate(dt=>window.stationQA.frame({dt}),dt);
  await page.goto(host.url+'?qa=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.stationQA);
  await frame(2.36);await snap('portrait-title',['begin','how']);
  await page.locator('#how').tap();
  await snap('portrait-controls',['quality','sound','back']);
  await page.locator('#back').tap();
  await page.locator('#begin').tap();
  const {frames,events}=route();
  const panel=events.find(e=>e.name==='panel').f;
  const play=async(from,to)=>{
    const commands=frames.slice(from,to).map(f=>f.command);
    const live=await page.evaluate(commands=>{
      const q=window.stationQA;
      commands.forEach((command,i)=>q.frame({...command,noDraw:i<commands.length-1}));
      return q.info();
    },commands);
    assert.equal(live.mode,frames[to-1].mode);
  };
  await play(0,28);
  await snap('portrait-play',['pad','light','jump','pause']);
  await play(28,panel-4);await snap('portrait-use',['pad','jump','use']);
  await play(panel-4,panel+18);await snap('portrait-pump',['leave']);
  await page.setViewportSize({width:844,height:390});await frame(0);
  await snap('landscape-pump',['leave']);
  await play(panel+18,frames.length);await snap('landscape-finish',['replay']);
  await page.setViewportSize({width:390,height:844});await frame(0);
  await snap('portrait-finish',['replay']);
  assert.deepEqual(errors,[]);
  console.log('Portrait, orientation change, pump and finish passed.');
}finally{await browser.close();host.close();}
