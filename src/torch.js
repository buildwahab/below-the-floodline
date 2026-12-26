// Hand-built, camera-space inspection lamp. The rim and stitched glove share a
// draw call and sample the same weather map as the station metalwork.
import * as T from 'three';
import {Build,V,PI,H,TAU} from './geo.js';
import {clamp,ease,damp,angle} from './game.js';

const vertexShader=`
  attribute vec4 tint;
  varying vec3 vP,vN,vModel;
  varying vec2 vUv;
  varying vec4 vTint;
  void main(){
    vN=normalMatrix*normal;
    vTint=tint;
    vUv=uv;
    vModel=position;
    vec4 local=modelViewMatrix*vec4(position,1.);
    vP=local.xyz;
    gl_Position=projectionMatrix*local;
  }`;
const fragmentShader=`
  uniform sampler2D uWeather;
  uniform float uTorch,uAlarm,uTime;
  uniform vec3 uLampMood;
  varying vec3 vP,vN,vModel;
  varying vec2 vUv;
  varying vec4 vTint;
  void main(){
    vec3 v=normalize(-vP);
    vec3 n=normalize(vN);
    vec3 k=normalize(vec3(-.51,.93,-.27));
    vec3 h=normalize(v+k);
    vec3 w=texture2D(uWeather,(vModel.xz+vec2(.65,.77)*vModel.y)*7.3).rgb;
    vec3 w2=texture2D(uWeather,(vModel.xy*1.43+vModel.z*vec2(1.2,-.58))*22.9).rgb;
    float glove=step(3.5,vTint.w);
    float metal=smoothstep(.2,1.,vTint.w)*(1.-glove);
    float wet=.34+.38*metal+smoothstep(.49,.74,w.r)*.48;
    vec2 micro=w2.rb-.5;
    float radial=length(vModel.xy);
    vec2 u=vec2(atan(vModel.x,vModel.y),vModel.z);
    if(vModel.z>.115&&radial<.032&&glove==0.){
      float ridge=sin((u.x*41.+u.y*951.))*sin((u.x*41.-u.y*951.));
      micro+=vec2(.34,-.18)*ridge;
    }
    float weave=0.;
    if(glove>.5){
      vec2 thread=vec2(dot(vModel,vec3(.62,.71,.34)),dot(vModel,vec3(-.36,.27,.92)))*3261.;
      float visible=1.-smoothstep(1.66,4.52,max(fwidth(thread.x),fwidth(thread.y)));
      weave=sin(thread.x)*sin(thread.y)*visible;
      micro+=vec2(.35,-.36)*weave;
    }
    n=normalize(n+vec3(micro.x,micro.y,micro.x*.49)*(.063+.132*glove));
    float nv=clamp(dot(v,n),0.,1.);
    vec3 ref=reflect(-v,n);
    float rim=pow(1.-nv,3.);
    float key=max(0.,dot(n,k));
    float side=max(0.,dot(n,normalize(vec3(.58,.39,-.47))));
    vec3 albedo=vTint.rgb*vTint.rgb*(.65+w.b*.55+w2.r*.11+.137*weave);
    float scratch=smoothstep(.685,.80,w.g*.7+w2.g*.3);
    albedo=mix(albedo,vec3(.386,.43,.407),scratch*.38*metal);
    float shadow=1.;
    shadow*=1.-.61*smoothstep(.054,.078,vModel.z)*(1.-smoothstep(.081,.105,vModel.z))*(1.-glove);
    shadow*=1.-.53*smoothstep(.13,.163,vModel.z)*(1.-glove);
    vec3 lit=albedo*(uLampMood*(.193+1.14*key)+vec3(.75,.212,.055)*side*uAlarm);
    lit+=vec3(.63,.874,.89)*pow(max(.0,dot(n,h)),21.+metal*53.)*wet*(.1+.65*metal);
    lit+=vec3(.35,.77,.815)*pow(max(0.,dot(ref,normalize(vec3(-.76,.6,-.39)))),32.)*wet*.23;
    lit+=rim*(vec3(.053,.15,.174)*key+.51*vec3(.94,.272,.069)*side*uAlarm);
    lit+=vec3(.23,.33,.344)*pow(max(.0,ref.y),33.)*wet*.82;
    lit*=shadow*(.53+.79*clamp((vModel.y+.051)*11.,0.,1.));
    if(vTint.w>1.1&&vTint.w<3.5)lit+=albedo*vTint.w*uTorch;
    gl_FragColor=vec4(lit,1.);
  }`;

