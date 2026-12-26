// Optional diagnostic view inspector. For ordinary gameplay stills, use
// npm run capture -- --frames 29,155,270,350,606. Only an unminified developer
// build accepts camera or pose overrides in inspection mode.
import {resolve} from 'node:path';
import {mkdir} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {openBrowser,watch} from './browser.mjs';
import {testHost} from './test-host.mjs';
const [name='frame',width='1280',options='{}',height]=process.argv.slice(2);
const directory=resolve(process.env.SHOTS||'test-results');
await mkdir(directory,{recursive:true});
const host=await testHost(),browser=await openBrowser();
try{
  const page=await browser.newPage({viewport:{width:+width,height:+height||Math.round(width*9/16)}});
  const errors=watch(page);
  await page.goto(host.url+'?qa=1',{timeout:120000,waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.stationQA,null,{timeout:120000});
  const o=JSON.parse(options),shots=Array.isArray(o)?o:[o];
  const dev=await page.evaluate(()=>window.stationQA.developer);
  if(!dev&&shots.some(opt=>['begin','pose','p','r','time','level','torch','fov'].some(k=>k in opt))){
    throw Error('Camera diagnostics need a developer build. Run node tools/build.mjs --dev first.');
  }
  if(!shots[0].cold)await page.locator('#begin').click();
  for(const [i,command] of shots.entries()){
    const state=await page.evaluate(frame=>window.stationQA.frame(frame),command);
    if(!command.noDraw){
      const file=resolve(directory,name+(shots.length>1?'-'+i:'')+'.png');
      await page.screenshot({path:file,timeout:120000});
      console.log(file,state.mode,state.player.x,state.player.z,state.render.calls);
    }
    assert.deepEqual(errors,[]);
  }
}finally{await browser.close();host.close();}
