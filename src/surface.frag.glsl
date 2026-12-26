varying vec2 vLight;
uniform sampler2D uIrradiance,uResponse;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec4 vTint;
uniform sampler2D uTex,uNorm,uWeather;
uniform float uScale,uRelief,uMetal,uTime,uWater,uMirror,uPower,uHead,uAlarm,uTorch;
uniform vec3 uEye,uAim,uFlashPosition;
uniform mat4 uFlashMatrix;
uniform sampler2D uFlashMap;
uniform float uFlashTexel;
uniform bool uFast;
uniform float uSweep;
uniform vec3 uFog;
vec3 N,V,P,base;
float tight,metal,rough;
#if TYPE==3 || TYPE==4
// Condensate clings to the windows. A bead slides down its own column of
// glass then merges into a narrow track, on a cycle set by that column.
vec3 condensate(vec2 plane,float t){
  vec2 cell=plane*vec2(14.,2.);
  float id=floor(cell.x);
  vec2 seed=fract(sin(vec2(id*35.317+2.95,id*13.023+4.62))*3173.7);
  float a=fract(t*(.091+.148*seed.y)+seed.x*4.);
  float pos=cell.y+seed.y*5.+a*a;
  float sx=fract(cell.x)-.2-.6*seed.x-.051*sin(plane.y*26.+id);
  float sy=fract(pos+.5)-.5;
  float r=.038+.086*seed.y*seed.y;
  vec2 q=vec2(sx,sy*4.46)/r;
  float d=length(q);
  float bead=1.-smoothstep(.59,1.1,d);
  float tail=(1.-smoothstep(.05,1.,abs(q.x)*2.55))*smoothstep(-.01,.06,sy)*(1.-smoothstep(.021,.405,sy));
  return vec3(bead*max(0.,dot(q,vec2(-.37,1.))),bead,tail);
}
#endif
vec3 normalFromMap(vec3 n,vec2 uv,vec2 d){
  vec3 qx=dFdx(P),qy=dFdy(P);
  vec2 sx=dFdx(uv),sy=dFdy(uv);
  vec3 x=cross(qy,n),y=cross(n,qx);
  vec3 s=x*sx.x+y*sy.x,t=x*sx.y+y*sy.y;
  float sc=inversesqrt(max(dot(s,s),dot(t,t))+1.e-13);
  return normalize(n+(s*d.x+t*d.y)*sc);
}
vec3 lamp(vec3 pos,vec3 color,float size){
  vec3 L=pos-P;
  float d=dot(L,L);
  L*=inversesqrt(max(.001,d));
  float nl=max(dot(N,L),0.);
  vec3 H=normalize(L+V);
  float h=max(dot(N,H),0.);
  float spec=pow(h,tight)*(.42+2.3*metal)*(.34+.66*nl)*(1.-rough);
  return color*(base*(.04+.96*nl)+spec)/(d+size);
}
// Diffuse hotspot, scalloped edge and four-tap filtered visibility from a
// depth-only pass centred on the user's torch. Also applies in reflections.
vec3 torch(){
  if(uTorch<.003)return vec3(0.);
  vec4 q=uFlashMatrix*vec4(P+normalize(vN)*.004,1.);
  if(q.w<.045||q.w>14.6)return vec3(0.);
  vec3 c=.5+.5*q.xyz/q.w;
  vec2 uv=c.xy-.5;
  float r=length(uv)*2.;
  if(r>.98)return vec3(0.);
  vec3 l=normalize(uFlashPosition-P);
  float bias=.000061+.000427*(1.-abs(dot(N,l)));
  float z=c.z-bias;
  vec2 t=uFlashTexel*vec2(.63,.392);
  float coverage;
  if(uFast)coverage=step(z,texture2D(uFlashMap,c.xy).x);
  else {
    coverage=step(z,texture2D(uFlashMap,c.xy+t).x)+step(z,texture2D(uFlashMap,c.xy-t).x);
    t=vec2(t.y,-t.x);
    coverage=.25*(coverage+step(z,texture2D(uFlashMap,c.xy+t).x)+step(z,texture2D(uFlashMap,c.xy-t).x));
  }
  float outer=(1.-smoothstep(.662,.97,r))*(.316+.061*cos(78.*r)*smoothstep(.46,.78,r));
  float center=.634*(1.-smoothstep(.116,.438,r));
  float ring=.108*exp(-470.*(r-.358)*(r-.358));
  float gain=(outer+center+ring)*coverage*uTorch*(1.-smoothstep(10.3,14.46,q.w));
  return lamp(uFlashPosition,vec3(8.53,8.48,7.397)*gain,3.813);
}
void main(){
  P=vP;
  V=normalize(cameraPosition-P);
  float dist=distance(cameraPosition,P);
  vec2 uv=vUv*uScale;
  float alpha=1.;
  vec3 outColor;
  #if TYPE==2
    float power=vTint.w;
    if(power<0.)power=-power*uAlarm;
    if(power>99.)power=(power-100.)*uHead;
    outColor=vTint.rgb*vTint.rgb*power;
  #else
    N=normalize(vN);
    #if TYPE==3
      if(!gl_FrontFacing)N=-N;
    #endif
    vec4 albedo=texture2D(uTex,uv);
    vec3 detail=texture2D(uNorm,uv).rgb;
    #if TYPE==1
      if(albedo.a<.45)discard;
    #endif
    vec3 lay=texture2D(uWeather,(P.xz+P.zy*vec2(.81,.97))*.197).rgb;
    N=normalFromMap(N,uv,(detail.rg-.5)*2.*uRelief);
    base=albedo.rgb*vTint.rgb;
    base*=base;
    rough=clamp(detail.b,.08,.97);
    metal=uMetal;
    float wet=1.-smoothstep(uWater-.02,uWater+.26+lay.g*.24,P.y);
    #if TYPE==3 || TYPE==4
      rough=.12;
      base*=.34;
      #if TYPE==3
        alpha=.32+lay.g*.28;
      #endif
    #endif
    rough*=1.-wet*.68;
    tight=6.+88.*(1.-rough)*(1.-rough);
    float fr=pow(1.-clamp(dot(N,V),0.,1.),4.);
    vec3 ref=reflect(-V,N);
    vec3 bake=texture2D(uIrradiance,vLight).rgb;
    vec3 response=texture2D(uResponse,vLight).rgb;
    float ao=response.r;
    vec3 diffuse=bake*bake*bake*4.;
    // Only the lamps by the cabinet and the releasing gate turn green.
    // Elsewhere a turning reflector sweeps across the wet pillar tiles.
    float signal=0.,sweep=0.;
    if(response.g>.003){
      float gate=1.-smoothstep(1.65,3.04,distance(P,vec3(1.21,3.31,-23.04)));
      float pump=1.-smoothstep(.49,1.69,distance(P,vec3(2.767,2.694,-16.93)));
      signal=max(gate,pump)*uPower;
      if(!uFast){
        float index=floor((P.z-3.65)/6.+.5);
        float phase=uSweep+index*1.981;
        vec3 fromBeacon=P-vec3(2.949,2.94,3.65+6.*index);
        vec3 dir=normalize(vec3(-.524+.713*sin(phase),-.417,.486+.731*cos(phase)));
        sweep=pow(max(0.,dot(dir,normalize(fromBeacon))),8.);
      }
    }
    vec3 warning=mix(vec3(1.,.058,.013)*uAlarm*(.939+.83*sweep),vec3(.044,.724,.457),signal);
    diffuse+=response.g*response.g*8.*warning;
    diffuse+=response.b*response.b*8.*vec3(1.,.404,.088)*uHead;
    if(vLight.x<0.){diffuse=vec3(.076,.169,.187);ao=.86;}
    float occlusion=.12+.88*ao;
    vec3 fill=vec3(.009,.027,.037)*occlusion*(.74+.49*N.y);
    vec3 lit=base*(diffuse*1.04+fill);
    lit+=vec3(.022,.059,.073)*(fr+metal*.26)*(1.29-rough)*(.74+.51*ref.y)*occlusion;
    float z=floor((P.z-1.5)/6.+.5)*6.+1.5;
    vec3 cool=vec3(.73,2.68,3.44);
    vec3 warm=vec3(3.872,1.126,.19);
    vec3 red=vec3(4.78,.187,.044);
    vec3 albedoSave=base;
    base=vec3(0.);
    vec3 spec=lamp(vec3(-.75,4.04,z),cool,.83);
    spec+=lamp(vec3(4.95,3.48,z+.55),warm,1.);
    spec+=lamp(vec3(2.917,2.94,z+2.15),red*uAlarm,.53);
    if(!uFast){
      spec+=lamp(vec3(-.75,4.04,z+6.*sign(P.z-z)),cool,.93);
      spec+=lamp(vec3(-4.95,4.1,z-1.),cool*.61,1.27);
      spec+=lamp(vec3(-2.464,1.17,4.05),vec3(3.21,1.44,.34)*uHead,.71);
      spec+=lamp(vec3(-4.696,1.17,4.05),vec3(3.15,1.37,.329)*uHead,.71);
      spec+=lamp(vec3(.72,5.68,-4.),vec3(3.6,10.8,11.),2.2);
      spec+=lamp(vec3(1.1,8.4,-29.4),vec3(24.,19.,13.),4.);
    }
    float carriage=step(P.x,-1.92)*step(-5.3,P.x)*step(P.z,3.81)*step(-17.,P.z);
    float wagonZ=floor((P.z-.3)/4.+.5)*4.+.3;
    spec+=lamp(vec3(-3.49,2.58,wagonZ),vec3(.85,2.3,2.2)*carriage,1.1);
    base=albedoSave;
    lit+=spec*clamp(diffuse*7.+.08,.06,1.)*occlusion;
    lit*=max(.37,1.+dot(N-normalize(vN),normalize(vec3(.51,.713,.63)))*1.31);
    lit+=lamp(vec3(3.7,2.32,-14.8),vec3(.23,.923,.559)*uPower,1.2);
    lit+=torch();
    float band=1.-smoothstep(.01,.061,abs(P.y-(.96+.019*lay.b)));
    float run=smoothstep(.51,.88,lay.g)*(.43+.47*lay.r);
    lit*=1.-run*.31-wet*.19-band*.27;
    lit+=base*wet*.055;
    #if TYPE==3 || TYPE==4
      vec3 mist=texture2D(uWeather,P.xy*vec2(.77,.23)+P.zy*vec2(.46,.013)).rgb;
      float wetLines=smoothstep(.558,.773,mist.g);
      float beading=1.;
      #if TYPE==4
        if(P.z>3.83&&P.z<3.86){
          // The cab wipers have pushed the film into an arc.
          vec2 v=vec2(.848-abs(P.x+3.58),P.y-1.519);
          float r=length(v)+.004*(mist.x-.5);
          float swept=smoothstep(-.177,-.034,v.x)*(1.-smoothstep(.57,.732,v.x));
          swept*=smoothstep(.473,.494,r)*(1.-smoothstep(.837,.86,r));
          beading=1.-swept*.763;
          lit*=.81+.19*beading;
          lit+=vec3(.018,.076,.086)*swept*(1.-smoothstep(.003,.019,abs(r-.839)));
        }
      #endif
      wetLines*=beading;
      float lightBand=pow(max(0.,dot(ref,normalize(vec3(.5,.73,.58)))),31.);
      lightBand+=pow(max(0.,dot(ref,normalize(vec3(-.84,.26,.46)))),63.);
      lit+=vec3(.021,.102,.121)*(.1+lightBand*1.45+wetLines*.21);
      lit+=vec3(.037,.108,.118)*smoothstep(.06,.84,ref.y)*(.68+mist.g*.56);
      lit+=vec3(.07,.141,.147)*smoothstep(.63,.77,mist.b)*wetLines;
      if(!uFast&&dist<8.7){
        vec2 plane=vec2(abs(vN.x)>.5?P.z:P.x,P.y);
        vec3 drops=condensate(plane,uTime);
        float w=beading*(1.-smoothstep(3.55,8.7,dist));
        lit*=1.-w*drops.g*.24;
        lit+=w*vec3(.137,.249,.286)*(drops.r+.053*drops.b)*(.51+.7*mist.r);
        #if TYPE==3
          alpha=clamp(alpha+w*(.3*drops.g+.11*drops.b),.0,1.);
        #endif
      }
    #endif
    outColor=lit+base*max(0.,vTint.w);
  #endif
  float air=1.-exp(-(.016+.011*exp(-max(.0,P.y-.5)))*dist);
  outColor=mix(outColor,uFog*min(1.,.21+.033*dist),air);
  gl_FragColor=vec4(outColor,alpha);
}