export function inspectionLamp(globals){
  const scene=new T.Scene();
  const eye=new T.PerspectiveCamera(54,16/9,.012,1.5);
  const mood=V();
  const lamp=new T.ShaderMaterial({uniforms:{...globals,uLampMood:{value:mood}},vertexShader,fragmentShader});
  const b=new Build({lamp},scene),m='lamp';
  const black=0x232f32,orange=0xff721b,yellow=0xffb42e,iron=0x78878a,brass=0xbe833f,rubber=0x192226,glove=0x273942;
  const cylinder=(c,z,r,d,mat=1,r2=r,n=48)=>b.add(m,c,0,0,z,new T.CylinderGeometry(r2,r,d,n),[H,0,0],mat);
  const ring=(c,z,r,d,mat=1)=>b.ring(m,c,0,0,z,r,d,null,48,mat);
  // Resilient raised lens shroud, yellow enamel housing and finned aluminium neck.
  cylinder(rubber,.009,.0536,.018,.17);
  ring(black,.002,.0519,.0027,.1);
  cylinder(orange,.026,.0517,.0224,.85,.0506);
  ring(yellow,.017,.0516,.0011);
  ring(brass,.037,.0494,.0014);
  cylinder(black,.041,.051,.009,.46);
  cylinder(black,.059,.049,.031,.92,.033);
  for(let i=0;i<4;i++){
    cylinder(i===0?iron:black,.0485+i*.0065,.048-i*.0034,.0035,.96);
  }
  cylinder(black,.084,.033,.026,.95);
  ring(iron,.078,.0328,.0017);
  cylinder(orange,.099,.034,.019,.87,.0315);
  ring(black,.0888,.0332,.0014,.31);
  cylinder(rubber,.183,.03,.161,.49);
  for(const z of [.113,.168,.185,.235,.248])ring(black,z,.029,.002,.35);
  for(let i=0;i<24;i++){
    const a=TAU*i/24;
    b.nest(0,0,0,[0,0,a],()=>{
      b.box(m,black,0,.0526,.009,.0087,.0044,.015,.0014,null,.29);
      if(i%3===0){
        b.box(m,black,0,.0424,.053,.0089,.005,.024,.001,[.488,0,0],.84);
        b.tube(m,iron,[0,.051,.025],[0,.053,.025],.00235,6,.95);
        b.tube(m,black,[0,.052,.025],[0,.0534,.025],.00132,6,.49);
      }
    });
  }
  // O-ring switch recess, tactile switch and three inset charge lights.
  b.nest(0,0,0,[0,0,.54],()=>{
    b.box(m,black,0,.0296,.1195,.037,.014,.052,.0047,null,.55);
    b.box(m,iron,0,.0366,.1195,.031,.003,.043,.0014,null,1);
    b.box(m,rubber,0,.038,.1195,.028,.0024,.0405,.0009,null,.27);
    b.tube(m,rubber,[0,.038,.126],[0,.041,.126],.01135,32,.25);
    b.tube(m,yellow,[0,.0407,.126],[0,.042,.126],.009,32,.46);
    b.ring(m,black,0,.04221,.126,.005,.00065,[-H,0,.72],20,.31,4.95);
    b.box(m,black,0,.04212,.121,.00135,.0006,.0062,.00025,null,.31);
    for(let i=-1;i<=1;i++)b.box(m,0x5efbc8,i*.0065,.0396,.1065,.0036,.0018,.0078,.0007,null,1.96);
  });
  // Finger volumes follow a tapered spline. This avoids hard intersections at
  // the joints and gives the thumb and fingertip a rounded silhouette.
  function finger(color,points,radii,width=1,detail=28){
    const spline=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    const g=new T.TubeGeometry(spline,detail,1,14,false);
    const p=g.attributes.position;
    function radius(a){
      const offset=a*(radii.length-1),k=Math.min(Math.floor(offset),radii.length-2);
      return radii[k]+(radii[k+1]-radii[k])*(offset-k);
    }
    for(let i=0;i<=detail;i++){
      const a=i/detail,rad=radius(a);
      const center=spline.getPointAt(a);
      for(let j=0;j<=14;j++){
        const idx=i*15+j;
        const point=V().fromBufferAttribute(p,idx).sub(center).multiplyScalar(rad);
        point.x*=width;point.add(center);p.setXYZ(idx,point.x,point.y,point.z);
      }
    }
    g.computeVertexNormals();
    b.add(m,color,0,0,0,g,null,4);
    // Follow the same tapered surface for the glove's seams and topstitch.
    return (a,angle,lift=0)=>{
      const centre=spline.getPointAt(a),axis=spline.getTangentAt(a);
      const dir=V(-Math.cos(angle),Math.sin(angle),0);
      dir.addScaledVector(axis,-dir.dot(axis)).normalize().multiplyScalar(radius(a)+lift);
      dir.x*=width;
      return centre.add(dir).toArray();
    };
  }
  b.ellipse(m,glove,.037,.001,.204,.047,.049,.077,[-.24,.04,.2],24,4);
  b.ellipse(m,0x23333b,-.003,.019,.204,.047,.037,.064,[-.38,.32,.2],24,4);
  const thumb=finger(glove,[[.012,.007,.215],[-.021,.023,.181],[-.039,.024,.153],[-.036,.027,.132],[-.028,.032,.12],[-.025,.033,.116]],[.023,.024,.0195,.018,.015,.014,.013,.009,.001],1.04,36);
  for(let i=0;i<4;i++){
    const z=.141+i*.024;
    finger(i%2?0x1c292e:glove,[[.042,.007,z+.015],[.032,-.026,z],[.002,-.04,z-.003],[-.032,-.025,z],[-.041,-.004,z+.002],[-.039,.009,z+.003]],[.016,.016,.015,.014,.013,.013,.0125,.011,.001],1,24);
  }
  const seam=Array.from({length:29},(_,i)=>thumb(.238+i*.025,.271,-.00036));
  b.curve(m,0x111c21,seam,.00119,36,7,4);
  for(let j=0;j<22;j++){
    const t=.277+j*.029;
    b.tube(m,0xab955e,thumb(t,.393,.00003),thumb(t+.017,.393,.00003),.000478,5,4);
  }
  b.curve(m,0x142026,Array.from({length:15},(_,i)=>thumb(.635+.01*Math.sin(i/4),.289+i*.106,-.00042)),.001,17,6,4);
  const model=b.flush();
  let strength=0,pan=0,tilt=0,prevYaw=0,prevPitch=0;
  function update(game,dt,aspect){
    const p=game.player;
    const active=game.flash&&game.mode==='play';
    if(game.mode==='title')strength=pan=tilt=0;
    const goal=active?1:0;
    if(game.mode!=='pause'){
      strength=damp(strength,goal,active?8.6:11,dt);
      pan=damp(clamp(pan+angle(p.yaw-prevYaw)*.073,-.029,.029),0,7,dt);
      tilt=damp(clamp(tilt+(p.pitch-prevPitch)*.053,-.026,.026),0,8,dt);
    }
    prevYaw=p.yaw;prevPitch=p.pitch;
    model.visible=strength>.06;
    if(!model.visible)return;
    if(eye.aspect!==aspect){eye.aspect=aspect;eye.updateProjectionMatrix();}
    const walk=game.walk,a=game.amplitude*game.motion;
    const w=game.motion,up=ease(strength),light=Math.max(0,Math.cos(p.z*1.046-1.4));
    const sw=Math.sin(walk),breath=Math.sin(game.t*1.66);
    const sx=clamp(aspect/1.778,.41,1.16);
    const x=.253*sx+sw*.0078*a-pan*w;
    const y=-.142+Math.sin(walk*2+.73)*.0046*a+breath*.0032*w-tilt*w-clamp(p.vy*.0021,-.011,.011)*w;
    model.position.set(x,y-(1-up)*.213,-.472+.0085*sw*a);
    model.rotation.set(.208+(up-1)*.383+Math.cos(walk*2)*.022*a,.221+pan*1.68*w,-.08+sw*.059*a,'YXZ');
    if(game.inCar)mood.set(.33,.75,.76);
    else mood.set(.458,.748,.815);
    mood.multiplyScalar(.62+light*.47);
  }
  return {scene,eye,update,model};
}
