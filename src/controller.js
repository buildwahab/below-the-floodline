import {clamp,ease,Game} from './game.js';
import {stationSound} from './sound.js';

const $=id=>document.getElementById(id);
// Keep the same tab playable when the browser denies persistent storage.
const memory=new Map();
const storage={
  get(key,fallback){
    if(memory.has(key))return memory.get(key)??fallback;
    try{return JSON.parse(localStorage.getItem('floodline:'+key))??fallback;}catch{return fallback;}
  },
  set(key,value){
    memory.set(key,value);
    try{localStorage.setItem('floodline:'+key,JSON.stringify(value));return true;}catch{return false;}
  }
};
const clock=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');

export function controller(canvas,mechanism,qualityChanged,qa=false){
  const keys=new Set(),ui=$('ui');
  const game=new Game(event);
  let drag=null,padId=null,moveX=0,moveZ=0,sx=0,sy=0,sr=1;
  let mobile=matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>1&&!matchMedia('(pointer:fine)').matches);
  let hud=true,menu=false,toastEnd=0,checkpoint=storage.get('checkpoint',0);
  if(checkpoint!==1&&checkpoint!==2)checkpoint=0;
  let lockRequest=false,skipUnlock=false,interrupted=false;
  let audible=storage.get('sound',true);
  const effects=stationSound(audible,qa);
  $('sound').checked=audible;
  function audio(on){
    audible=on;$('sound').checked=on;storage.set('sound',on);effects.set(on,game);
  }
  $('sound').onchange=e=>audio(e.target.checked);
  let sensitivity=clamp(Number(storage.get('sensitivity',1))||1,.35,2);
  let reduced=storage.get('reduced',matchMedia('(prefers-reduced-motion: reduce)').matches);
  game.motion=reduced?0:1;
  $('motion').checked=reduced;$('sensitivity').value=sensitivity;
  $('quality').value=storage.get('quality','auto');
  if(!$('quality').value)$('quality').value='auto';
  function show(id,v){$(id).hidden=!v;}
  function label(id,txt){const node=$(id);if(node.textContent!==txt)node.textContent=txt;}
  function toast(txt,seconds=2.75){
    toastEnd=game.t+seconds;label('toast',txt);
  }
  function clear(){
    keys.clear();moveX=moveZ=0;padId=drag=null;
    $('thumb').style.transform='';
  }
  function lock(){
    if(qa||mobile||document.pointerLockElement||!canvas.requestPointerLock||lockRequest)return;
    lockRequest=true;
    try{
      const p=canvas.requestPointerLock();
      p?.catch(()=>{lockRequest=false;});
    }catch{lockRequest=false;}
  }
  function free(){
    if(document.pointerLockElement===canvas){
      skipUnlock=true;document.exitPointerLock();
    }
  }
  function event(name,data){
    effects.event(name,data,game);
    if(name==='save'){
      checkpoint=data;const saved=storage.set('checkpoint',data);
      storage.set('progress',data?{checkpoint:data,elapsed:game.elapsed,moves:game.moves}:null);
      if(data===1)toast(saved?'Checkpoint saved':'Checkpoint reached');
    }else if(name==='pump'){lock();toast('Pump online  /  Floodgate releasing',5.1);}
    else if(name==='recall')toast('Back at the checkpoint',1.7);
    else if(name==='pause'||name==='panel'||name==='finish'||name==='title'){
      clear();free();
      if(name==='finish')label('result','North Quay cleared   ·   '+clock(game.elapsed)+'   ·   '+game.moves+' pipe turns');
    }else if(name==='return'){
      clear();if(!game.cleared)lock();toast(game.cleared?'Pump online  /  Floodgate releasing':'Pump control closed',3.65);
    }else if(name==='start'||name==='resume'){
      clear();hud=true;menu=false;toastEnd=0;canvas.focus({preventScroll:true});
    }
  }
  function begin(fresh=false){
    if(fresh){checkpoint=0;storage.set('checkpoint',0);storage.set('progress',null);}
    game.start(checkpoint,storage.get('progress',null));lock();refresh();
  }
  function resume(){
    if(menu){menu=false;refresh();return;}
    game.resume();lock();refresh();
  }
  function panelAt(e){
    return mechanism.hit(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
  }
  function action(id,run){
    const b=$(id);
    b.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'){e.preventDefault();run();}
    });
    b.onclick=e=>{if(e.pointerType!=='touch')run();};
  }
  action('begin',()=>begin());
  action('new',()=>begin(true));
  action('replay',()=>begin(true));
  action('how',()=>{menu=true;refresh();});
  action('pause',()=>{game.pause();refresh();});
  action('back',resume);
  action('quit',()=>{game.title();refresh();});
  action('recall',()=>{game.recall();lock();refresh();});
  action('leave',()=>{game.closePanel();lock();refresh();});
  // Respond to the press itself so multiple thumbs and fast transitions
  // from dragging are independent of delayed compatibility click events.
  function touchAction(id,run){
    const button=$(id);
    button.addEventListener('pointerdown',e=>{
      e.preventDefault();run();
    });
    button.onclick=e=>{if(e.detail===0)run();};
  }
  touchAction('light',()=>game.flashlight());
  touchAction('jump',()=>game.jump());
  touchAction('use',()=>game.use());
  $('motion').onchange=e=>{reduced=e.target.checked;game.motion=reduced?0:1;storage.set('reduced',reduced);};
  $('quality').onchange=e=>{storage.set('quality',e.target.value);qualityChanged();};
  $('sensitivity').oninput=e=>{sensitivity=+e.target.value;storage.set('sensitivity',sensitivity);};
  document.addEventListener('pointerlockchange',()=>{
    lockRequest=false;
    if(document.pointerLockElement!==canvas){
      if(skipUnlock){skipUnlock=false;return;}
      if(game.mode==='play'){game.pause();refresh();}
    }
  });
  document.addEventListener('pointerlockerror',()=>{lockRequest=false;});
  window.addEventListener('blur',()=>{clear();if(!qa)game.pause();refresh();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();if(!qa)game.pause();}effects.update(game);});
  window.addEventListener('keydown',e=>{
    const c=e.code;
    if(interrupted||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'){
      if(c!=='Escape'&&c!=='KeyP')return;
    }
    if(e.target.tagName==='BUTTON'&&(c==='Enter'||c==='Space'))return;
    if(c==='Escape'||c==='KeyP'){
      if(!e.repeat){
        if(menu||game.mode==='pause')resume();
        else if(game.mode==='panel')game.closePanel();
        else if(game.mode==='play')game.pause();
      }
      refresh();e.preventDefault();return;
    }
    if(menu||game.mode==='pause')return;
    if(c==='KeyM'&&(game.mode==='panel'||game.mode==='play')){
      if(!e.repeat){audio(!audible);toast(audible?'Sound on':'Sound off',1.2);}
      return;
    }
    if(game.mode==='title'||game.mode==='end'){
      if(!e.repeat&&(c==='Space'||c==='Enter')){e.preventDefault();begin(game.mode==='end');}
      return;
    }
    if(game.mode==='panel'){
      if(e.repeat)return;
      if(c==='ArrowLeft'||c==='KeyA')game.select(-1,0);
      if(c==='ArrowRight'||c==='KeyD')game.select(1,0);
      if(c==='ArrowUp'||c==='ArrowDown'||c==='KeyW'||c==='KeyS')game.select(0,1);
      if(c==='Space'||c==='KeyE'||c==='Enter')game.rotate(game.focus,e.shiftKey?-1:1);
      if(c==='KeyQ')game.rotate(game.focus,-1);
      if(c==='Backspace'){game.closePanel();lock();}
      e.preventDefault();refresh();return;
    }
    keys.add(c);
    if(!e.repeat){
      if(c==='KeyE')game.use();
      if(c==='KeyF')game.flashlight();
      if(c==='KeyR')game.recall();
      if(c==='Space')game.jump();
      if(c==='KeyH'){hud=!hud;refresh();}
    }
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(c))e.preventDefault();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'){mobile=true;refresh();}
    if(menu)return;
    if(game.mode==='title'){begin();return;}
    if(game.mode==='panel'){
      if(game.panelMix>.935)game.rotate(panelAt(e),e.button===2?-1:1);
      return;
    }
    if(game.mode!=='play')return;
    canvas.focus({preventScroll:true});
    if(e.pointerType==='touch'&&e.clientX<innerWidth*.42){startPad(e);return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    if(!mobile)lock();
    if(!document.pointerLockElement)try{canvas.setPointerCapture(e.pointerId);}catch{}
  });
  window.addEventListener('pointermove',e=>{
    if(e.pointerId===padId){movePad(e);return;}
    if(game.mode==='panel'){
      if(e.pointerType!=='touch'&&game.panelMix>.93){
        const j=panelAt(e);if(j>=0)game.focus=j;
        canvas.style.cursor=j>=0?'pointer':'default';
      }
      return;
    }
    if(game.mode!=='play')return;
    if(document.pointerLockElement===canvas)return;
    if(drag&&e.pointerId===drag.id){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
      const k=sensitivity*(e.pointerType==='touch'?2.14/Math.min(innerWidth,innerHeight):.0035);
      game.look(-dx*k,-dy*k);
    }
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas)game.look(-e.movementX*sensitivity*.00228,-e.movementY*sensitivity*.00228);
  });
  function endPointer(e){
    if(e.pointerId===padId){moveX=moveZ=0;padId=null;$('thumb').style.transform='';}
    if(e.pointerId===drag?.id)drag=null;
  }
  window.addEventListener('pointerup',endPointer);
  window.addEventListener('pointercancel',endPointer);
  function startPad(e){
    if(padId!==null)return;
    padId=e.pointerId;const rect=$('pad').getBoundingClientRect();
    if(e.target===$('pad')){
      sx=rect.left+rect.width/2;sy=rect.top+rect.width/2;
    }else{sx=e.clientX;sy=e.clientY;}
    sr=rect.width*.347||41;
    e.target.setPointerCapture(e.pointerId);movePad(e);
  }
  function movePad(e){
    const x=e.clientX-sx,y=e.clientY-sy,r=Math.max(sr,Math.hypot(x,y));
    moveX=x/r;moveZ=-y/r;
    $('thumb').style.transform='translate('+(moveX*sr)+'px,'+(-moveZ*sr)+'px)';
  }
  $('pad').addEventListener('pointerdown',startPad);
  function input(){
    const axis=(pos,neg)=>+keys.has(pos)-keys.has(neg);
    return {x:axis('KeyD','KeyA')+moveX,z:axis('KeyW','KeyS')+moveZ,
      turn:axis('ArrowLeft','ArrowRight'),tilt:axis('ArrowUp','ArrowDown'),
      run:keys.has('ShiftLeft')||keys.has('ShiftRight')};
  }
  let mode='';
  function refresh(){
    effects.update(game);
    const state=menu?'settings':game.mode;
    if(mode!==state){
      mode=state;ui.dataset.mode=state;ui.hidden=false;
      show('title',state==='title');show('settings',menu||state==='pause');
      show('finish',state==='end');show('panel',state==='panel');
      if(state==='title'){show('new',!!checkpoint);$('begin').querySelector('b').textContent=checkpoint?'Continue':'Enter station';}
      if(state==='settings'||state==='pause'){
        show('quit',!menu);show('recall',!menu);label('back',menu?'Back':'Resume');
        label('menuHeading',menu?'Controls':'Paused');
      }
      canvas.style.cursor=state==='play'?'grab':'default';
    }
    ui.classList.toggle('mobile',mobile);
    if(state==='end')$('finish').style.setProperty('--finished',reduced?'1':ease((game.modeTime-.26)/.62));
    show('hud',state==='play'&&hud);
    if(state==='play'&&hud){
      label('goal',game.objective);
      label('location',game.inCar?'Carriage  /  06 14':game.player.z< -30.16?'Pier Walk  /  Concourse':game.player.z< -23.5?'Stairs  /  Exit B':game.checkpoint?'North Quay  /  Pump deck':'North Quay  /  06');
      show('toast',game.t<toastEnd);
      const prompt=game.prompt;
      const help={
        pump:mobile?'Use the pump control':'E   ·   Operate pump',
        jump:mobile?'Move forward + jump':'W  +  SPACE   ·   Clear the trolley',
        turn:'Face the pump controls',gate:'Activate Pump 06 first',
        behind:'Turn back to the open train door',entrance:'Look for the amber light above the door',
        rear:'Use the open door by the Pumps sign',around:'Go around the pump to reach the stairs'
      };
      if(mobile&&$('light').getAttribute('aria-pressed')!==String(game.flash)){
        $('light').setAttribute('aria-pressed',String(game.flash));
      }
      const tip=mobile?'':'WASD  Move    ·    Shift  Run    ·    Mouse / drag  Look    ·    F  Light    ·    P  Pause';
      label('tips',game.elapsed<8?tip:'');label('hint',help[prompt]||'');
      show('use',prompt==='pump');
    }else if(state==='panel'){
      label('panelGoal',game.cleared?'Connection complete': 'Connect IN to OUT');
      label('panelHint',game.cleared?'PUMP ONLINE':mobile?'Tap a pipe to turn it':'Click to turn   ·   Arrows to select   ·   E to turn   ·   Q to reverse');
    }
  }
  function interrupt(active){
    interrupted=active;
    ui.inert=active;
    clear();
    if(active){game.pause();free();}
    effects.set(!active&&audible,game);
    refresh();
  }
  return {game,refresh,input,interrupt,quality:()=>$('quality').value,reduced:()=>reduced,mobile:()=>mobile};
}
