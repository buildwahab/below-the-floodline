// Live-game input only. Steering is expressed in the same two local axes as
// the virtual thumbstick. No camera poses, forced checkpoints or waypoints
// are read by the browser. The route must pass the same collisions as a player.
import { Game,clamp,ease,angle } from '../src/game.js';

export const fps=30;
const DT=1/fps;
const gates=[
  // x, z, steering distance
  [.198,5.194,.56],[-.56,1.87,.5],[-1.419,-.492,.48],[-3.141,-.726,.397],
  [-3.118,-4.22,.592],[-3.174,-8.69,.524],[-3.15,-12.841,.358],
  [-1.316,-12.941,.345],[1.778,-14.859,.145],
  [.129,-15.719,.412],[.057,-17.884,.36],[1.216,-21.721,.51],
  [1.21,-27.55,.51],[1.21,-37.08,.3]
];
const valves=[[3,1],[0,1],[0,1],[1,1],[4,1],[4,1],[5,-1],[2,1],[2,1]];

function curve(time,knots){
  let i=1;
  while(i<knots.length-1&&time>knots[i][0])i++;
  const left=knots[i-1],right=knots[i];
  const u=ease((time-left[0])/(right[0]-left[0]));
  return [left[1]+(right[1]-left[1])*u,left[2]+(right[2]-left[2])*u];
}
function aim(t,water){
  if(water<0)return curve(t,[
    [0,.098,-.032],[1.08,.169,-.075],[2.696,.345,-.039],
    [3.324,.45,-.05],[4.346,1.366,-.076],[5.385,.044,-.082],
    [6.276,.067,-.243],[7.241,-.015,-.041],[8.366,-1.382,-.098],
    [8.81,-1.102,-.067],[9.712,-.149,.043],
  ]);
  return curve(water,[
    [1.8,-.149,.043],[2.79,.473,-.236],[3.899,-.186,-.183],
    [4.645,-.137,-.082],[5.818,.016,.238],[6.36,0,.345],[7.57,-.006,.067],[8.4,-.068,.035],
  ]);
}
export function applyControl(g,c){
  if(c.look)g.look(...c.look);
  if(c.action==='use')g.use();
  if(c.action==='jump')g.jump();
  if(c.action==='light')g.flashlight();
  if(c.turn!==undefined)g.rotate(c.turn,c.dir);
  g.update(c.dt,c.input);
}
export function route(){
  let f=0,waypoint=0,used=-1,solved=-1,jump=false,next=0,settle=0;
  const frames=[],events=[];
  const g=new Game((name)=>{
    if(name==='panel')used=f;
    if(name==='pump')solved=f;
    if(!['step','wade'].includes(name))events.push({f,name});
  });
  g.start();
  const p=g.player;
  for(;f<fps*26;f++){
    // Ease off the stick while looking down the flooded aisle, then pick
    // up speed before jumping. The world still advances by exactly 1/30 s.
    const raw=f/fps,window=2.13,pause=.954;
    const u=clamp((raw-4.69)/window),stride=1-pause/window*6*u*(1-u);
    const t=raw-pause*ease(u),s=solved<0?-1:(f-solved)/fps;
    let c={dt:DT,input:{x:0,z:0,run:false}};
    if(g.mode==='play'&&g.panelMix<.08){
      const [yaw,pitch]=aim(t,s);
      c.look=[angle(yaw-p.yaw),pitch-p.pitch];
      let [x,z,range]=gates[waypoint];
      if(Math.hypot(p.x-x,p.z-z)<range){
        if(waypoint===8){
          if(g.canUse&&++settle>12)c.action='use';
        }
        if(waypoint!==8||c.action==='use'){
          events.push({f,name:'point '+waypoint});waypoint++;
          [x,z,range]=gates[waypoint];
        }
      }
      if(waypoint===5&&!jump&&p.z< -5.546){
        c.action='jump';jump=true;
      }
      if(!c.action||c.action==='jump'){
        const a=Math.atan2(x-p.x,p.z-z)+yaw;
        const speed=settle>0&&waypoint===8?0:stride*ease((t-.876)/.792);
        c.input={x:Math.sin(a)*speed,z:Math.cos(a)*speed,run:waypoint!==9&&waypoint!==10&&waypoint!==11};
        if(waypoint===8&&Math.hypot(p.x-x,p.z-z)<.58){
          c.input.x*=.383;c.input.z*=.383;
        }
      }
      // Switch off the inspection lamp in daylight using the normal control.
      if(p.z< -31.4&&g.flash)c.action='light';
    }else if(g.mode==='panel'&&solved<0&&f-used>=19+next*8){
      const [index,dir]=valves[next++];
      c.turn=index;c.dir=dir;
    }
    applyControl(g,c);
    frames.push({command:c,x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch,mode:g.mode,gate:g.gate,water:g.water,
      target:waypoint,foot:p.foot,turns:g.moves,checkpoint:g.checkpoint});
    if(g.mode==='end'&&g.modeTime>=2.177)break;
  }
  return {events,frames,mode:g.mode,seconds:frames.length/fps};
}
