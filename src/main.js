import {createRenderer} from './render.js';
import {harbor} from './harbor.js';
import {effects} from './effects.js';
import {station} from './station.js';
import {mechanisms} from './pump.js';
import {controller} from './controller.js';
import {ease} from './game.js';
import {budget,Resolution} from './quality.js';

const canvas=document.getElementById('game'),loader=document.getElementById('loading');
async function main(){
  const progress=async message=>{
    document.getElementById('loadingText').textContent=message;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  };
  await progress('Loading platform 06');
  const view=await createRenderer(canvas);
  await progress('Building the station');
  const level=station(view),animate=effects(view,level.signs);
  const mech=mechanisms(view,level.signs),harborView=harbor(view);
  await progress('Switching on the lights');
  const query=new URLSearchParams(location.search),qa=query.has('qa');
  const resolution=new Resolution();
  let dirty=true,interrupted=false,restoring=false;
  const {eye,globals:g}=view;
  const ui=controller(canvas,mech,()=>resize(true),qa);
  const game=ui.game;
  function resize(reset=true){
    if(interrupted)return;
    const q=ui.quality(),mobile=ui.mobile();
    if(reset)resolution.reset();
    const {scale,reflection}=budget(qa?'high':q,innerWidth,innerHeight,devicePixelRatio,resolution.ratio,mobile,view.assets.software);
    // The recorder uses the player's High reflection settings and one
    // physical pixel per requested output pixel, regardless of desktop DPI.
    view.size(innerWidth,innerHeight,qa?1:scale,reflection);dirty=true;
  }
  resize();window.addEventListener('resize',()=>resize());
  function sync(dt,opt={}){
    const c=game.camera(eye.aspect);
    eye.position.set(c.x,c.y,c.z);
    eye.rotation.set(c.pitch,c.yaw,c.roll,'YXZ');
    if(__DEV__&&opt.p)eye.position.fromArray(opt.p);
    if(__DEV__&&opt.r)eye.rotation.set(...opt.r,'YXZ');
    const fov=__DEV__?(opt.fov??c.fov):c.fov;
    if(eye.fov!==fov){eye.fov=fov;eye.updateProjectionMatrix();}
    const t=__DEV__?(opt.time??game.t):game.t;
    g.uTime.value=t;g.uWater.value=__DEV__?(opt.level??game.water):game.water;
    g.uPower.value=game.power;
    g.uAlarm.value=ui.reduced()?.78:.71+Math.sin(t*2.747)*.288;
    g.uSweep.value=ui.reduced()?.56:t*1.613;
    g.uTorch.value=__DEV__?(opt.torch??game.torch):game.torch;
    g.uHead.value=(game.mode==='title'||game.entryTime!==null)&&!ui.reduced()?.12+.88*ease((t-.31)/.71):1;
    g.uExposure.value=.908-game.stunned*1.284;
    const p=game.player,velocity=Math.hypot(p.vx,p.vz),norm=Math.max(.01,velocity);
    const moving=g.uWater.value>p.foot+.08?game.amplitude*(1-game.panelMix)*Math.min(1,velocity/3.449):0;
    g.uWader.value.set(p.vx/norm,p.vz/norm,moving,game.walk);
    g.uDrain.value=game.cleared?Math.sin(Math.PI*ease(game.pumpTime/5.68)):0;
    for(let i=0;i<8;i++)g.uRipples.value[i].fromArray(game.ripples[i]);
    view.arm.update(game,dt,eye.aspect);
    harborView(t,eye.position.z);animate(t,g.uWater.value,game.ripples);mech.update(game,dt,!!opt.instant);ui.refresh();
  }
  const info=()=>({
    p:eye.position.toArray(),r:eye.rotation.toArray(),started:game.mode!=='title',
    mode:game.mode,elapsed:game.elapsed,frame:view.gpu.info.render.frame,
    player:{...game.player},prompt:game.prompt,objective:game.objective,flow:game.flow,
    water:game.water,gate:game.gate,turns:game.turns,moves:game.moves,checkpoint:game.checkpoint,
    torch:game.torch,render:{...view.gpu.info.render},mem:{...view.gpu.info.memory},fp:view.floatOK
  });
  let last=performance.now(),ready=false;
  const recovery=document.getElementById('recovery');
  document.getElementById('reload').onclick=()=>location.reload();
  canvas.addEventListener('webglcontextlost',ev=>{
    ev.preventDefault();interrupted=true;
    ui.interrupt(true);recovery.hidden=false;
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    interrupted=false;restoring=true;resize();last=performance.now();
    if(qa)loop(last);
  });
  function loop(now){
    if(interrupted){last=now;if(!qa)requestAnimationFrame(loop);return;}
    const elapsed=Math.max(0,(now-last)*.001);
    if(ready&&!dirty&&!qa){
      if(game.mode==='pause'){last=now;requestAnimationFrame(loop);return;}
      if((game.mode==='title'||game.mode==='end')&&elapsed<.0295){requestAnimationFrame(loop);return;}
    }
    last=now;dirty=false;
    if(ready&&ui.quality()==='auto'&&game.mode==='play'&&!document.hidden&&resolution.observe(elapsed))resize(false);
    const dt=Math.min(.096,elapsed);
    game.update(dt,ui.input());sync(dt,{instant:!ready});view.draw();
    if(restoring&&!interrupted){
      restoring=false;ui.interrupt(false);recovery.hidden=true;
    }
    if(!ready){
      ready=true;loader.remove();document.getElementById('cover').remove();
      document.body.classList.remove('boot');canvas.dataset.ready='1';
    }
    if(!qa)requestAnimationFrame(loop);
  }
  loop(last);
  if(qa)window.stationQA={
    info,developer:__DEV__,frame(opt={}){
      if(__DEV__&&opt.begin!==undefined)game.start(opt.begin);
      if(__DEV__&&opt.pose)Object.assign(game.player,opt.pose);
      if(opt.look)game.look(...opt.look);
      if(opt.action==='use')game.use();
      if(opt.action==='jump')game.jump();
      if(opt.action==='light')game.flashlight();
      if(opt.turn!==undefined)game.rotate(opt.turn,opt.dir||1);
      const dt=opt.dt||0;
      game.update(dt,opt.input??ui.input());
      sync(dt,opt);if(!opt.noDraw)view.draw();
      return info();
    }
  };
}
main().catch(err=>{
  console.error(err);loader.classList.add('error');
  loader.textContent=canvas.getContext('webgl2')?
    'The station could not finish loading. Reload the game to try again.':
    'North Quay needs WebGL 2. Enable hardware acceleration in your browser, then reload the page.';
});
