varying vec2 tc;
uniform sampler2D uColor,uGlow1,uGlow2,uGlow3;
uniform vec2 uPixel;
uniform float uTime,uExposure;
vec3 shoulder(vec3 x){
  vec3 a=x*(2.51*x+.03);
  vec3 b=x*(2.43*x+.59)+.14;
  return clamp(a/b,0.,1.);
}
float grain(vec2 p){
  return fract(52.9829189*fract(.06711056*p.x+.00583715*p.y));
}
// A luminance edge pass in scene space. Keep emissive lettering and the
// brightest water glints by bounding each reconstruction to its local range.
float intensity(vec3 c){return sqrt(dot(c,vec3(.25,.64,.11)));}
vec3 antialias(vec2 p){
  vec3 m=texture2D(uColor,p).rgb;
  vec3 nw=texture2D(uColor,p+uPixel*vec2(-1.,1.)).rgb;
  vec3 ne=texture2D(uColor,p+uPixel*vec2(1.,1.)).rgb;
  vec3 sw=texture2D(uColor,p+uPixel*vec2(-1.,-1.)).rgb;
  vec3 se=texture2D(uColor,p+uPixel*vec2(1.,-1.)).rgb;
  float a=intensity(nw),b=intensity(ne),c=intensity(sw),d=intensity(se),e=intensity(m);
  float lo=min(e,min(min(a,b),min(c,d)));
  float hi=max(e,max(max(a,b),max(c,d)));
  if(hi-lo<max(.041,hi*.166))return m;
  vec2 tangent=vec2(a+b-c-d,a+c-b-d);
  float edge=max(.008,(a+b+c+d)*.03125);
  tangent=clamp(tangent/(min(abs(tangent.x),abs(tangent.y))+edge),vec2(-5.),vec2(5.))*uPixel;
  vec3 v=(texture2D(uColor,p+tangent*.167).rgb+texture2D(uColor,p-tangent*.167).rgb)*.5;
  vec3 w=.5*v+.25*(texture2D(uColor,p+tangent*.5).rgb+texture2D(uColor,p-tangent*.5).rgb);
  float test=intensity(w);
  return mix(m,(test<lo||test>hi)?v:w,.71);
}
void main(){
  vec2 uv=tc;
  vec2 co=uv-.5;
  vec3 col=antialias(uv);
  vec3 glow=.095*texture2D(uGlow1,uv).rgb+.145*texture2D(uGlow2,uv).rgb+.19*texture2D(uGlow3,uv).rgb;
  col+=glow;
  float edge=dot(co,co);
  col*=max(.46,1.073-edge*1.14);
  col=shoulder(max(vec3(.0),col)*uExposure);
  col=pow(col,vec3(.46));
  col=col*vec3(.98,.995,1.)+vec3(.008,.014,.02);
  col+=(grain(gl_FragCoord.xy+vec2(49.*fract(uTime),0.))-.5)*.019;
  gl_FragColor=vec4(col,1.);
}
