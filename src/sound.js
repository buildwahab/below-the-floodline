// Optional environmental effects only. Everything here starts with generated
// noise. The acoustic response is synthesized locally, with no samples, music,
// file requests or timers. No audio graph exists before the first user action.
import {clamp} from './game.js';
import {random} from './geo.js';

export function stationSound(enabled,quiet=false){
  let stage;
  const create=()=>{
    if(stage||quiet||!enabled)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{stage=acoustics(new Audio({latencyHint:'interactive'}));}
    catch(error){console.warn('Audio effects unavailable',String(error));}
  };
  return {
    set(next,game){
      enabled=next;
      if(game.mode!=='title')create();
      if(stage){
        if(enabled)stage.unlock();
        stage.listen(game,enabled);
      }
    },
    event(name,value,game){
      if(!enabled)return;
      if(name==='start'||name==='resume'||name==='recall'){create();stage?.unlock();}
      stage?.event(name,value,game);
    },
    update(game){stage?.listen(game,enabled);}
  };
}

function acoustics(ctx){
  const rnd=random(628963),rate=ctx.sampleRate;
  const bus=ctx.createGain(),volume=ctx.createGain(),compressor=ctx.createDynamicsCompressor();
  compressor.threshold.value=-17;
  compressor.knee.value=12;compressor.ratio.value=5;
  compressor.attack.value=.004;compressor.release.value=.26;
  volume.gain.value=0;
  bus.connect(compressor);compressor.connect(volume);volume.connect(ctx.destination);
  const buffer=ctx.createBuffer(1,Math.floor(rate*4.251),rate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=2*rnd()-1;
  // Short early reflections plus a diffuse tail, darker in the carriage.
  const response=ctx.createBuffer(2,Math.floor(rate*1.627),rate);
  for(let ear=0;ear<2;ear++){
    const v=response.getChannelData(ear);
    let lp=0;
    for(let i=0;i<v.length;i++){
      lp=lp*.73+(rnd()*2-1)*.27;
      v[i]=i<rate*.022?0:lp*Math.exp(-i/(rate*.326));
    }
    for(const t of [.026,.044,.073,.123,.189])v[Math.floor((t+rnd()*.008)*rate)]+=5.2;
  }
  const reverb=ctx.createConvolver();reverb.buffer=response;
  const room=ctx.createGain();room.gain.value=.19;bus.connect(reverb);reverb.connect(room);room.connect(compressor);
  function position(node,pan){
    if(!ctx.createStereoPanner||!pan){node.connect(bus);return;}
    const place=ctx.createStereoPanner();place.pan.value=clamp(pan,-1,1);
    node.connect(place);place.connect(bus);
  }
  function filtered(hz,q,pan,type='bandpass'){
    const src=ctx.createBufferSource();
    src.buffer=buffer;
    const filter=ctx.createBiquadFilter(),level=ctx.createGain();
    filter.type=type;filter.frequency.value=hz;filter.Q.value=q;
    src.connect(filter);filter.connect(level);position(level,pan);
    return {src,frequency:filter.frequency,level:level.gain};
  }
  function layer(hz,q,pan=0,type){
    const tone=filtered(hz,q,pan,type);
    tone.src.loop=true;tone.level.value=0;
    tone.src.start(0,rnd()*4);
    tone.src.playbackRate.value=.747+rnd()*.49;
    return tone;
  }
  function burst(delay,duration,hz,end,amount,q=1.54,pan=0,rise=.01){
    const b=filtered(hz,q,pan);
    const start=ctx.currentTime+delay;
    b.src.playbackRate.value=.813+rnd()*.384;
    b.level.setValueAtTime(.00001,start);
    b.level.linearRampToValueAtTime(amount,start+rise);
    b.level.exponentialRampToValueAtTime(.00001,start+duration);
    b.frequency.setValueAtTime(hz,start);
    b.frequency.exponentialRampToValueAtTime(end,start+duration);
    b.src.start(start,rnd()*1.5);
    b.src.stop(start+duration+.01);
  }
  const windL=layer(421,.64,-.722),windR=layer(311,.85,.74);
  const stream=layer(1341,.55,.29),rumble=layer(147,.714,0,'lowpass');
  const motor=layer(94,3.15),sluice=layer(686,.83,-.24);
  let last=-1,nextDrip=0,lastGate=0,side=1,wasMuted=true;
  function gait(water,land=false){
    side*=-1;
    const base=land?1.7:1,gain=base*(.8+.31*rnd()),p=side*.22;
    if(water){
      burst(.002,.36,479,126,.19*gain,.877,p,.028);
      burst(.049,.451,2153,877,.083*gain,1.31,p,.042);
      for(let j=0;j<4;j++){
        const hz=470+rnd()*1634;
        burst(.069+rnd()*.156,.108,hz,hz*1.71,.076*gain,6.58,p+rnd()*.222,.004);
      }
    }else{
      burst(.001,.228,213,71,.442*gain,.84,p,.008);
      burst(.014,.176,1244,624,.061*gain,1.34,p,.014);
      burst(.072,.128,2611,658,.024*gain,1.443,p);
    }
  }
  function latch(amount=1){
    burst(.001,.121,1646,937,.135*amount,2.78,-.16,.003);
    burst(.026,.225,317,138,.293*amount,1.47,.217,.005);
    burst(.049,.256,1911,1097,.069*amount,3.135,.073,.004);
  }
  function event(name,value,game){
    if(name==='start'||name==='resume'||name==='recall'){lastGate=game.gate;nextDrip=ctx.currentTime+.822;}
    if(name==='turn')latch(.909);
    if(name==='torch'){
      burst(.001,.122,2481,1156,.078,1.73,.57,.002);
      burst(.044,.14,933,414,.112,1.41,.56,.003);
    }
    if(name==='wade')gait(true);
    if(name==='step')gait(false);
    if(name==='land')gait(game.player.foot<game.water-.065,true);
    if(name==='jump')burst(0,.356,394,194,.092,.764,.19,.041);
    if(name==='panel')latch(.75);
    if(name==='pump'){
      latch(1.55);
      burst(.16,1.35,71,273,.58,4.954,-.214,.415);
      burst(.09,.71,534,82,.425,.836,.132,.084);
    }
  }
  function listen(game,enabled){
    const mute=!enabled||document.hidden||game.mode==='title'||game.mode==='pause';
    const now=ctx.currentTime;
    if(mute!==wasMuted){
      volume.gain.setTargetAtTime(mute?0:.619,now,.051);
      wasMuted=mute;
    }
    if(mute||now-last<.046)return;
    last=now;
    const set=(param,value)=>param.setTargetAtTime(value,now,.175);
    const {x,z}=game.player;
    const open=clamp((-z-24)/10),wet=clamp((game.water+.07)*1.49);
    const pumping=game.cleared?clamp(1-(game.pumpTime-4.193)/2.435):0;
    const near=Math.max(0,1-Math.hypot(x-1.135,z+3.315)*.082,1-Math.hypot(x-2.593,z+13.303)*.114);
    const modulation=.81+.189*Math.sin(now*.963);
    set(room.gain,game.inCar?.124:.284-open*.22);
    set(windL.level,.025+open*.046*modulation);
    set(windR.level,.028+open*.052*(1.61-modulation));
    set(rumble.level,.209-open*.159);
    set(stream.level,(.007+near*.029)*(.43+wet*.57)*(1-open));
    set(motor.level,pumping*.5);set(motor.frequency,97+game.power*52+Math.sin(now*4)*1.43);
    set(sluice.level,pumping*.101*wet);
    if((game.gate>0&&lastGate===0)||(game.gate===1&&lastGate<1))latch(1.97);
    lastGate=game.gate;
    if(now>=nextDrip&&open<.21){
      const hz=563+rnd()*984;
      burst(0,.171,hz,hz*1.4,.051+rnd()*.065,10.67,rnd()*1.815-.9,.006);
      nextDrip=now+.234+rnd()*1.941;
    }
  }
  const unlock=()=>{if(ctx.state==='suspended')ctx.resume().catch(()=>{});};
  return {listen,event,unlock};
}
