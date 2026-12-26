// Export the exact first title frame as a lightweight loading image. This
// image is removed before the Enter button is enabled. It is never used in
// gameplay, testing of gameplay or the captured video.
import {openBrowser,watch} from './browser.mjs';
import {testHost} from './test-host.mjs';
import {writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
const host=await testHost();
let browser;
try{
  browser=await openBrowser();
  const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1});
  const errors=watch(page);
  await page.goto(host.url+'?qa=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.stationQA,null,{timeout:120000});
  const cover=await page.evaluate(()=>{
    const qa=window.stationQA;
    qa.frame({dt:0});
    return document.querySelector('#game').toDataURL('image/webp',.93);
  });
  assert.deepEqual(errors,[]);assert.ok(cover.startsWith('data:image/webp;'));
  const bytes=Buffer.from(cover.split(',')[1],'base64');
  assert.ok(bytes.length>20000);
  await writeFile(new URL('../art/cover.webp',import.meta.url),bytes);
  console.log('Title frame exported from WebGL',bytes.length,'bytes');
}finally{await browser?.close();host.close();}
