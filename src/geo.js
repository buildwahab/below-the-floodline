import * as T from 'three';
import {Atlas} from './unwrap.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PI=Math.PI, H=PI/2, TAU=PI*2;
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function random(seed=606) {
  return ()=>{seed=seed*1664525+1013904223>>>0;return seed/4294967296;};
}
const Y=V(0,1,0), ident=new T.Quaternion();
const quat=r=>!r?ident:r.isQuaternion?r:new T.Quaternion().setFromEuler(new T.Euler(...r));
const point=arr=>Array.isArray(arr)?V(...arr):arr;
const boxCache=new Map();
function boxGeometry(w,h,d,bevel){
  const key=[w,h,d,bevel].join('|');
  if(boxCache.has(key))return boxCache.get(key);
  const g=bevel?new RoundedBoxGeometry(w,h,d,bevel>.07?2:1,bevel):new T.BoxGeometry(w,h,d);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++){
    let side=Math.floor(i*6/uv.count)>>1;
    uv.setXY(i,uv.getX(i)*(side? w:d),uv.getY(i)*(side===1?d:h));
  }
  boxCache.set(key,g);return g;
}

export class Build {
  constructor(palette,parent,split=0) {
    this.palette=palette; this.group=new T.Group();parent.add(this.group);
    this.batches=new Map();this.section=null;this.split=split;this.atlas=split?new Atlas():null;this.matrix=new T.Matrix4();
  }
  nest(x,y,z,r,fn) {
    const old=this.matrix;
    this.matrix=old.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(quat(r)).setPosition(x,y,z));
    fn(this);
    this.matrix=old;
  }
  add(mat,c,x,y,z,g,r,gain=0,uvRect) {
    const m=this.palette[mat];
    if(!m)throw new Error('Unknown material '+mat);
    const model=new T.Matrix4().makeRotationFromQuaternion(quat(r)).setPosition(x,y,z).premultiply(this.matrix);
    const key=mat+(this.split?':'+Math.floor((model.elements[14]+3)/this.split):'')+(this.section?':'+this.section:'');
    if(!this.batches.has(key))this.batches.set(key,{m,p:[],n:[],u:[],c:[],i:[],l:[]});
    const a=this.batches.get(key);
    this.atlas?.register(a,g,mat,model);
    const off=a.p.length/3;
    const {position,normal,uv}=g.attributes;
    const v=V();
    const cr=(c>>16&255)/255,cg=(c>>8&255)/255,cb=(c&255)/255;
    const [u0,v0,us,vs]=uvRect||[0,0,1,1];
    for(let j=0;j<position.count;j++){
      v.fromBufferAttribute(position,j).applyMatrix4(model);
      a.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,j).transformDirection(model);
      a.n.push(v.x,v.y,v.z);
      a.u.push(u0+us*uv.getX(j),v0+vs*uv.getY(j));
      a.c.push(cr,cg,cb,gain);
    }
    if(g.index){const ix=g.index.array;for(let j=0;j<ix.length;j++)a.i.push(off+ix[j]);}
    else for(let j=0;j<position.count;j++)a.i.push(off+j);
  }
  box(m,c,x,y,z,w,h,d,bevel=0,r=null,gain=0){
    this.add(m,c,x,y,z,boxGeometry(w,h,d,bevel),r,gain);
  }
  plane(m,c,x,y,z,w,h,r=null,gain=0,uvRect){
    this.add(m,c,x,y,z,new T.PlaneGeometry(w,h),r,gain,uvRect||[0,0,w,h]);
  }
  panel(sign,x,y,z,w,h,yaw=0,gain=.15,tilt=0){
    this.plane(sign.mat,0xffffff,x,y,z,w,h,[tilt,yaw,0,'YXZ'],gain,sign.uv);
  }
  tube(m,c,p,q,radius,n=10,gain=0){
    const a=point(p),b=point(q),d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
    const len=d.length();
    if(len<.00001)return;
    const g=new T.CylinderGeometry(radius,radius,len,n);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*radius*TAU,uv.getY(i)*len);
    this.add(m,c,...mid.toArray(),g,new T.Quaternion().setFromUnitVectors(Y,d.normalize()),gain);
  }
  rail(m,c,p,q,w,h=w){
    const a=point(p),b=point(q),d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
    const len=d.length();
    if(len<.00001)return;
    this.box(m,c,...mid.toArray(),w,len,h,0,new T.Quaternion().setFromUnitVectors(Y,d.normalize()));
  }
  curve(m,c,pts,radius,seg=24,n=7,gain=0) {
    const line=new T.CatmullRomCurve3(pts.map(point));
    const g=new T.TubeGeometry(line,seg,radius,n,false);
    const uv=g.attributes.uv,len=line.getLength();
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len,uv.getY(i)*radius*TAU);
    this.add(m,c,0,0,0,g,null,gain);
  }
  ring(m,c,x,y,z,radius,thick,r=null,n=32,gain=0,arc=TAU,sides=8){
    this.add(m,c,x,y,z,new T.TorusGeometry(radius,thick,sides,n,arc),r,gain);
  }
  ellipse(m,c,x,y,z,rx,ry,rz,r=null,n=16,gain=0){
    this.add(m,c,x,y,z,new T.SphereGeometry(1,n,Math.ceil(n*.7)).scale(rx,ry,rz),r,gain);
  }
  // Round-corner panel, with an optional open centre.
  rounded(m,c,x,y,z,w,h,rad,thickness=0,r=null,gain=0){
    const shape=(path,a,b,t)=>{
      a*=.5;b*=.5;t=Math.min(a,b,t);
      path.moveTo(-a+t,-b);path.lineTo(a-t,-b);path.quadraticCurveTo(a,-b,a,-b+t);
      path.lineTo(a,b-t);path.quadraticCurveTo(a,b,a-t,b);path.lineTo(-a+t,b);
      path.quadraticCurveTo(-a,b,-a,b-t);path.lineTo(-a,-b+t);path.quadraticCurveTo(-a,-b,-a+t,-b);
      return path;
    };
    const s=shape(new T.Shape(),w,h,rad);
    if(thickness)s.holes.push(shape(new T.Path(),w-thickness*2,h-thickness*2,Math.max(.002,rad-thickness)));
    this.add(m,c,x,y,z,new T.ShapeGeometry(s,6),r,gain);
  }
  flush(){
    if(this.atlas)this.group.userData.atlas=this.atlas.pack();
    for(const [key,a] of this.batches){
      const g=new T.BufferGeometry();
      for(const [name,arr,size] of [['position',a.p,3],['normal',a.n,3],['uv',a.u,2],['tint',a.c,4]])
        g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
      g.setAttribute('lightuv',new T.Float32BufferAttribute(a.l.length?a.l:new Float32Array(a.p.length/3*2).fill(-1),2));
      g.setIndex(a.i);
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,a.m);
      mesh.name=key;
      if(!key.startsWith('atlas')&&!key.startsWith('window'))mesh.layers.enable(1);
      this.group.add(mesh);
    }
    this.batches.clear();
    return this.group;
  }
}
export function releaseCache(){boxCache.clear();}
