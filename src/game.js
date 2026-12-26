// The simulation is independent of the renderer. Live input, tests and capture
// use this same fixed-step movement and the same environmental puzzle.
export const START={x:.562,z:9.218,yaw:.098,pitch:-.032};
export const PUMP={x:1.975,y:1.615,z:-16.72,spacing:.425};
export const BARRIER=-6.818;
export const GATE=-23.508;
export const WATER_HIGH=.705,WATER_LOW=-.093;
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const ease=t=>(t=clamp(t),t*t*(3-2*t));
export const damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
export const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
export const PUZZLE_START=[3,1,3,2,2,0];
// Directions increase clockwise from north. Each elbow joins k and k + 1.
export function trace(turns){
  const path=[];
  let i=3,entry=3;
  while(i>=0&&i<6&&!path.includes(i)){
    const a=turns[i]&3,b=(a+1)&3;
    if(entry!==a&&entry!==b)break;
    path.push(i);
    const exit=entry===a?b:a;
    if(i===2&&exit===1)return {path,connected:true,next:-1};
    if((exit===1&&i%3===2)||(exit===3&&i%3===0)||(exit===0&&i<3)||(exit===2&&i>=3))break;
    i+=[-3,1,3,-1][exit];entry=exit^2;
  }
  return {path,connected:false,next:i};
}
export function deck(x,z){
  if(z< -30.001||z< -23.612&&x>-.546&&x<2.932)return .023+clamp((-z-23.612)*.61724,0,3.927);
  if(x< -1.75&&z<1.561&&z> -17.191)return .132;
  if(z>9.151&&x>-.84&&x<2.345)return .023+clamp((z-9.144)*.291,0,.329);
  return .023;
}
const boxes=[];
const add=(x1,x2,z1,z2,h=12,name='wall')=>boxes.push({x1,x2,z1,z2,h,name});
add(-11,7,15.878,16.81);
add(5.907,7,-24.65,16.48);
add(-11,-5.032,-24.61,16.48);
add(-11,8,-41.4,-39.545);
add(-11,-4.595,-40.11,-30.022);
add(6.947,11,-40.11,-30.022);
for(const dir of [-1,1]){
  const x=1.21+dir*1.173;
  add(x-.267,x+.267,-34.024,-32.062);
  if(dir===-1)add(-4.89,x-.175,-33.366,-32.563);
  else add(x+.17,7.426,-33.366,-32.563);
}
// The trackside openings at both ends of the train and platform gates are
// handled separately. The only way past the barrier is inside the carriage.
add(-11,-.31,-30.277,-23.413);
add(2.736,7,-30.277,-23.413);
add(-1.793,6.288,BARRIER-.179,BARRIER+.194);
add(-5.28,-1.964,1.45,3.973);
add(-5.28,-1.964,-17.625,-16.941);
add(-2.158,-1.945,.202,1.463);
add(-2.158,-1.945,-12.02,-1.608);
add(-2.158,-1.945,-17.004,-13.846);
for(const [a,b] of [[-5.058,-2.366],[-11.273,-8.482],[-16.033,-13.991]]){
  add(-5.151,-4.37,a,b);add(-2.795,-2.027,a,b);
}
for(const z of [-2.3,-5.19,-8.407,-11.32,-14.53])add(-3.617,-3.543,z-.036,z+.036,12,'pole');
// An overturned service trolley straddles the carriage.
add(-5.213,-2.016,-6.992,-6.656,1.003,'trolley');
for(let z=15.41;z>-23.5;z-=6)add(3.078,4.321,z-.528,z+.528);
for(const z of [3.146,-3.432,-15.255,-20.93,11.934])add(5.209,5.933,z-1.37,z+1.37,1.256);
for(const x of [-1.417,2.233])add(x-.052,x+.052,5.714,11.916,1.494);
for(const z of [-2.588,-14.584])add(-1.286,-1.163,z-.056,z+.056);
add(PUMP.x-1.223,PUMP.x+1.223,PUMP.z-.748,PUMP.z+.001);
add(-1.901,-1.696,4.079,16.056);
add(-1.901,-1.696,-23.632,-17.381);
const R=.221;
export const colliders=boxes;
const gateBox={x1:-.315,x2:2.761,z1:GATE-.112,z2:GATE+.111,h:12,name:'gate'};
function separate(p,box){
  if(p.foot>=box.h-.022||p.x+R<=box.x1||p.x-R>=box.x2||p.z+R<=box.z1||p.z-R>=box.z2)return;
  // A flat face on a thin pole would pin a centred player in the aisle.
  // A circular cross-section gives natural glancing contact in either lane.
  if(box.name==='pole'){
    const cx=(box.x1+box.x2)*.5,cz=(box.z1+box.z2)*.5,r=R+.036;
    let x=p.x-cx,z=p.z-cz;
    if(x*x+z*z<r*r){
      if(Math.abs(x)<.003&&Math.abs(p.vz)>.03)x=(Math.sign(x)||Math.sign(p.vx)||1)*.003;
      const k=r/Math.max(.000001,Math.hypot(x,z));
      p.x=cx+x*k;p.z=cz+z*k;
    }
    return;
  }
  let x=p.x-clamp(p.x,box.x1,box.x2),z=p.z-clamp(p.z,box.z1,box.z2);
  const d=Math.sqrt(x*x+z*z);if(d>=R)return;
  if(d>.00001){
    const m=(R-d)/d;p.x+=x*m;p.z+=z*m;
  }else{
    const k=[p.x-box.x1,box.x2-p.x,p.z-box.z1,box.z2-p.z];
    switch(k.indexOf(Math.min(...k))){
      case 0:p.x=box.x1-R;break;
      case 1:p.x=box.x2+R;break;
      case 2:p.z=box.z1-R;break;
      case 3:p.z=box.z2+R;break;
    }
  }
}
export const EMPTY_INPUT=Object.freeze({x:0,z:0,turn:0,tilt:0,run:false});
export class Game{
  constructor(onEvent=()=>{}){
    this.emit=onEvent;
    this.mode='title';this.motion=1;this.reset(0);
  }
  reset(checkpoint=0){
    this.elapsed=0;this.t=0;this.modeTime=0;this.walk=0;this.entryTime=null;
    this.flash=true;this.torch=0;this.power=checkpoint===2?1:0;
    this.cleared=checkpoint===2;this.pumpTime=this.cleared?9:-1;this.gate=this.power;
    this.water=this.cleared?WATER_LOW:WATER_HIGH;this.drainFrom=WATER_HIGH;
    this.turns=this.cleared?[1,2,1,3,0,3]:PUZZLE_START.slice();this.flow=trace(this.turns);
    this.focus=3;this.moves=0;this.panelMix=0;
    this.checkpoint=checkpoint;
    this.ripples=Array.from({length:8},()=>[0,0,-99,0]);this.rippleCount=0;
    this.travelled=0;this.stunned=0;
    this.place();
  }
  place(){
    const spawn=this.checkpoint===0?START:
      this.checkpoint===1?{x:-.55,z:-12.845,yaw:-.61,pitch:-.065}:
      {x:.075,z:-17.867,yaw:-.189,pitch:.034};
    this.player={...spawn,foot:deck(spawn.x,spawn.z),vx:0,vz:0,vy:0,grounded:true,bob:0,step:0};
    this.jumpBuffer=0;this.amplitude=0;this.sprint=0;
  }
  start(checkpoint=0,progress){
    const entry=this.mode==='title'&&checkpoint===0?this.t:null;
    const level=this.water;
    this.reset(checkpoint);
    if(entry!==null){this.t=entry;this.entryTime=entry;this.water=level;}
    if(checkpoint&&progress?.checkpoint===checkpoint){
      if(Number.isFinite(progress.elapsed))this.elapsed=clamp(progress.elapsed,0,864000);
      if(Number.isInteger(progress.moves))this.moves=clamp(progress.moves,0,1e7);
    }
    this.mode='play';this.emit('start',checkpoint);
  }
  pause(){
    if(this.mode!=='play')return;
    this.mode='pause';this.emit('pause');
  }
  resume(){
    if(this.mode!=='pause')return;
    this.mode='play';this.emit('resume');
  }
  title(){
    this.reset(0);this.mode='title';this.emit('title');
  }
  look(dx,dy){
    if(this.mode!=='play'||this.panelMix>.12)return;
    const p=this.player;
    p.yaw=angle(p.yaw+dx);p.pitch=clamp(p.pitch+dy,-1.398,1.398);
  }
  jump(){
    if(this.mode==='play')this.jumpBuffer=.178;
  }
  ripple(power){
    const p=this.player,k=power<1?.074:0;
    const side=k?(this.rippleCount%2?-.118:.118):0;
    const x=p.x+p.vx*k+Math.cos(p.yaw)*side,z=p.z+p.vz*k-Math.sin(p.yaw)*side;
    this.ripples[this.rippleCount++%8]=[x,z,this.t,power];
  }
  flashlight(){
    if(this.mode!=='play')return;
    this.flash=!this.flash;this.emit('torch',this.flash);
  }
  get inCar(){return this.player.x< -1.884&&this.player.z<1.451&&this.player.z> -16.97;}
  get nearPump(){
    const p=this.player;
    if(p.z<PUMP.z||p.z>PUMP.z+2.735)return false;
    return Math.hypot(PUMP.x-p.x,PUMP.z-p.z)<2.744&&Math.abs(PUMP.x-p.x)<1.751;
  }
  get canUse(){
    const p=this.player;
    if(!this.nearPump||this.cleared)return false;
    const d=Math.hypot(p.x-PUMP.x,p.z-PUMP.z);
    return ((p.x-PUMP.x)*Math.sin(p.yaw)+(p.z-PUMP.z)*Math.cos(p.yaw))/d>.346;
  }
  use(){
    if(this.mode==='panel'){this.rotate(this.focus);return;}
    if(this.mode!=='play'||!this.canUse)return;
    this.mode='panel';this.modeTime=0;this.jumpBuffer=0;
    this.player.vx=this.player.vz=this.player.vy=0;
    this.player.foot=deck(this.player.x,this.player.z);
    this.player.grounded=true;
    this.emit('panel');
  }
  closePanel(){
    if(this.mode!=='panel')return;
    this.mode='play';this.modeTime=0;this.emit('return');
  }
  select(x,y){
    if(this.mode!=='panel'||this.cleared)return;
    this.focus=((this.focus%3+x+3)%3)+3*((Math.floor(this.focus/3)+y+2)%2);
  }
  rotate(i,dir=1){
    if(this.mode!=='panel'||this.cleared||i<0||i>=6||!Number.isInteger(i))return;
    this.focus=i;
    this.turns[i]+=dir;this.moves++;this.flow=trace(this.turns);this.emit('turn',i);
    if(this.flow.connected){
      this.cleared=true;this.drainFrom=this.water;this.pumpTime=0;this.checkpoint=2;
      this.emit('pump');this.emit('save',2);
    }
  }
  recall(){
    if(this.mode!=='play'&&this.mode!=='pause')return;
    this.place();this.mode='play';this.panelMix=0;
    this.stunned=.45;this.emit('recall',this.checkpoint);
  }
  get objective(){
    const p=this.player;
    if(p.z< -30.16)return 'Go through the green turnstiles';
    if(this.cleared)return this.gate<.97?'Wait for the floodgate':'Climb the stairs to Exit B';
    if(this.inCar){
      if(p.z> -6.74)return 'Get past the overturned trolley';
      return 'Leave through the open doors';
    }
    if(p.z< -7)return 'Start Pump 06';
    return 'Cross the barrier through the train';
  }
  get prompt(){
    const p=this.player;
    if(this.mode!=='play')return '';
    if(this.canUse)return 'pump';
    if(this.inCar&&Math.abs(p.z-BARRIER)<2.39&&p.grounded&&p.foot<.6&&(p.z-BARRIER)*Math.cos(p.yaw)>.04)return 'jump';
    if(p.z< -21.61&&!this.cleared)return 'gate';
    if(this.nearPump&&!this.cleared)return 'turn';
    // Offer a correction only after a missed door. Avoid pointing behind the
    // player once they have turned around to look for the opening.
    if(!this.cleared){
      const missedFront=!this.inCar&&p.z< -2.895&&p.z>BARRIER;
      const missedExit=this.inCar&&p.z< -14.69;
      if(missedFront||missedExit){
        const toward=(-1.985-p.x)*-Math.sin(p.yaw)+((missedFront?-.7:-12.93)-p.z)*-Math.cos(p.yaw);
        if(toward<0)return 'behind';
        return missedFront?'entrance':'rear';
      }
    }else if(this.gate>.51&&p.z>=PUMP.z&&p.z<PUMP.z+2.79&&p.x>.68&&p.x<3.25){
      return 'around';
    }
    return '';
  }
  move(dt,input){
    const p=this.player;
    this.look((input.turn||0)*dt*1.927,(input.tilt||0)*dt*1.436);
    const f=input.z||0,r=input.x||0,n=Math.max(1,Math.hypot(f,r));
    const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
    const inWater=this.water>p.foot+.074;
    const target=(input.run?(inWater?3.449:4.612):(inWater?2.303:3.252))/n;
    const dx=(r*cs-f*sn)*target,dz=(-f*cs-r*sn)*target;
    const rate=p.grounded?14:8.2;
    p.vx=damp(p.vx,dx,rate,dt);p.vz=damp(p.vz,dz,rate,dt);
    let oldX=p.x,oldZ=p.z;
    if(this.jumpBuffer>0&&p.grounded){
      this.jumpBuffer=0;p.grounded=false;p.vy=5.81;
      if(inWater)this.ripple(1.12);this.emit('jump');
    }
    this.jumpBuffer=Math.max(0,this.jumpBuffer-dt);
    const oldGround=p.grounded;
    if(!p.grounded){p.vy-=15.83*dt;p.foot+=p.vy*dt;}
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    for(let i=0;i<2;i++){
      for(const b of boxes)separate(p,b);
      if(this.gate<.76)separate(p,gateBox);
    }
    let ground=deck(p.x,p.z);
    if(p.x< -1.96&&p.z< -6.656+R&&p.z> -6.992-R&&p.foot>=.972)ground=1.003;
    if(p.foot<=ground||p.grounded&&p.foot-ground<.206){
      p.foot=ground;p.vy=0;p.grounded=true;
      if(!oldGround){
        if(ground<this.water-.043)this.ripple(1.452);
        p.step=-.064;this.emit('land');
      }
    }else p.grounded=false;
    const travel=Math.hypot(p.x-oldX,p.z-oldZ);
    this.travelled+=travel;
    p.step=damp(p.step,0,10,dt);
    this.amplitude=damp(this.amplitude,p.grounded?clamp(travel/dt*.43):0,8,dt);
    this.sprint=damp(this.sprint,input.run?this.amplitude:0,5.91,dt);
    const oldWalk=this.walk;
    this.walk+=travel*(inWater?4.672:3.65);
    if(p.grounded&&Math.floor(this.walk/Math.PI)!==Math.floor(oldWalk/Math.PI)){
      if(inWater)this.ripple(.762);
      this.emit(inWater?'wade':'step');
    }
    if(this.checkpoint===0&&p.x> -1.613&&p.z<BARRIER-1){
      this.checkpoint=1;this.emit('save',1);
    }
    if(this.cleared&&this.gate>.8&&p.z< -35.619){
      this.mode='end';this.modeTime=0;this.emit('finish');this.emit('save',0);
    }
  }
  update(dt,input=EMPTY_INPUT){
    if(this.mode==='pause')return;
    // Substeps prevent high-speed motion from passing through the train wall.
    while(dt>.0000001){
      const step=Math.min(dt,1/90);dt-=step;
      this.t+=step;this.modeTime+=step;
      this.stunned=Math.max(0,this.stunned-step);
      if(this.mode==='play'||this.mode==='panel')this.elapsed+=step;
      if(this.cleared){
        this.pumpTime+=step;
        this.power=ease(this.pumpTime/1.15);
        this.gate=ease((this.pumpTime-2.71)/2.6);
        this.water=this.drainFrom+(WATER_LOW-this.drainFrom)*ease((this.pumpTime-.318)/5.54);
        if(this.pumpTime>1.489&&this.mode==='panel')this.closePanel();
      }else this.water=WATER_HIGH+.015*Math.sin(this.t*.891)+.074*ease(this.elapsed/43);
      this.panelMix=clamp(this.panelMix+(this.mode==='panel'?1:-1)*step*2.46);
      this.torch=damp(this.torch,this.mode==='play'&&this.flash?1:0,19,step);
      if(this.mode==='play'&&this.panelMix<.08)this.move(step,input);
    }
  }
  camera(aspect=16/9){
    const p=this.player,n=this.motion,walk=this.walk,m=ease(this.panelMix);
    let y=p.foot+1.488+((Math.sin(walk*2)*.021+.006)*this.amplitude+Math.sin(this.t*1.66)*.006+p.step)*n;
    if(this.inCar)y=Math.min(y,2.377);
    const portrait=clamp((1.11-aspect)*1.55);
    let x=p.x,z=p.z,yaw=p.yaw,pitch=p.pitch;
    // Keep the same world time and exact title pose on the first press.
    // The eye settles to walking height as the player raises the lamp.
    if(this.mode==='title'||this.entryTime!==null){
      const age=this.entryTime===null?0:this.t-this.entryTime;
      const weight=this.entryTime===null?1:n*(1-ease(age/.693));
      const t=this.entryTime??this.t;
      x+=weight*n*Math.sin(t*.24)*.144;
      y+=weight*n*(-.275*Math.exp(-t*.58)+.022*Math.sin(t*.617));
      z+=weight*(n*.491*Math.exp(-t*.47)+.596*portrait);
      yaw+=weight*(n*Math.sin(t*.281)*.016+.31*portrait);
      pitch+=weight*(n*Math.exp(-t*.51)*.033-.029*portrait);
    }
    if(this.mode==='end'){
      const k=this.motion?ease(this.modeTime/1.412):1;
      yaw+=angle(-.108-.196*portrait-yaw)*k;
      pitch+=(.061-pitch)*k;
      x+=(1.21-x)*k;
      y+=(5.538-y)*k;
      z-=.385*k;
    }
    const fov=clamp(66+(1.36-aspect)*11+6.1*portrait,66,87)+3.2*this.sprint*n*(1-m);
    const halfH=Math.max(1.11,1.366/aspect);
    const d=halfH/Math.tan(fov*Math.PI/360)+.13;
    if(m>0){
      x+=(PUMP.x-x)*m;
      y+=(PUMP.y+.019-y)*m;
      z+=(PUMP.z+d-z)*m;
      pitch*=1-m;
      yaw=angle(yaw)*(1-m);
    }
    return {x,y,z,yaw,pitch,roll:Math.sin(walk)*.0035*n*this.amplitude*(1-m),fov};
  }
}
