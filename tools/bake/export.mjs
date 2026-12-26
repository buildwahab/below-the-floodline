import * as T from 'three';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {station} from '../../src/station.js';
import {ATLAS_W,ATLAS_H} from '../../src/unwrap.js';
import {lights} from './lights.mjs';
const dir=process.argv[2]||'bake-work';
mkdirSync(dir,{recursive:true});
// Signs supply geometry only. The atlas lettering is drawn in the browser.
const ctx=new Proxy({measureText:()=>({width:1})},{get:(t,k)=>t[k]||(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const dummy=new T.MeshBasicMaterial();
const scene=new T.Scene(),palette=new Proxy({sign(){}},{get:(t,k)=>t[k]||dummy});
const {staticGroup}=station({scene,palette});
console.log('Layout',staticGroup.userData.atlas);
let count=0,tri=0;
for(const m of staticGroup.children){count+=m.geometry.attributes.position.count;tri+=m.geometry.index.count/3;}
const data=new ArrayBuffer(16+44*count+16*tri);
const f=new Float32Array(data),u=new Uint32Array(data);
u.set([ATLAS_W,ATLAS_H,count,tri],0);
let v=0,k=4+count*11;
for(const m of staticGroup.children){
  const {position,normal,tint,lightuv}=m.geometry.attributes;
  const key=m.name.split(':')[0];
  const flags=(key==='window'||key==='light')?2:key.startsWith('atlas')?1:0;
  const ix=m.geometry.index.array;
  for(let j=0;j<ix.length;j+=3)u.set([ix[j]+v,ix[j+1]+v,ix[j+2]+v,flags],k),k+=4;
  for(let j=0;j<position.count;j++,v++){
    let i=4+v*11;
    f.set([position.getX(j),position.getY(j),position.getZ(j),normal.getX(j),normal.getY(j),normal.getZ(j),lightuv.getX(j),lightuv.getY(j),
      tint.getX(j)**2,tint.getY(j)**2,tint.getZ(j)**2],i);
  }
}
console.log('Vertices',count,'triangles',tri,'lights',lights.length);
writeFileSync(join(dir,'station.bin'),new Uint8Array(data));
writeFileSync(join(dir,'lights.txt'),lights.map(l=>l.join(' ')).join('\n'));
