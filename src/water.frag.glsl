// A depth-aware water surface composited against a second, reflected scene.
// The station and carriage sit in the same world on both passes.
varying vec2 tc;
uniform sampler2D uColor,uDepth,uReflection,uWaves,uWeather;
uniform vec3 uEye,uAim,uFog;
uniform vec2 uFrustum,uRange;
uniform mat3 uWorld;
uniform float uReflectY,uWater,uTime,uTorch,uPower,uHead,uAlarm;
uniform vec4 uRipples[8],uWader;
uniform vec3 uLeaks[8];
uniform float uDrain,uSweep;
uniform bool uFast;
uniform vec2 uPixel;
float sat(float x){return clamp(x,0.,1.);}
float linearZ(vec2 uv){
  float d=texture2D(uDepth,uv).r;
  return uRange.x*uRange.y/(uRange.y-d*(uRange.y-uRange.x));
}
vec3 hash3(vec2 p){
  vec3 q=fract(p.xyx*vec3(.123,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.xxy+q.yzz)*q.zyx);
}
vec2 rain(vec2 uv,float t){
  vec3 r=hash3(floor(uv));
  float age=fract(t*.79+r.z*19.);
  vec2 v=fract(uv)-.5-(r.xy-.5)*.38;
  float d=length(v);
  float w=d-age*.336;
  return v/(.01+d)*sin(w*214.)*max(0.,1.-abs(w)*16.)*(1.-age)*(1.-age)*smoothstep(.0,.09,age);
}
vec2 wake(vec2 p,vec4 state){
  float age=uTime-state.z;
  if(age<0.||age>1.82)return vec2(0.);
  vec2 v=p-state.xy;
  float d=length(v);
  float a=d-age*1.28;
  float falloff=max(0.,1.-abs(a)*3.3)*max(0.,1.-age*.55)*step(0.,age);
  return v/(.02+d)*sin(a*33.)*falloff*state.w;
}
vec3 volume(vec3 rd,float dist,vec3 origin,vec3 col,float radius){
  vec3 q=origin-uEye;
  float t=clamp(dot(rd,q),0.,dist);
  vec3 r=q-t*rd;
  float h=dot(r,r)/(radius*radius);
  return col/(1.+h*(1.+.48*h))*sat(t*.68);
}
// The shaft is the closest approach of the view ray to a finite light axis.
// Its angular falloff is softened with simulated damp air inside the vault.
float shaft(vec3 ray,float z,vec3 source,vec3 axis,float len,float nearR,float farR){
  vec3 to=source-uEye;
  float proj=dot(ray,axis);
  float t=clamp((dot(ray,to)-proj*dot(to,axis))/max(.012,1.-proj*proj),0.,z);
  float s=dot(ray*t-to,axis);
  vec3 d=to+axis*s-ray*t;
  float r=mix(nearR,farR,sat(s/len));
  return exp(-dot(d,d)/(r*r))*smoothstep(-.03,.15,s)*(1.-smoothstep(len*.64,len,s))*smoothstep(.04,.36,t);
}
float plume(vec3 ray,float z){
  vec3 v=normalize(vec3(-.32,-1.,.18));
  float f=shaft(ray,z,vec3(1.452,5.38,-3.58),v,5.81,.661,1.214)*.61;
  if(uFast)return f*1.3;
  f+=shaft(ray,z,vec3(2.176,5.38,-3.224),v,5.51,.095,.424)*.79;
  f+=shaft(ray,z,vec3(1.671,5.38,-3.726),v,5.614,.151,.321)*.66;
  f+=shaft(ray,z,vec3(.965,5.38,-3.389),v,5.74,.116,.239)*.54;
  return f;
}
void main(){
  vec3 vr=uWorld*vec3((tc*2.-1.)*uFrustum,-1.);
  vec3 ray=normalize(vr);
  float d=linearZ(tc);
  float dist=d*length(vr);
  vec3 col=texture2D(uColor,tc).rgb;
  float dz=(uEye.y-uWater)/max(.0001,-vr.y);
  if(dz<d && uEye.y>uWater){
    vec3 p=uEye+vr*dz;
    vec2 xz=p.xz;
    dist=length(vr)*dz;
    float t=uTime;
    // Inward current at the pump mouth ends as the floor emerges.
    vec2 intake=xz-vec2(.607,-16.721);
    float inletDist=length(intake);
    float draw=uDrain*(1.-smoothstep(.19,5.5,inletDist));
    vec2 spin=vec2(-intake.y,intake.x)/(inletDist+.04);
    xz+=draw*(intake*.46+spin*.278);
    vec3 a=texture2D(uWaves,xz*vec2(.131,.175)+t*vec2(.017,-.013)).rgb-.5;
    vec3 b=texture2D(uWaves,xz.yx*vec2(.189,-.158)+t*vec2(.014,.019)).rgb-.5;
    vec3 c=texture2D(uWaves,xz*vec2(.492,.624)+t*vec2(-.019,.031)).rgb-.5;
    vec2 slope=(a.xy+b.yx*.83+c.xy*.34)*.127;
    slope+=rain(xz*.91,t)*.068;
    if(!uFast)slope+=rain(xz*1.58+vec2(3.1,2.3),t*.83)*.05;
    float froth=0.;
    for(int i=0;i<8;i++){
      vec2 r=wake(p.xz,uRipples[i]);
      slope+=r*.141;
      froth+=length(r)*.398;
      vec3 leak=uLeaks[i];
      vec2 impact=p.xz-leak.xy;
      if(!uFast&&dot(impact,impact)<.559){
        float len=length(impact),phase=len*57.-t*(17.+leak.z*11.);
        float energy=1.-smoothstep(leak.z,.73,len);
        slope+=impact/(.01+len)*sin(phase)*energy*.073;
        froth+=energy*energy*(.17+.12*sin(phase));
      }
    }
    if(uWader.z>.001){
      vec2 local=p.xz-uEye.xz;
      float len=length(local);
      vec2 dir=local/(len+.001);
      float along=dot(dir,uWader.xy);
      float edge=.534+.46*uWader.z+.097*sin(uWader.w*2.)-.24*along*along;
      float push=len-edge;
      float bow=uWader.z*exp(-abs(push)*3.38)*(.39+.61*smoothstep(-.3,.74,along));
      slope+=dir*cos(push*14.56)*bow*.204;
      froth+=bow*.374;
    }
    if(draw>.001){
      float curl=draw*(1.-smoothstep(.06,2.7,inletDist));
      slope+=(intake/(inletDist+.02)+spin*.33)*sin(inletDist*20.6+t*11.)*curl*.148;
      froth+=curl*curl*.418;
    }
    float thickness=max(.0,d-dz);
    float shore=1.-smoothstep(.01,.3,thickness+(.08*a.z));
    slope*=mix(.48,1.,smoothstep(.0,.16,thickness));
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    float nv=sat(-dot(n,ray));
    vec2 off=vec2(dot(uWorld[0],vec3(slope.x,0.,slope.y)),dot(uWorld[2],vec3(slope.x,0.,slope.y)));
    vec2 mirror=vec2(tc.x,1.-tc.y);
    float strength=.83/(1.+max(.0,dz-2.)*.128);
    vec2 rc=clamp(mirror+vec2(-.38,.95)*off*strength,.002,.998);
    vec3 reflection=texture2D(uReflection,rc).rgb;
    vec2 st=tc-vec2(.15,-.32)*off*min(1.,thickness*3.);
    float zd=linearZ(st);
    if(zd>dz){
      col=texture2D(uColor,st).rgb;
      thickness=zd-dz;
    }
    float fresnel=.123+.851*pow(1.-nv,3.4);
    vec3 trans=exp(-vec3(2.84,1.45,1.31)*thickness);
    vec3 tint=vec3(.003,.026,.031)*(.84+a.z*.39+b.z*.33);
    col=col*trans+tint*(1.-trans);
    col=mix(col,reflection*vec3(.84,.97,.98),fresnel);
    float caustic=pow(sat(1.-abs(a.z+b.z+c.z)*4.3),3.);
    col+=vec3(.014,.042,.037)*caustic*(.2+shore);
    float bubbles=smoothstep(.089,.39,a.z+c.z+b.y+.132);
    col+=vec3(.118,.218,.189)*min(1.,froth)*(.18+bubbles*.82);
    col+=vec3(.1,.133,.113)*shore*(.2+.8*smoothstep(.27,.65,a.z+c.z+.25));
    col+=vec3(.77,.74,.6)*uTorch*pow(sat(dot(ray,uAim)),48.)*(.04+.06*caustic)*sat(5./dist);
    col=mix(col,uFog*.59,1.-exp(-dist*.011));
  }
  else {
    vec3 surface=uEye+vr*d;
    float gap=surface.y-uReflectY;
    if(abs(gap)<.047&&uWater<.145&&ray.y<-.011&&surface.z<16.){
      vec3 m=texture2D(uWeather,surface.xz*.157).rgb;
      vec3 drip=texture2D(uWaves,surface.xz*.42).rgb-.5;
      float puddle=smoothstep(.232,.659,m.r*.76+m.b*.24+drip.z*.165);
      float facing=pow(1.-abs(ray.y),3.);
      float amount=(.122+.65*facing)*puddle*(1.-smoothstep(.019,.047,abs(gap)));
      amount*=uReflectY>2.?smoothstep(.011,.958,uEye.y-uReflectY):smoothstep(-27.4,-26.15,uEye.z);
      vec2 center=vec2(tc.x,1.-tc.y)+drip.xy*vec2(.014,.03);
      vec2 blur=vec2(.003,.0075)*(.45+.9*(1.-puddle));
      vec3 l=texture2D(uReflection,center).rgb*.52;
      l+=.24*(texture2D(uReflection,center+blur).rgb+texture2D(uReflection,center-blur).rgb);
      col=mix(col,l,min(.54,amount));
    }
  }
  vec2 haze=texture2D(uWeather,((uEye+ray*min(10.,dist)).xy+vec2(uTime*.21,uTime*.051))*.136).rg;
  float str=plume(ray,dist);
  col+=vec3(.037,.147,.172)*str*(.694+haze.x*.56);
  float headA=shaft(ray,dist,vec3(-2.464,1.173,3.99),vec3(0.,0.,1.),5.42,.133,.986);
  float headB=shaft(ray,dist,vec3(-4.696,1.173,3.99),vec3(0.,0.,1.),5.12,.136,.839);
  col+=vec3(.174,.066,.009)*(headA+headB)*uHead*(.69+.56*haze.y);
  col+=volume(ray,dist,vec3(-2.464,1.173,3.994),vec3(.344,.127,.023)*uHead,.475);
  col+=volume(ray,dist,vec3(-4.696,1.173,3.994),vec3(.321,.105,.018)*uHead,.492);
  col+=volume(ray,dist,vec3(2.95,2.94,3.65),vec3(.53,.021,.003)*uAlarm,.635);
  if(!uFast&&uEye.z>-.5&&uEye.z<13.){
    vec3 sweep=normalize(vec3(-.524+.713*sin(uSweep),-.417,.486+.731*cos(uSweep)));
    float red=shaft(ray,dist,vec3(2.949,2.94,3.65),sweep,3.65,.083,.682);
    col+=vec3(.149,.017,.003)*red*uAlarm*(.6+.65*haze.y);
  }
  if(uEye.z< -7.&&uEye.z> -24.4){
    vec3 status=mix(vec3(.217,.024,.002)*uAlarm,vec3(.012,.178,.118),uPower);
    col+=volume(ray,dist,vec3(2.767,2.694,-16.93),status,.314);
    col+=volume(ray,dist,vec3(1.214,3.31,-23.04),status*.74,.522);
  }
  col+=volume(ray,dist,vec3(.6,4.64,-4.6),vec3(.029,.108,.123),2.91);
  col+=volume(ray,dist,vec3(1.1,6.2,-28.2),vec3(.117,.103,.072),2.42);
  if(uEye.z< -28.1){
    vec3 lantern=vec3(13.152,11.367,-60.276);
    float a=uTime*.629;
    vec3 beam=normalize(vec3(cos(a),-.038,sin(a)));
    float sweep=shaft(ray,dist,lantern,beam,17.55,.415,1.109);
    float aim=pow(sat(dot(beam,normalize(uEye-lantern))),12.);
    col+=vec3(.244,.145,.041)*sweep*(.381+.618*aim);
    col+=volume(ray,dist,lantern,vec3(.19,.122,.025)*(.58+1.16*aim),1.692);
  }
  col+=vec3(.04,.056,.055)*sat(dist*.17)*uTorch*pow(sat(dot(ray,uAim)),23.);
  gl_FragColor=vec4(col,1.);
}
