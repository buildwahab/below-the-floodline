import * as T from 'three';
import {Build,random,H,PI,TAU} from './geo.js';

// Only visible through Pier Walk's glazing. No downloaded skybox or photos.
const vert=`
attribute vec4 tint;
varying vec3 wP;
varying vec3 wN;
varying vec4 vTint;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*viewMatrix*p;
  wP=p.xyz;wN=mat3(modelMatrix)*normal;
  vTint=tint;
}`;
const common=`
uniform float uTime;
uniform sampler2D uWeather,uWaves;
varying vec3 wP;
varying vec3 wN;
varying vec4 vTint;
const vec3 sun=vec3(.066,.132,-.989);
float sat(float x){return clamp(x,0.,1.);}
vec3 sky(vec3 dir){
  float h=dir.y;
  vec2 uv=dir.xy/(.42-dir.z*.58);
  vec3 puff=texture2D(uWeather,uv*vec2(.28,.67)+vec2(.00098*uTime,.293)).xyz;
  vec3 tend=texture2D(uWeather,uv*vec2(.912,2.331)+vec2(.00036*uTime,.42)).xyz;
  float cloud=smoothstep(.304,.671,.713*puff.x+.311*tend.x+.107*(tend.z-.5));
  vec3 low=vec3(.936,.328,.103);
  vec3 high=vec3(.043,.161,.264);
  vec3 color=mix(low,high,smoothstep(-.055,.371,h));
  vec3 shade=mix(vec3(.345,.229,.229),vec3(.053,.119,.164),smoothstep(-.056,.38,h));
  float dist=length(dir-sun);
  vec3 rim=vec3(1.299,.473,.124)*exp(-dist*5.0);
  color=mix(color,shade+rim*.31,cloud*smoothstep(-.033,.216,h)*.79);
  color+=rim+vec3(.253,.133,.123)*smoothstep(.42,.71,puff.x)*(.51+.5*tend.x);
  color+=vec3(6.4,3.37,1.297)*exp(-dist*26.);
  color+=vec3(12.4,10.8,6.439)*(1.-smoothstep(.034,.036,dist));
  color+=vec3(.36,.168,.02)*exp(-abs(h-.026)*10.2);
  return color;
}
`;
const coast=`
void main(){
  vec3 n=normalize(wN),to=wP-cameraPosition;
  float d=length(to);
  vec3 dir=to/d;
  vec3 base=vTint.rgb*vTint.rgb;
  vec3 pat=texture2D(uWeather,(wP.xy+wP.zy*.383)*vec2(.283,.158)).rgb;
  float shade=.73+.35*pat.r+.106*pat.g;
  float top=.72+.45*n.y;
  vec3 lit=base*shade*(vec3(.212,.287,.33)*top+vec3(1.12,.577,.221)*max(0.,dot(n,sun)));
  lit+=vec3(.189,.119,.076)*pow(1.-sat(dot(n,-dir)),5.);
  float distanceFog=1.-exp(-max(0.,d-14.)*.011);
  float heightFog=.24*exp(-max(0.,wP.y-1.)*.41);
  vec3 haze=mix(vec3(.062,.131,.179),vec3(.673,.291,.102),sat(1.-length(dir-sun)*1.36));
  lit=mix(lit,haze,sat(distanceFog+heightFog));
  lit+=vec3(1.04,.426,.121)*exp(-length(dir-sun)*8.9);
  lit+=vTint.w*base;
  gl_FragColor=vec4(lit,1.);
}`;
const water=`
uniform sampler2D uHarborMap;
uniform bool uHarborVisible;
uniform float uMirror;
uniform vec2 uPixel;
void main(){
  vec3 to=wP-cameraPosition;
  float dist=length(to);
  vec3 dir=to/dist;
  vec2 p=wP.xz;
  vec2 xy=texture2D(uWaves,p*vec2(.096,.219)+uTime*vec2(.008,.02)).rg-.5;
  xy+=(texture2D(uWaves,p.yx*vec2(.158,.044)+uTime*vec2(.013,-.008)).gr-.5)*.82;
  vec3 n=normalize(vec3(.134*xy.x,1.,.18*xy.y));
  vec3 ref=reflect(dir,n);
  vec3 radiance=sky(ref);
  if(uHarborVisible&&uMirror<.5){
    vec2 screen=gl_FragCoord.xy*uPixel;
    vec2 uv=vec2(screen.x,1.-screen.y)+xy*vec2(.024,.123);
    vec2 blur=vec2(.00084,.0031);
    vec3 local=texture2D(uHarborMap,uv).rgb*.59;
    local+=(texture2D(uHarborMap,uv+blur).rgb+texture2D(uHarborMap,uv-blur).rgb)*.205;
    radiance=mix(radiance,local,.817);
  }
  float fresnel=.086+.884*pow(1.-sat(dot(-dir,n)),3.);
  vec3 color=mix(vec3(.02,.084,.099),radiance*vec3(.79,.83,.87),fresnel);
  float gloss=pow(sat(dot(ref,sun)),618.);
  color+=vec3(5.24,2.343,.381)*gloss;
  color=mix(color,vec3(.352,.398,.37),.473*smoothstep(18.,50.,dist));
  float shape=smoothstep(.44,1.33,p.x*.62+p.y*.43+17.8);
  color*=1.-shape*.124;
  gl_FragColor=vec4(color,1.);
}`;
function outdoorMat(view,frag){
  return new T.ShaderMaterial({uniforms:view.globals,vertexShader:vert,fragmentShader:common+frag});
}
export function harbor(view){
  const group=new T.Group();view.scene.add(group);
  const pal={
    coast:outdoorMat(view,coast),
    sea:outdoorMat(view,water),
    sky:outdoorMat(view,`void main(){gl_FragColor=vec4(sky(normalize(wP-cameraPosition)),1.);}`),
  };
  const b=new Build(pal,group);
  const rand=random(1534);
  b.plane('sky',0xffffff,0,6,-82,155,96);
  const seaLevel=1.073;
  b.plane('sea',0xffffff,0,seaLevel,-59,144,46,[-H,0,0]);
  for(let i=0;i<72;i++){
    const x=-48+i*1.31,z=-78+rand()*7.6;
    const w=.93+rand()*2.813;
    const h=(rand()**1.61*7.9+1.291)*(Math.abs(x-4.7)<6?.476:1);
    const c=[0x5f7479,0x3e5a67,0x567684,0x924e31][i%4];
    b.box('coast',c,x,h*.5+1,z,w,h,1.567);
    b.box('coast',0x3f5662,x,h+1.399,z,w*.621,.897,.932);
    if(i%4===1)b.tube('coast',0x353e3f,[x,h+1.24,z],[x,h+2.937,z],.041,5);
    for(let j=0;j<4;j++){
      if(rand()>.4)continue;
      b.box('coast',0xffbd66,x+(rand()-.5)*w*.6,h*(.4+.51*rand())+1,z+.791,.168,.119,.021,0,null,.711);
    }
  }
  // Bridge and port cranes on the far shore.
  const graphite=0x344954,oxide=0xa64422;
  b.box('coast',graphite,-14.23,4.451,-63.717,29.412,.443,1.276);
  for(let i=0;i<8;i++){
    const x=-28.78+i*3.995;
    b.box('coast',0x555c5c,x,2.689,-63.736,.534,3.716,1.072);
    b.tube('coast',graphite,[x,4.67,-63.321],[x,5.701,-63.321],.027,6);
    b.box('coast',0xffcc87,x,5.747,-63.321,.217,.076,.114,0,null,1.025);
  }
  for(const x of [-26,-12.3,-3.7]){
    b.nest(x,0,-66.84,[0,(rand()-.5)*.453,0],()=>{
      const tall=7.36+rand()*4.718;
      b.box('coast',oxide,0,tall*.5,0,.398,tall,.615);
      b.box('coast',graphite,0,tall-.181,0,1.337,.81,1.041);
      b.rail('coast',oxide,[-2,tall-.347,0],[4.273,tall+1.699,0],.256,.248);
      b.rail('coast',oxide,[-2,tall+.04,0],[4.261,tall+2.034,0],.097,.118);
      b.rail('coast',oxide,[-.392,tall,0],[-.83,tall+2.291,0],.105,.13);
      b.tube('coast',graphite,[-.83,tall+2.291,0],[4.261,tall+2.034,0],.046,7);
      b.tube('coast',graphite,[4.2,tall+2.034,0],[4.2,tall-2.963,0],.041,6);
      b.tube('coast',graphite,[-.83,tall+2.291,0],[-2,tall+.04,0],.044,7);
      b.box('coast',0xffb653,.371,tall-.021,.541,.457,.231,.039,0,null,.411);
      b.box('coast',graphite,4.2,tall-2.997,0,.19,.367,.243);
      for(let j=0;j<13;j++){
        const k=-2+j*.47;
        b.rail('coast',oxide,[k,tall-.347+j*.153,0],[k+.294,tall+.163+j*.153,0],.063,.071);
      }
    });
  }
  // Rock breakwater and cylindrical beacon tower at Kestrel Point.
  for(let i=0;i<107;i++){
    const x=6.83+rand()*26.89,z=-59.431-rand()*4;
    const r=.637+rand()*1.723;
    const geom=new T.DodecahedronGeometry(r,0).scale(1.135,.68,.809);
    b.add('coast',[0x263e44,0x3d5053,0x54564e][i%3],x,1.231+rand()*.427,z,geom,[rand(),rand(),rand()]);
  }
  const bx=13.152,bz=-60.276;
  b.nest(bx,0,bz,null,()=>{
    b.tube('coast',0x8d8371,[0,1.373,0],[0,2.954,0],2.045,18);
    const stripes=[2.927,4.95,5.928,8.41,9.381,10.423];
    for(let i=1;i<stripes.length;i++){
      const hi=stripes[i],lo=stripes[i-1],r=k=>1.68-k*.076;
      b.add('coast',i%2?0xf7e4bd:0xd84624,0,(lo+hi)*.5,0,new T.CylinderGeometry(r(hi),r(lo),hi-lo,32));
    }
    for(let j=0;j<3;j++){
      const y=4.01+j*2.463;
      b.box('coast',graphite,0,y,1.665-y*.076,.372,.771,.133);
      b.box('coast',0xffdb94,.004,y,1.743-y*.076,.188,.581,.036,0,null,.831);
    }
    b.tube('coast',0x8a3325,[0,10.317,0],[0,10.71,0],1.431,32);
    b.ring('coast',graphite,0,11.361,0,1.297,.045,[H,0,0],24);
    for(let i=0;i<12;i++){
      const a=i*TAU/12,x=Math.cos(a)*1.298,z=Math.sin(a)*1.298;
      b.tube('coast',graphite,[x,10.68,z],[x,11.372,z],.033,6);
      b.tube('coast',graphite,[x*.703,10.64,z*.703],[x*.703,12.047,z*.703],.061,6);
    }
    b.tube('coast',0xffd577,[0,10.743,0],[0,11.946,0],.839,24,4.182);
    b.tube('coast',0x542d2a,[0,11.936,0],[0,12.162,0],1.144,24);
    b.add('coast',0xa03f25,0,12.674,0,new T.ConeGeometry(1.149,1.095,24));
    b.tube('coast',graphite,[0,13.129,0],[0,13.942,0],.039,8);
    b.ellipse('coast',0xe63416,0,13.958,0,.093,.107,.093,null,10,1.881);
    b.box('coast',0xbb9c7b,3.348,3.363,-.619,3.838,2.693,3.865);
    for(const side of [-1,1])b.box('coast',0x7a3e2a,3.348+side*1.021,5.079,-.619,2.338,.223,4.057,0,[0,0,side*-.427]);
    for(let i=0;i<3;i++)b.box('coast',graphite,2.317+i*.966,3.752,1.346,.463,.815,.115);
  });
  // A docked work boat, slipway pilings and a mooring line in silhouette.
  b.nest(-6.433,1.13,-51.943,[0,.266,0],()=>{
    b.box('coast',0x253947,0,.346,0,4.686,.905,1.324,.204);
    b.box('coast',0xa7381c,0,.764,0,4.809,.211,1.389,.078);
    b.box('coast',0xeddaad,-.384,1.137,0,2.153,.715,1.235,.073);
    b.box('coast',0x324950,-.359,1.363,.012,2.004,.357,1.218);
    b.box('coast',0xe19e44,-.41,1.592,0,2.45,.127,1.368);
    for(let j=0;j<3;j++)b.box('coast',0x31526a,-1.061+j*.64,1.276,.648,.483,.324,.03);
    b.tube('coast',graphite,[0,1.655,0],[0,3.542,0],.034);
    b.tube('coast',graphite,[-.78,3.044,0],[.62,3.044,0],.021);
    b.tube('coast',graphite,[0,3.224,0],[1.973,.93,0],.012);
    for(let i=0;i<4;i++)b.ring('coast',0x203139,-1.836+i*1.221,.649,.745,.191,.064,null,14);
  });
  for(let i=0;i<7;i++){
    const x=-12.77+i*2.311;
    b.tube('coast',0x384446,[x,.913,-47.912],[x,2.068,-47.912],.139,9);
    b.tube('coast',0xcc9055,[x,1.913,-47.912],[x,1.98,-47.912],.15,9);
    b.box('coast',0x475257,x,1.613,-48.338,2.332,.273,1.399);
  }
  // Ribbed quay buildings with narrow lit windows, water towers and radio masts.
  for(let i=0;i<17;i++){
    const x=-24.42+i*2.973;
    if(x>1.2&&x<8.72)continue;
    const h=rand()*6.73+2.914;
    const depth=-69.39-rand()*1.55;
    b.box('coast',0x4e6568,x,h*.5+.78,depth,2.54,h,1.7);
    for(let j=0;j<6;j++){
      const y=2.124+j*1.13;if(y>h+.234)continue;
      b.box('coast',0x617278,x,y,depth+.88,2.633,.069,.16);
      for(let k=0;k<4;k++)b.box('coast',rand()<.241?0xecab5a:0x142c37,x-.931+k*.611,y+.342,depth+.898,.217,.447,.129,0,null,rand()*.311);
    }
    if(i%4===0){
      b.tube('coast',graphite,[x,h+.78,depth],[x,h+2.195,depth],.481,10);
      b.add('coast',0x895537,x,h+2.371,depth,new T.ConeGeometry(.549,.446,10));
    }
  }
  const landscape=b.flush();
  view.registerHarbor(group,landscape.children.find(m=>m.name==='sea'),seaLevel);
  // Short glides between wing beats. Two tapered panels on each side keep
  // the bend of the wrist visible against the bright water and sky.
  const gulls=[];
  const feathers=new T.MeshBasicMaterial({color:0x556065,side:T.DoubleSide});
  for(let i=0;i<9;i++){
    const geom=new T.BufferGeometry();
    const mesh=new T.Mesh(geom,feathers);
    const positions=new T.BufferAttribute(new Float32Array(36),3).setUsage(T.DynamicDrawUsage);
    geom.setAttribute('position',positions);
    geom.setIndex([0,1,2,1,3,2,3,4,5,1,6,7,1,7,3,6,8,7,2,9,10,2,10,3,9,11,10]);
    geom.boundingSphere=new T.Sphere(new T.Vector3(),.57);
    group.add(mesh);
    gulls.push({mesh,positions,x:rand()*17.8-9,y:rand()*2.247+9.128,z:-52.14-rand()*7.8,k:rand()+.54});
  }
  return (time,z)=>{
    group.visible=z< -21.445;
    if(!group.visible)return;
    for(const g of gulls){
      const a=time*g.k*.214+g.z;
      const beat=time*7.31+g.x;
      const effort=.11+.89*Math.pow(Math.cos(a*1.38),4);
      const wing=.055+.092*Math.sin(beat)*effort;
      const tip=-.006+.185*Math.sin(beat-.42)*effort;
      g.mesh.position.set(g.x+Math.sin(a)*4.381,g.y+Math.cos(a)*.67,g.z-1.86*Math.cos(a));
      g.mesh.rotation.set(.062,.586*Math.cos(a),.265*Math.sin(a));
      g.positions.array.set([
        0,.018,.151,-.031,.018,.039,.031,.018,.039,0,-.021,-.087,-.043,.004,-.207,.043,.004,-.207,
        -.153,wing,.073,-.16,wing-.024,-.059,-.386,tip,-.117,
        .153,wing,.073,.16,wing-.024,-.059,.386,tip,-.117
      ]);
      g.positions.needsUpdate=true;
    }
  };
}
