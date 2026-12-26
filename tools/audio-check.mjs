// Observe the output bus in a fresh Chrome page. The test does not change
// input handling or the audio destination, and saves no captured audio.
import {strict as assert} from 'node:assert';
import {openBrowser,watch} from './browser.mjs';
import {testHost} from './test-host.mjs';
import {mkdir} from 'node:fs/promises';
const path=process.env.RESULTS||'test-results';
await mkdir(path,{recursive:true});
const host=await testHost(),browser=await openBrowser();
try{
  const page=await browser.newPage({viewport:{width:768,height:432}});
  const errors=watch(page);
  await page.addInitScript(()=>{
    const old=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(...args){
      if(args[0]===this.context.destination&&!window.audioMeter){
        const probe=this.context.createAnalyser();
        probe.fftSize=4096;
        old.call(this,probe);
        window.audioMeter=()=>{
          const s=new Float32Array(probe.fftSize);
          probe.getFloatTimeDomainData(s);
          let peak=0,energy=0;
          for(const sample of s){peak=Math.max(peak,Math.abs(sample));energy+=sample*sample;}
          return {rms:Math.sqrt(energy/s.length),peak,state:this.context.state};
        };
      }
      return old.apply(this,args);
    };
  });
  const sample=()=>page.evaluate(()=>window.audioMeter?.()||null);
  await page.goto(host.url,{waitUntil:'domcontentloaded'});
  await page.screenshot({path:path+'/opening.png'});
  await page.locator('#game[data-ready="1"]').waitFor();
  assert.equal(await sample(),null);
  await page.screenshot({path:path+'/title.png'});
  await page.locator('#begin').click();
  await page.waitForFunction(()=>window.audioMeter?.().rms>.0001);
  const playing=await sample();console.log('Audio after entry',playing);
  assert.equal(playing.state,'running');assert.ok(playing.peak<1);
  await page.keyboard.press('m');
  await page.waitForFunction(()=>window.audioMeter().rms<.00003);
  console.log('Mute',await sample());
  await page.keyboard.press('m');
  await page.waitForFunction(()=>window.audioMeter().rms>.0001);
  await page.keyboard.press('p');
  await page.waitForFunction(()=>window.audioMeter().rms<.00003);
  console.log('Paused',await sample());
  assert.deepEqual(errors,[]);
  console.log('No output before first click. Play, mute, unmute and pause passed.');
}finally{await browser.close();host.close();}
