import * as T from 'three';
import {Build,H,PI,TAU} from './geo.js';
import {PUMP,GATE,clamp,ease,damp} from './game.js';

const orange=0xff741e,rust=0xb83e14,tangerine=0xffad27,steel=0xaab8ac,iron=0x4d6263,shade=0x142329,black=0x0c171a;
const paint=0x26626a,cream=0xf2e5c2;
const {x:px,y:py,z:pz,spacing:d}=PUMP;

function cabinet(b,s){
  b.nest(px,py,pz,null,()=>{
    // Structural plinth, folded cover, protective ears and inset control panel.
    b.box('concrete',0x566866,0,-1.384,-.317,2.456,.524,.873,.04);
    b.box('metal',0x526465,0,-.267,-.399,2.198,2.058,.628,.049);
    b.box('paint',paint,0,-.201,-.256,2.11,2.087,.387,.031);
    b.box('metal',0x1e302e,0,.006,-.093,2.052,1.16,.148,.038);
    b.box('paint',0x344c4b,0,0,-.063,2.014,1.094,.108,.029);
    for(const side of [-1,1]){
      b.box('paint',rust,1.062*side,-.157,-.181,.144,2.05,.356,.039);
      b.box('metal',iron,side*1.026,-.117,-.037,.15,1.988,.055,.009);
      b.box('paint',0xa83717,side*1.117,-.321,-.237,.1,1.722,.446,.027);
      b.tube('metal',steel,[side*.965,-1.137,.036],[side*.965,.781,.036],.023,12);
      for(const y of [-.51,-.182,.182,.51]){
        b.tube('metal',0xb4b9a5,[side*.896,y,-.015],[side*.896,y,.022],.029,6);
      }
      b.box('metal',iron,side*.782,.69,-.097,.37,.158,.119,.022);
      for(let j=0;j<5;j++)b.box('rubber',shade,side*.782,.637+j*.025,-.034,.289,.012,.01);
      b.box('metal',iron,side*.566,-.902,-.063,.778,.525,.059,.024);
      b.box('metal',shade,side*.566,-.904,-.029,.722,.481,.018);
      if(side===1)b.panel(s.danger,.569,-.919,-.015,.291,.354,0,.189);
      else for(let k=0;k<6;k++)b.box('metal',iron,-.566,-1.037+.059*k,-.009,.579,.029,.041);
    }
    b.box('metal',shade,0,.666,-.018,1.072,.234,.137,.015);
    b.panel(s.pump,0,.656,.058,.921,.192,0,.468);
    b.box('metal',shade,0,.812,-.195,2.345,.173,.796,.038);
    b.box('paint',orange,0,.852,-.19,2.375,.075,.803,.023);
    b.box('light',0xffefc3,0,.807,.099,1.824,.032,.053,0,null,2.174);
    b.box('metal',iron,0,-.596,-.01,2.051,.098,.108,.019);
    for(const dx of [-.503,.503])b.panel(s.stripe,dx,-.598,.047,.959,.056,0,.196);
    // Pump indicator to the left, return to the outfall on the right.
    for(const side of [-1,1]){
      const y=side*d*.5;
      b.tube('metal',iron,[side*.616,y,.056],[side*.914,y,.056],.088,16);
      b.tube('paint',side===-1?0x32cbb7:0xde5e22,[side*.681,y,.056],[side*.895,y,.056],.068,16);
      b.panel(side===-1?s.intake:s.outfall,side*.798,y+.154,.031,.253,.113,0,.638);
      for(let k=0;k<3;k++)b.tube('metal',steel,[side*(.647+.116*k),y,.056],[side*(.676+.116*k),y,.056],.096,16);
      // Hydraulic hoses behind the enclosure.
      const x=side*1.143;
      b.curve('paint',side===1?0xcf5a1e:0x338888,[[x*.73,y,-.341],[x,y,-.224],[x+side*.165,y,-.109],[x+side*.227,y-.137,-.082],[x+side*.227,-1.569,-.082]],.078,25,12);
      for(let j=0;j<2;j++)b.tube('metal',steel,[x+side*.227,-1.362+j*.739,-.082],[x+side*.227,-1.306+j*.739,-.082],.099,14);
    }
    // Six circular brass sockets.
    for(let i=0;i<6;i++){
      const x=(i%3-1)*d,y=i<3?d/2:-d/2;
      b.tube('rubber',black,[x,y,-.022],[x,y,.019],.206,32);
      b.ring('metal',steel,x,y,.021,.185,.012,null,36);
      for(let j=0;j<4;j++){
        const a=j*H+PI*.25;
        b.tube('metal',steel,[x+Math.sin(a)*.209,y+Math.cos(a)*.209,-.018],[x+Math.sin(a)*.209,y+Math.cos(a)*.209,.029],.016,6);
      }
    }
    b.tube('metal',iron,[.792,.864,-.211],[.792,.958,-.211],.141,20);
    b.tube('paint',darkRed,[.792,.905,-.211],[.792,1.159,-.211],.119,20);
    b.ring('metal',iron,.792,1.169,-.211,.109,.016,[H,0,0],24);
    for(let j=0;j<5;j++){
      const a=j*TAU/5;
      b.tube('metal',steel,[.792+Math.cos(a)*.132,.959,-.211+Math.sin(a)*.132],[.792+Math.cos(a)*.132,1.164,-.211+Math.sin(a)*.132],.009,6);
    }
    b.box('metal',iron,-1.156,.75-py,.024,.206,1.355,.062,.009);
    b.panel(s.depth,-1.156,.75-py,.057,.18,1.3,0,.158);
    for(const y of [.086,1.412]){
      b.tube('metal',steel,[-1.156,y-py,.051],[-1.156,y-py,.07],.013,6);
    }
  });
}
const darkRed=0x712419;
function serviceTrolley(b,s){
  b.nest(-3.58,0,-6.824,null,()=>{
    b.box('metal',0x526160,0,.473,0,2.693,.68,.27,.059);
    b.box('paint',0xe47b16,0,.552,0,2.631,.562,.281,.029);
    for(const dir of [-1,1]){
      b.box('metal',black,dir*1.351,.497,0,.083,.731,.354,.019);
      b.tube('rubber',shade,[dir*1.131,.263,-.187],[dir*1.131,.263,.187],.143,18);
      b.tube('metal',steel,[dir*1.131,.263,-.201],[dir*1.131,.263,.201],.073,12);
      for(let j=0;j<9;j++)b.box('metal',0x8c4e18,dir*(.614+j*.066),.51,.147,.029,.203,.013);
      b.panel(s.warning,0,.543,dir*.153,.942,.17,dir===1?0:PI,.087);
    }
    // The service cart is on its side. Wheels, a folding handle and the
    // striped upper beam remain visible when the water reaches its peak.
    for(const dir of [-1,1]){
      const x=dir*1.061;
      b.box('paint',rust,x,.798,-.053,.23,.334,.14,.024,[0,0,dir*.174]);
      b.tube('rubber',black,[x,.974,-.144],[x,.974,.008],.141,32);
      b.tube('metal',steel,[x,.974,.008],[x,.974,.019],.091,24);
      b.tube('rubber',shade,[x,.974,.019],[x,.974,.037],.046,16);
      b.tube('metal',0xb08859,[x,.974,.035],[x,.974,.051],.024,6);
      for(let i=0;i<6;i++){
        const a=i*TAU/6,dx=x+Math.sin(a)*.068,y=.974+Math.cos(a)*.068;
        b.tube('metal',shade,[dx,y,.018],[dx,y,.029],.011,6);
      }
      b.box('metal',iron,dir*1.294,1.006,.006,.087,.492,.112,.021,[0,0,-dir*.105]);
      b.tube('light',0xff6011,[dir*1.316,1.182,.008],[dir*1.316,1.253,.008],.056,12,-2.05);
      b.tube('metal',shade,[dir*1.316,1.253,.008],[dir*1.316,1.271,.008],.058,12);
    }
    // One continuous retroreflective strip per face, attached to the outside
    // of the cart. Its two halves line up across the centre strap.
    b.box('metal',0x39494a,0,.841,0,2.621,.205,.306,.017);
    for(const face of [-1,1]){
      for(const side of [-1,1]){
        b.panel(s.stripe,side*.63,.841,face*.155,1.26,.165,face===1?0:PI,.261);
      }
      for(const x of [-1.271,0,1.271]){
        b.box('metal',iron,x,.84,face*.157,.044,.197,.012,.004);
        for(const y of [.781,.901])b.tube('metal',steel,[x,y,face*.161],[x,y,face*.17],.012,6);
      }
    }
    b.tube('paint',tangerine,[-1.356,.976,.077],[1.356,.976,.077],.032,16);
    for(const x of [-.831,.831])b.tube('rubber',shade,[x-.169,.976,.077],[x+.169,.976,.077],.036,14);
  });
}
export function structure(b,s){
  cabinet(b,s);serviceTrolley(b,s);
  for(const z of [-.7,-12.93]){
    b.box('metal',iron,-1.858,.074,z,.731,.071,1.78,.018,[0,0,-.104]);
    for(let j=0;j<10;j++)b.box('paint',tangerine,-1.856,.113,z-.81+j*.18,.684,.021,.053,0,[0,0,-.104]);
  }
  for(const [a,c] of [[11.78,15.941],[-23.251,-17.417]]){
    for(const y of [.519,1.077])b.tube('paint',tangerine,[-1.722,y,a],[-1.722,y,c],.036,12);
    const count=Math.ceil((c-a)/2.067);
    for(let j=0;j<=count;j++)b.tube('metal',iron,[-1.722,.029,a+(c-a)*j/count],[-1.722,1.083,a+(c-a)*j/count],.04,10);
  }
  for(let side of [-1,1]){
    b.box('metal',shade,1.209+side*1.547,1.541,GATE,.175,3.207,.351,.023);
    b.box('metal',steel,1.209+side*1.457,1.422,GATE+.084,.057,2.773,.083,.014);
  }
  b.box('metal',iron,1.209,3.352,GATE,3.393,.449,.578,.046);
}
function gauge(view,s,side,bank){
  const x=px+.799*side, y=py-.26*side;
  bank.tube('rubber',black,[x,y,pz-.037],[x,y,pz+.023],.149,28);
  bank.tube('metal',steel,[x,y,pz+.013],[x,y,pz+.044],.137,36,.128);
  bank.ring('metal',0xdbae60,x,y,pz+.049,.124,.012,null,36,.33);
  bank.panel(s.pressure,x,y,pz+.051,.229,.229,0,.496);
  const b=new Build(view.palette,view.scene);
  b.box('rubber',0x253838,.001,.031,.055,.008,.121,.004);
  b.box('paint',0xb51904,0,.031,.06,.008,.123,.004,0,null,.77);
  b.tube('rubber',black,[0,0,.057],[0,0,.072],.016,16);
  b.tube('metal',0xe5c890,[0,0,.071],[0,0,.078],.009,10,.28);
  const needle=b.flush();
  needle.position.set(x,y,pz);
  return needle;
}
// The band under each inspection window points in the hydraulic flow
// direction. A rotor remains visibly unpressurised until the feed reaches it.
function streamMaterial(view){
  return new T.ShaderMaterial({
    uniforms:{uTime:view.globals.uTime,uAlong:{value:1},uOffset:{value:0},uFeed:{value:0}},
    vertexShader:`
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;
      void main(){
        vUv=uv; vNormal=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vPosition=mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;
      uniform float uTime,uAlong,uOffset,uFeed;
      void main(){
        vec3 n=normalize(vNormal),v=normalize(-vPosition);
        float bright=pow(clamp(dot(n,v),0.,1.),3.);
        float u=uOffset+mix(1.-vUv.x,vUv.x,uAlong);
        float a=fract(u*.773-uTime*1.59);
        float pulse=1.-smoothstep(.034,.136,abs(a-.35));
        vec3 idle=vec3(.037,.066,.062)+vec3(.127,.147,.14)*bright;
        vec3 pressurised=vec3(.014,.91,.79)*(.74+.46*bright)+vec3(.29,1.73,1.67)*pulse*(.46+.54*bright);
        float gleam=pow(max(0.,dot(n,normalize(v+vec3(-.47,.681,.42)))),17.);
        gl_FragColor=vec4(mix(idle,pressurised,uFeed)+gleam*.131,1.);
      }`
  });
}
function rotor(view,index){
  const b=new Build(view.palette,view.scene);
  b.tube('metal',0x75877c,[0,0,.004],[0,0,.053],.17,36,.07);
  b.ring('paint',0xd4801b,0,0,.061,.151,.011,null,32,.122);
  b.tube('paint',0x253638,[0,0,.046],[0,0,.059],.14,32);
  for(let i=0;i<8;i++){
    const a=(i+.5)*TAU/8,x=Math.sin(a)*.129,y=Math.cos(a)*.129;
    b.tube('metal',0xa19979,[x,y,.056],[x,y,.069],.0095,6,.27);
  }
  const z=.113,bend=.088;
  const path=[[0,.213,z],[0,bend+.017,z]];
  for(let i=0;i<=8;i++){
    const a=PI+i*H/8;
    path.push([bend*(1+Math.cos(a)),bend*(1+Math.sin(a)),z]);
  }
  path.push([bend+.017,0,z],[.213,0,z]);
  b.curve('rubber',black,path.map(([x,y,z])=>[x,y,z-.014]),.064,24,14);
  b.curve('paint',cream,path,.057,24,16,.327);
  for(let i=0;i<2;i++){
    for(const [offset,depth,rad,col] of [[.145,.029,.061,0x94754c],[.151,.017,.062,0xe3c385],[.191,.011,.0585,0x8c9182]]){
      const a=i?[0,offset,z]:[offset,0,z];
      const to=offset+depth;
      const e=i?[0,to,z]:[to,0,z];
      b.tube('metal',col,a,e,rad,20,.27);
    }
  }
  const group=b.flush();
  const line=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z+.043)));
  const channel=new T.Mesh(new T.TubeGeometry(line,24,.03,14),streamMaterial(view));
  group.add(channel);
  const sel=new Build(view.palette,group);
  sel.ring('light',0xffbd22,0,0,.138,.19,.007,null,48,1.697);
  const selection=sel.flush();
  group.position.set(px+(index%3-1)*d,py+(index<3?d/2:-d/2),pz);
  return {group,stream:channel.material.uniforms,selection};
}
export function mechanisms(view,s){
  const controls=new T.Group();view.scene.add(controls);
  const consoleView={...view,scene:controls};
  const bank=new Build(view.palette,controls);
  const inlet=gauge(consoleView,s,-1,bank),outlet=gauge(consoleView,s,1,bank);
  bank.tube('light',0x51ffd3,[px-.62,py-d/2,pz+.128],[px-.904,py-d/2,pz+.128],.025,10,1.991);
  bank.flush();
  const rotors=Array.from({length:6},(_,i)=>rotor(consoleView,i));
  const b=new Build(view.palette,view.scene);
  for(let j=0;j<18;j++){
    const y=.078+.153*j;
    b.box('metal',j%2?0x586965:0x63766f,1.21,y,GATE,2.935,.149,.117,.018);
    b.box('metal',0x36403d,1.21,y-.062,GATE+.067,2.881,.012,.037);
  }
  b.box('metal',shade,1.21,1.624,GATE+.113,1.53,.58,.112,.023);

  for(const y of [.193,2.313])for(let i=0;i<3;i++)b.panel(s.stripe,1.21+(i-1)*.965,y,GATE+.09,.961,.152,0,.236);
  const door=b.flush();door.position.z=-.642;
  function placard(sign){
    const label=new Build(view.palette,door);
    label.panel(sign,1.21,1.631,GATE+.172,1.478,.529,0,.549);
    return label.flush();
  }
  const lockedText=placard(s.shutter),clearText=placard(s.online);
  function signal(col,on){
    const lamp=new Build(view.palette,view.scene);
    lamp.box('light',col,1.21,3.33,GATE+.296,2.82,.051,.047,.009,null,3.812);
    lamp.tube('light',col,[px+.792,py+.964,pz-.211],[px+.792,py+1.158,pz-.211],.124,20,3.711);
    if(on)lamp.tube('light',0x51ffd3,[px+.62,py+d/2,pz+.128],[px+.904,py+d/2,pz+.128],.025,10,1.991);
    return lamp.flush();
  }
  const ready=signal(0x2cf7b6,true),blocked=signal(0xff451c,false);
  const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),-(pz+.094));
  function hit(ndcX,ndcY){
    ray.setFromCamera(new T.Vector2(ndcX,ndcY),view.eye);
    const pt=ray.ray.intersectPlane(plane,new T.Vector3());
    if(!pt)return -1;
    const col=Math.round((pt.x-px)/d)+1,row=Math.round(.5-(pt.y-py)/d);
    return col<0||col>2||row<0||row>1?-1:row*3+col;
  }
  function update(game,dt,instant=false){
    controls.visible=view.eye.position.z<.302;
    const flick=Math.sin(game.t*38.8)*.009*game.motion;
    inlet.rotation.z=2.32-4.64*(.786-game.power*.161+flick);
    const wanted=2.32-4.64*(.036+game.power*.589+flick*game.power);
    outlet.rotation.z=instant?wanted:damp(outlet.rotation.z,wanted,7,dt);
    for(let i=0;i<6;i++){
      const r=rotors[i],desired=-game.turns[i]*H;
      r.group.rotation.z=instant?desired:damp(r.group.rotation.z,desired,19,dt);
      r.selection.visible=game.mode==='panel'&&!game.cleared&&game.focus===i;
      r.supplied=false;
    }
    // A line can fill only after the two ends of its joint have met. This
    // keeps a still-moving pipe from lighting up across a visible gap.
    let entry=3,sealed=true;
    game.flow.path.forEach((index,order)=>{
      const first=game.turns[index]&3,other=(first+1)&3;
      const forward=entry===first;
      const r=rotors[index],f=r.stream;
      f.uAlong.value=+forward;f.uOffset.value=order;
      sealed=sealed&&Math.abs(r.group.rotation.z+game.turns[index]*H)<.155;
      r.supplied=sealed;
      entry=(forward?other:first)^2;
    });
    for(const r of rotors){
      const target=+r.supplied;
      const feed=r.stream.uFeed;
      feed.value=instant?target:damp(feed.value,target,target?18:29,dt);
    }
    ready.visible=game.cleared&&game.pumpTime>=.138;blocked.visible=!ready.visible;
    lockedText.visible=!game.cleared;clearText.visible=game.cleared;
    door.position.y=game.gate*2.851;
  }
  return {update,hit};
}
