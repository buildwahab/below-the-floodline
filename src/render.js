import * as T from 'three';
import {makePalette,maps} from './materials.js';
import waterShader from './water.frag.glsl';
import finishShader from './finish.frag.glsl';
import {V} from './geo.js';
import {inspectionLamp} from './torch.js';
import {leaks} from './effects.js';

const vert=`
  varying vec2 tc;
  void main(){
    tc=position.xy*.5+.5;
    gl_Position=vec4(position.xy,0.,1.);
  }
`;
const glow=`
  varying vec2 tc;
  uniform sampler2D uInput;
  uniform vec2 uOffset;
  uniform float uCut;
  void main(){
    vec2 d=uOffset;
    vec3 c=texture2D(uInput,tc).rgb*4.;
    c+=texture2D(uInput,tc+d*vec2(1.,1.)).rgb;
    c+=texture2D(uInput,tc+d*vec2(-1.,1.)).rgb;
    c+=texture2D(uInput,tc+d*vec2(1.,-1.)).rgb;
    c+=texture2D(uInput,tc-d).rgb;
    c*=.125;
    float b=max(max(c.r,c.g),c.b);
    gl_FragColor=vec4(c*mix(1.,smoothstep(.31,1.47,b),uCut),1.);
  }`;
const uniform=value=>({value});
export async function createRenderer(canvas){
  const gpu=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false,preserveDrawingBuffer:false});
  gpu.autoClear=false;gpu.info.autoReset=false;
  const gl=gpu.getContext(),floatOK=gpu.extensions.has('EXT_color_buffer_float');
  const type=floatOK?T.HalfFloatType:T.UnsignedByteType;
  const scene=new T.Scene();
  const eye=new T.PerspectiveCamera(66,1,.038,74),mirror=eye.clone();
  eye.rotation.order=mirror.rotation.order='YXZ';
  const assets=await maps(gpu);
  // The mirrored camera clips at the waterline in clip space so hidden
  // fragments can take advantage of early depth rejection.
  const clip=new T.Plane(),coeff=new T.Vector4(),corner=new T.Vector4();
  function reflectAt(height){
    mirror.position.copy(eye.position);mirror.position.y=height*2-eye.position.y;
    mirror.rotation.set(-eye.rotation.x,eye.rotation.y,-eye.rotation.z,'YXZ');
    mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(eye.projectionMatrix);
    clip.setComponents(0,1,0,-height+.012).applyMatrix4(mirror.matrixWorldInverse);
    coeff.set(...clip.normal.toArray(),clip.constant);
    corner.set(Math.sign(coeff.x),Math.sign(coeff.y),1,1).applyMatrix4(eye.projectionMatrixInverse);
    const bound=coeff.dot(corner);
    if(bound<=.0001)return false;
    coeff.multiplyScalar(2/bound);
    const e=mirror.projectionMatrix.elements;
    e[2]=coeff.x;e[6]=coeff.y;e[10]=1+coeff.z;e[14]=coeff.w;
    return true;
  }
  const flashlight=new T.PerspectiveCamera(51,1,.046,14.6);
  const shadow=new T.WebGLRenderTarget(512,512,{depthBuffer:true});
  shadow.depthTexture=new T.DepthTexture(512,512,T.UnsignedIntType);
  const lightTarget=V(),forward=V();
  const globals={
    uFast:uniform(false),
    uFlashPosition:uniform(flashlight.position),uFlashMatrix:uniform(new T.Matrix4()),
    uFlashMap:uniform(shadow.depthTexture),uFlashTexel:uniform(1/512),uReflectY:uniform(.69),

    uEye:uniform(eye.position),uAim:uniform(V(0,0,-1)),uWorld:uniform(new T.Matrix3()),
    uWeather:uniform(assets.weather),uWaves:uniform(assets.waves),
    uTime:uniform(0),uWater:uniform(.69),uMirror:uniform(0),uTorch:uniform(0),
    uHead:uniform(1),uAlarm:uniform(1),uPower:uniform(0),uSweep:uniform(0),
    uFog:uniform(V(.028,.087,.099)),uExposure:uniform(.908),
    uRange:uniform(new T.Vector2(eye.near,eye.far)),
    uPixel:uniform(new T.Vector2(1,1)),uFrustum:uniform(new T.Vector2()),
    uWader:uniform(new T.Vector4()),uDrain:uniform(0),
    uLeaks:uniform(leaks.map(([x,,z,r])=>new T.Vector3(x,z,r))),
    uRipples:uniform(Array.from({length:8},()=>new T.Vector4(0,0,-100,0))),
  };
  const arm=inspectionLamp(globals);
  const palette=makePalette(assets,globals);
  const target=(depth=false)=>new T.WebGLRenderTarget(16,16,{type,depthBuffer:depth,stencilBuffer:false});
  const main=target(true),reflect=target(true),composite=target(true),chain=[target(),target(),target(),target()];
  const estuary=target(true);
  globals.uHarborMap=uniform(estuary.texture);
  globals.uHarborVisible=uniform(false);
  let coastline=null;
  function registerHarbor(group,surface,level){coastline={group,surface,level};}
  main.depthTexture=new T.DepthTexture(16,16,T.UnsignedIntType);
  const pass=(frag,values)=>new T.ShaderMaterial({uniforms:{...globals,...values},vertexShader:vert,fragmentShader:frag,depthTest:false,depthWrite:false});
  const water=pass(waterShader,{
    uColor:uniform(main.texture),uDepth:uniform(main.depthTexture),uReflection:uniform(reflect.texture)
  });
  const blur=pass(glow,{uInput:uniform(null),uOffset:uniform(new T.Vector2()),uCut:uniform(0)});
  const finish=pass(finishShader,{
    uColor:uniform(composite.texture),uGlow1:uniform(chain[1].texture),uGlow2:uniform(chain[2].texture),uGlow3:uniform(chain[3].texture)
  });
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const screen=new T.Mesh(triangle,water);
  screen.frustumCulled=false;
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  function post(material,rt){
    screen.material=material;gpu.setRenderTarget(rt);gpu.render(screen,ortho);
  }
  function size(width,height,res=1,refl=.65){
    const w=Math.max(8,Math.round(width*res)),h=Math.max(8,Math.round(height*res));
    gpu.setSize(w,h,false);
    eye.aspect=width/height;
    eye.updateProjectionMatrix();
    globals.uPixel.value.set(1/w,1/h);
    main.setSize(w,h);composite.setSize(w,h);
    globals.uFast.value=refl<.55;
    const shadowSize=refl>.73?768:refl>.55?512:256;
    shadow.setSize(shadowSize,shadowSize);globals.uFlashTexel.value=1/shadowSize;
    reflect.setSize(Math.round(w*refl),Math.round(h*refl));
    estuary.setSize(Math.max(4,Math.round(w*.52)),Math.max(4,Math.round(h*.52)));
    chain.forEach((rt,i)=>rt.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))));
  }
  const depthOnly=new T.ShaderMaterial({
    colorWrite:false,depthWrite:true,
    vertexShader:'void main(){ vec4 p=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:'void main(){ gl_FragColor=vec4(1.); }'
  });
  // The long station needs a tighter test than a bounding sphere. Static
  // world-space boxes also let us cull the landing behind a closed floodgate.
  const pieces=[],frustum=new T.Frustum(),pv=new T.Matrix4();
  function registerStatic(group){
    for(const mesh of group.children){
      mesh.geometry.computeBoundingBox();
      pieces.push({mesh,bounds:mesh.geometry.boundingBox,upper:mesh.name.endsWith(':upper')});
      mesh.frustumCulled=false;
    }
  }
  function visibility(camera){
    pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    for(const {mesh,bounds,upper} of pieces){
      mesh.visible=(!upper||globals.uPower.value>.001||eye.position.z< -23.3)&&frustum.intersectsBox(bounds);
    }
  }
  function world(camera,target){
    visibility(camera);
    gpu.setRenderTarget(target);gpu.clear();
    gpu.render(scene,camera);
  }
  function draw(){
    const g=globals;
    gpu.info.reset();
    eye.updateMatrixWorld(true);
    eye.getWorldDirection(g.uAim.value);
    g.uWorld.value.setFromMatrix4(eye.matrixWorld);
    const f=Math.tan(eye.fov*Math.PI/360);
    g.uFrustum.value.set(f*eye.aspect,f);
    gpu.setClearColor(0x142d35);
    if(g.uTorch.value>.002){
      forward.copy(g.uAim.value);
      // Offset from the eye, converging on the reticle about four metres out.
      flashlight.position.set(.146,-.118,-.106).applyMatrix4(eye.matrixWorld);
      lightTarget.copy(eye.position).addScaledVector(forward,4.12);
      flashlight.lookAt(lightTarget);
      flashlight.updateMatrixWorld();
      g.uFlashMatrix.value.multiplyMatrices(flashlight.projectionMatrix,flashlight.matrixWorldInverse);
      gpu.setRenderTarget(shadow);gpu.clear();
      visibility(flashlight);
      flashlight.layers.set(1);scene.overrideMaterial=depthOnly;gpu.render(scene,flashlight);
      scene.overrideMaterial=null;
    }
    // The harbor water is almost three metres below the wet hall floor.
    // Only render that separate reflection at the landing with a clear view.
    g.uHarborVisible.value=false;
    if(coastline&&coastline.group.visible&&eye.position.z< -28.4&&!g.uFast.value&&
       g.uAim.value.z<.15&&reflectAt(coastline.level)){
      gpu.setRenderTarget(estuary);gpu.clear();
      coastline.surface.visible=false;
      gpu.render(coastline.group,mirror);
      coastline.surface.visible=true;
      g.uHarborVisible.value=true;
    }
    // Change reflecting floors while the risers hide the landing. The water
    // composite eases in the upper puddles as the camera clears floor level.
    const upper=eye.position.z< -27.4&&eye.position.y>3.985;
    const planeHeight=upper?3.957:Math.max(.016,g.uWater.value);
    g.uReflectY.value=planeHeight;
    if(reflectAt(planeHeight)){
      g.uMirror.value=1;world(mirror,reflect);g.uMirror.value=0;
    }
    world(eye,main);
    post(water,composite);
    if(arm.model.visible){gpu.clearDepth();gpu.render(arm.scene,arm.eye);}
    let prev=composite;
    for(let i=0;i<chain.length;i++){
      blur.uniforms.uInput.value=prev.texture;
      blur.uniforms.uOffset.value.set(1.15/prev.width,1.15/prev.height);
      blur.uniforms.uCut.value=i===0?1:0;
      post(blur,chain[i]);prev=chain[i];
    }
    post(finish,null);
  }
  return {gpu,gl,eye,arm,scene,globals,palette,size,draw,floatOK,assets,registerStatic,registerHarbor};
}
