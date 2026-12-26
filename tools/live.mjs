import {openBrowser,watch} from './browser.mjs';
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
const url=process.env.GAME_URL||'http://127.0.0.1:3000/';
const folder=process.env.RESULTS||'test-results';
const mobile=process.env.CHECK_TOUCH==='1';
await mkdir(folder,{recursive:true});
const browser=await openBrowser();
try{
  const page=await browser.newPage(mobile?
    {viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:
    {viewport:{width:800,height:450}});
  const errors=watch(page);
  const press=id=>mobile?page.locator(id).tap():page.locator(id).click();
  const start=Date.now();
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#game[data-ready="1"]').waitFor();
  const stamp=()=>Number(((Date.now()-start)/1000).toFixed(1));
  console.log('Cold start ready in',stamp(),'seconds');
  assert.equal(await page.locator('#ui').getAttribute('data-mode'),'title');
  assert.ok(await page.evaluate(()=>!window.stationQA&&!location.search));
  await press('#begin');
  console.log(mobile?'First touch':'First click',stamp(),'seconds');
  await page.locator('#hud').waitFor({state:'visible'});
  assert.equal(await page.locator('#ui').getAttribute('data-mode'),'play');
  const pointer=await page.evaluate(()=>!!document.pointerLockElement);
  console.log('pointer lock',pointer);
  if(mobile){
    assert.equal(pointer,false);
    const pad=await page.locator('#pad').boundingBox();assert.ok(pad);
    const touch=await page.context().newCDPSession(page);
    const point={x:pad.x+pad.width*.5,y:pad.y+pad.height*.5,id:1};
    const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',[point]);
    await send('touchMove',[{...point,y:point.y-pad.height*.38}]);
    await page.waitForFunction(()=>document.querySelector('#thumb').style.transform.includes('-'));
    await page.waitForTimeout(600);
    await send('touchEnd',[]);
    await page.waitForFunction(()=>!document.querySelector('#thumb').style.transform);
    await press('#light');
    await page.locator('#light[aria-pressed="false"]').waitFor();
    await press('#jump');
  }else{
    await page.keyboard.down('w');
    await page.keyboard.press('f');
    await page.waitForTimeout(1900);
    await page.keyboard.up('w');
  }
  await page.screenshot({path:folder+(mobile?'/live-touch.png':'/live-play.png')});
  if(mobile)await press('#pause');else await page.keyboard.press('p');
  await page.locator('#settings').waitFor({state:'visible'});
  console.log('Pause menu opened',stamp());
  await press('#back');
  await page.locator('#hud').waitFor({state:'visible'});
  console.log('Resumed',stamp());
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
