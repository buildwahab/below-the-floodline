// Deterministic capture from the exported browser game. The browser receives
// only look, stick and button commands. Playwright captures the actual page,
// including HUD, highlights and end screen. One simulation step per video frame.
import {parseArgs} from 'node:util';
import {strict as assert} from 'node:assert';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {readFile,writeFile,mkdir,rename,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {testHost} from './test-host.mjs';
import {openBrowser,watch} from './browser.mjs';
import {route,fps} from './route.mjs';
import {verifyVideo} from './video-check.mjs';

const {values:o}=parseArgs({options:{
  out:{type:'string',default:'capture'},width:{type:'string',default:'1920'},
  step:{type:'string',default:'1'},frames:{type:'string'},
  'no-encode':{type:'boolean'},'hide-hud':{type:'boolean'},
  'encode-only':{type:'boolean'},resume:{type:'boolean'},software:{type:'boolean'},
  help:{type:'boolean'}
}});
if(o.help){
  console.log('npm run capture -- [--out folder] [--width 1920] [--step 1] [--frames 1,20] [--hide-hud] [--resume] [--no-encode] [--encode-only] [--software]');
  process.exit(0);
}
const width=+o.width,height=Math.round(width*9/16),step=+o.step;
assert.ok(Number.isInteger(width)&&width>=320&&width<=4096&&!(width%2)&&!(height%2),'choose an even 16:9 size');
assert.ok(Number.isInteger(step)&&step>0);
const {events,frames,mode,seconds}=route();
assert.ok(mode==='end'&&seconds>=15&&seconds<=25,'route must clear the station in one take');
const output=resolve(o.out),directory=join(output,'frames');
await mkdir(directory,{recursive:true});
const selection=o.frames?new Set(o.frames.split(',').map(Number)):null;
if(selection)for(const n of selection)assert.ok(Number.isInteger(n)&&n>=0&&n<frames.length);
const full=!selection&&step===1;
if(full&&!o['no-encode']){
  try{
    assert.ok(/\blibx264\b/.test(run('ffmpeg',['-hide_banner','-encoders'])),'libx264 is missing');
    run('ffprobe',['-version']);
  }catch(err){
    throw new Error('Install FFmpeg with libx264 and ffprobe, or use --no-encode to save PNGs only. '+err.message);
  }
}
const source=fileURLToPath(new URL('../dist/index.html',import.meta.url));
const built=await readFile(source);
const buildSha256=createHash('sha256').update(built).digest('hex');
const fingerprint=createHash('sha256').update(built).update(JSON.stringify([frames,width,height,!!o['hide-hud']])).digest('hex');
const manifest=join(output,'take.json');
if(o.resume||o['encode-only']){
  const previous=JSON.parse(await readFile(manifest,'utf8'));
  assert.equal(previous.fingerprint,fingerprint,'build or input changed, use a new output directory');
}else{
  if(existsSync(manifest))throw new Error('Output already in use. Supply --resume or choose a different --out directory.');
  await writeFile(manifest,JSON.stringify({description:'One uninterrupted run of Below the Floodline using deterministic controls at 30 steps per second',width,height,fps,seconds,buildSha256,hideHUD:!!o['hide-hud'],fingerprint,events,frames},null,2));
}
const pathFor=i=>join(directory,String(i).padStart(5,'0')+'.png');
function run(command,args,print=false){
  const child=spawnSync(command,args,{stdio:print?'inherit':'pipe',encoding:'utf8'});
  if(child.error)throw child.error;
  if(child.status!==0)throw Error(command+' exited '+child.status+'. '+(child.stderr||''));
  return child.stdout;
}
async function record(){
  const host=await testHost();
  let browser;
  try{
    browser=await openBrowser({software:o.software||process.env.FLOODLINE_SWIFTSHADER==='1'});
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'});
    const page=await context.newPage();
    const errors=watch(page);
    const t0=Date.now();
    const response=await page.goto(host.url+'?qa=1',{waitUntil:'domcontentloaded',timeout:120000});
    assert.ok(response?.ok()&&(await response.body()).equals(built),'The browser must load this exact dist/index.html');
    await page.waitForFunction(()=>!!window.stationQA,null,{timeout:120000});
    assert.equal(await page.evaluate(()=>window.stationQA.developer),false,'Run npm run build before capturing.');
    assert.equal(await page.evaluate(()=>window.stationQA.info().mode),'title');
    await page.locator('#begin').click();
    assert.equal(await page.evaluate(()=>window.stationQA.info().mode),'play');
    if(o['hide-hud'])await page.keyboard.press('h');
    console.log('Cold start and enter passed in',Date.now()-t0,'ms');
    const t1=Date.now();let rendered=0;
    for(let i=0;i<frames.length;i++){
      const f=frames[i],filename=pathFor(i);
      const requested=selection?selection.has(i):i%step===0||i===frames.length-1;
      const skip=!requested||o.resume&&existsSync(filename);
      const snapshot=await page.evaluate(c=>window.stationQA.frame(c),{...f.command,noDraw:!!skip});
      assert.equal(snapshot.mode,f.mode,'mode differs at '+i);
      for(const key of ['x','z','foot','yaw','pitch'])
        assert.ok(Math.abs(snapshot.player[key]-f[key])<.001,key+' differs at '+i);
      for(const key of ['water','gate'])
        assert.ok(Math.abs(snapshot[key]-f[key])<.00001,key+' differs at '+i);
      assert.equal(snapshot.moves,f.turns,'pipe turns differ at '+i);
      assert.equal(snapshot.checkpoint,f.checkpoint);
      if(!skip){
        const bytes=await page.screenshot({type:'png',timeout:120000});
        assert.ok(bytes.length>20000,'unexpectedly empty frame '+i);
        assert.equal(bytes.readUInt32BE(16),width);assert.equal(bytes.readUInt32BE(20),height);
        await writeFile(filename+'.partial',bytes);
        await rename(filename+'.partial',filename);
        rendered++;
        if(!full||rendered===1||i%15===0||i===frames.length-1){
          console.log('Frame',i+1,'/',frames.length,'·',snapshot.mode,'·',snapshot.objective,'·',((Date.now()-t1)/1000/rendered).toFixed(2),'s/frame');
        }
      }
      assert.deepEqual(errors,[]);
    }
    assert.equal(await page.evaluate(()=>window.stationQA.info().mode),'end');
    console.log('Reached Exit B. Wrote',rendered,'new frames.');
  }finally{
    await browser?.close();host.close();
  }
}
async function encode(){
  for(let i=0;i<frames.length;i++)assert.ok((await stat(pathFor(i))).size>20000,'missing frame '+i);
  const out=join(output,'Below-the-Floodline.mp4');
  run('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-stats','-y','-framerate',String(fps),
    '-start_number','0','-i',join(directory,'%05d.png'),'-frames:v',String(frames.length),'-an',
    '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-profile:v','high','-preset','slow','-crf','15','-g','60','-maxrate','19M','-bufsize','5M',
    '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-metadata','title=Below the Floodline','-metadata','comment=Actual browser gameplay with deterministic 30 Hz input. Silent.',
    '-movflags','+faststart',out],true);
  const report=verifyVideo(out,{width,height,frames:frames.length});
  await writeFile(join(output,'video.json'),JSON.stringify(report,null,2));
}
if(!o['encode-only'])await record();
if(full&&!o['no-encode'])await encode();
