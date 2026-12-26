attribute vec2 lightuv;
varying vec2 vLight;
attribute vec4 tint;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec4 vTint;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  vP=p.xyz;vLight=lightuv;
  vN=mat3(modelMatrix)*normal;
  vUv=uv;
  vTint=tint;
  gl_Position=projectionMatrix*viewMatrix*p;
}
