import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Build,H,PI,TAU,random} from './geo.js';
import {deck,ease} from './game.js';

const rnd=random(7135);
export const leaks=[
  [2.429,4.411,1.134,.06,44],[1.135,5.371,-3.315,.214,128],
  [-1.34,4.513,4.083,.061,47],[4.795,3.591,5.521,.03,30],
  [-3.159,2.702,-4.388,.053,31],[2.593,4.23,-13.303,.144,78],
  [4.693,3.61,-19.34,.063,44],[.431,4.018,12.74,.157,75]
];
export function effects(view,s){
  const things=[],source=new T.Group();
  function float(x,z,phase,thickness,fn){
    const b=new Build(view.palette,source);fn(b);const g=b.flush();
    g.position.set(x,.715,z);
    things.push({g,x,z,phase,thickness,ground:deck(x,z),settled:null});
  }
  float(1.321,5.81,.7,.091,b=>{
    // Rubber life ring with high-visibility tape and a short grab line.
    b.ring('paint',0xff5513,0,0,0,.362,.089,[H,0,0],80,.063,TAU,16);
    for(let j=0;j<4;j++){
      const a=(j+.073)*H;
      b.ring('paint',0xffedc5,0,0,0,.362,.092,[H,0,a],10,.142,.282,16);
      const pts=[];
      for(let k=0;k<=6;k++){
        const u=a+.091+H*k/6,rad=.434+.076*Math.sin(k*PI/6);
        pts.push([rad*Math.cos(u),.015-.026*Math.sin(k*PI/6),rad*Math.sin(u)]);
      }
      b.curve('paint',0xd7bc87,pts,.012,13,6);
    }
  });
  for(const [x,z] of [[.03,6.017],[.874,4.416],[3.45,5.691],[-3.21,-7.519],[-.713,-1.41],[2.116,-16.544],[1.812,-11.21],[4.115,-8.614],[-3.819,-11.327]]){
    float(x,z,TAU*rnd(),.001,b=>{
      const w=.221+rnd()*.112;
      b.panel(s.paper,0,.009,0,w,w*1.4,rnd()*TAU,.106,-H);
    });
  }
  // Bits of cork, ticket stubs and the occasional loose plastic bottle.
  for(let i=0;i<31;i++){
    let x=-1.121+rnd()*6.827,z=8.34-rnd()*30.047;
    if(i<7){x=-.944+rnd()*3.744;z=2.407+rnd()*4.95;}
    if(i===8)x=2.81; // Keep the loose bottle clear of the floating grab line.
    float(x,z,rnd()*TAU,i%7===1?.031:.012,b=>{
      if(i%7===1){
        b.nest(0,.015,0,[0,rnd()*TAU,0],()=>{
          b.tube('metal',0xb9d4c4,[-.115,0,0],[.115,0,0],.041,10);
          b.tube('paint',0x33a295,[-.031,0,0],[.051,0,0],.043,10);
          b.tube('paint',0xd65817,[.115,0,0],[.162,0,0],.024,10);
        });
      }else b.box('paint',[0xd2ac73,0x8f7452,0xcc7b32][i%3],0,0,0,.05+rnd()*.081,.018,.049,0,[0,rnd()*TAU,0],.058);
    });
  }
  // Group the drifting fragments by surface. Each item keeps an independent
  // buoyancy transform. The few moving vertices are updated in contiguous
  // arrays, avoiding repeated draw calls on the mirror and shadow passes.
  const groups=new Map();
  for(const {g} of things){
    for(const mesh of g.children){
      if(!groups.has(mesh.material))groups.set(mesh.material,[]);
      groups.get(mesh.material).push({g,geometry:mesh.geometry,layers:mesh.layers});
    }
  }
  const batches=[];
  for(const [material,items] of groups){
    const geo=mergeGeometries(items.map(i=>i.geometry));
    const {position,normal}=geo.attributes;
    position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
    const mesh=new T.Mesh(geo,material);
    mesh.layers.mask=items[0].layers.mask;
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,.47,-7),18);
    batches.push({items,position,normal});
    view.scene.add(mesh);
  }
  function moveFragments(){
    for(const {items,position,normal} of batches){
      const pp=position.array,nn=normal.array;
      let off=0;
      for(const {g,geometry} of items){
        const e=g.matrix.elements,p=geometry.attributes.position.array,n=geometry.attributes.normal.array;
        for(let j=0;j<p.length;j+=3){
          const x=p[j],y=p[j+1],z=p[j+2],nx=n[j],ny=n[j+1],nz=n[j+2];
          pp[off]=e[0]*x+e[4]*y+e[8]*z+e[12];
          pp[off+1]=e[1]*x+e[5]*y+e[9]*z+e[13];
          pp[off+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
          nn[off]=e[0]*nx+e[4]*ny+e[8]*nz;
          nn[off+1]=e[1]*nx+e[5]*ny+e[9]*nz;
          nn[off+2]=e[2]*nx+e[6]*ny+e[10]*nz;
          off+=3;
        }
      }
      position.needsUpdate=true;normal.needsUpdate=true;
    }
  }
  const pos=[],attr=[];
  for(const [x,y,z,r,n] of leaks){
    for(let i=0;i<n;i++){
      const a=rnd()*TAU,d=rnd()**.69*r;
      const size=.012+rnd()*.047;
      for(let v=0;v<2;v++){
        pos.push(x+Math.cos(a)*d,y,z+Math.sin(a)*d);
        attr.push(i/n*17.61%1,size,v,rnd());
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('drop',new T.Float32BufferAttribute(attr,4));
  const spray=new T.LineSegments(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:view.globals,
    vertexShader:`
      attribute vec4 drop;
      uniform float uTime,uWater;
      varying float vPower;
      void main(){
        float h=max(.1,position.y-uWater);
        float age=fract(drop.x+uTime*inversesqrt(.204*h));
        vec3 p=position;
        p.y-=h*age*age;
        p.y+=drop.y*drop.z*(.6+age*2.1);
        p.x+=.032*sin(age*4.+drop.x*83.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        vPower=drop.z*age*(.37+.57*drop.w)*min(1.,3.81/gl_Position.w);
      }
    `,
    fragmentShader:`
      varying float vPower;
      uniform float uMirror;
      void main(){
        gl_FragColor=vec4(.45,.83,.84,vPower*(.462-.35*uMirror));
      }`,
  }));
  spray.frustumCulled=false;
  view.scene.add(spray);
  // Ballistic splash beads originate where the falling stream meets the
  // moving surface. World-space depth keeps them behind railings and seats.
  const impacts=[],phases=[];
  for(const [x,,z,r,n] of leaks){
    for(let i=0;i<Math.ceil(n*.8);i++){
      const a=rnd()*TAU,rr=r*rnd();
      impacts.push(x+rr*Math.cos(a),0,z+rr*Math.sin(a));
      phases.push(rnd(),rnd()*TAU,rnd(),rnd());
    }
  }
  const splashGeo=new T.BufferGeometry();
  splashGeo.setAttribute('position',new T.Float32BufferAttribute(impacts,3));
  splashGeo.setAttribute('burst',new T.Float32BufferAttribute(phases,4));
  const splashes=new T.Points(splashGeo,new T.ShaderMaterial({
    uniforms:view.globals,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 burst;
      uniform float uTime,uWater;
      uniform vec2 uPixel;
      varying float vFade;
      void main(){
        float life=.093+.187*burst.z;
        float a=fract(uTime/life+burst.x);
        float t=a*life;
        float angle=burst.y+11.05*floor(uTime/life+burst.x);
        vec3 p=position;
        p.xz+=vec2(cos(angle),sin(angle))*t*(.326+.486*burst.w);
        p.y=max(.029,uWater)+4.905*t*(life-t);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        float size=.0041+.0078*burst.w;
        gl_PointSize=clamp(size/(uPixel.y*max(.38,gl_Position.w)),.74,5.5);
        vFade=(1.-a*.456)*(.073+.378*burst.w)*clamp(5./gl_Position.w,0.,1.);
      }`,
    fragmentShader:`
      varying float vFade;
      void main(){
        float glow=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.636,.884,.884,vFade*glow);
      }`
  }));
  view.scene.add(splashes);
  const dust=[],specs=[];
  for(let j=0;j<968;j++){
    dust.push(rnd()*11.72-5.844,rnd()*3.756+.516,rnd()*37.28-23.122);
    specs.push(rnd(),rnd(),rnd());
  }
  const moteGeo=new T.BufferGeometry();
  moteGeo.setAttribute('position',new T.Float32BufferAttribute(dust,3));
  moteGeo.setAttribute('spec',new T.Float32BufferAttribute(specs,3));
  const motes=new T.Points(moteGeo,new T.ShaderMaterial({
    uniforms:view.globals,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 spec;
    uniform float uTime,uWater,uTorch;
    uniform vec3 uAim,uEye;
    varying float fade;
    void main(){
      vec3 p=position+vec3(.129*sin(.28*uTime+spec.y*83.),.184*cos(.329*uTime+spec.x*43.),.225*sin(.36*uTime+spec.z*73.));
      vec3 toEye=uEye-p;
      float d=length(toEye);
      float cone=smoothstep(.962,.997,dot(normalize(-toEye),uAim))*uTorch;
      fade=(.055+.327*cone)*(.68+.54*sin(spec.y*89.+uTime))*(1.-smoothstep(3.,9.,d))*smoothstep(.38,1.42,d)*step(uWater,p.y);
      gl_PointSize=clamp((2.+5.*spec.z)/d,.78,4.12);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying float fade;
    void main(){float f=1.-smoothstep(.06,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.641,.898,.784,f*fade);}`
  }));
  view.scene.add(motes);
  return function animate(t,water,ripples){
    for(const item of things){
      const {g,x,z,phase,thickness,ground}=item;
      const depth=water-ground;
      const buoyant=ease((depth-thickness+.019)/.091);
      if(buoyant>0)item.settled=null;
      else if(item.settled===null)item.settled=t;
      const s=(item.settled??t)*.859+phase;
      let dx=.054*Math.sin(s),dz=.068*Math.cos(s*.57),crest=0;
      // Each footfall pushes light items away from the crest and lifts them
      // briefly. A full life ring responds less than a ticket or bottle.
      if(buoyant>0)for(const [sx,sz,born,power] of ripples){
        const age=t-born;
        if(age<0||age>1.55)continue;
        const X=x-sx,Z=z-sz,dist=Math.hypot(X,Z);
        const edge=dist-age*1.28;
        if(Math.abs(edge)>.435)continue;
        const impulse=ease(1-Math.abs(edge)/.435)*power*(1-age/1.55)*buoyant/(1+thickness*11);
        dx+=X*impulse*.157/(dist+.031);dz+=Z*impulse*.157/(dist+.031);
        crest+=Math.sin(edge*16.1)*impulse;
      }
      const height=water+.011+.009*Math.sin(s*1.78)+.026*crest;
      g.position.set(x+dx,Math.max(ground+thickness,height),z+dz);
      g.rotation.set((.024*Math.sin(s*1.17)+crest*.091)*buoyant,phase+.158*Math.sin(s*.61),(.031*Math.cos(s)-crest*.057)*buoyant);
      g.updateMatrix();
    }
    moveFragments();
  };
}
