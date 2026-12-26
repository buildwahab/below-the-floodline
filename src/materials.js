import * as T from 'three';
import tile from '../art/tile.webp';
import tileN from '../art/tile-n.webp';
import mosaic from '../art/mosaic.webp';
import mosaicN from '../art/mosaic-n.webp';
import concrete from '../art/concrete.webp';
import concreteN from '../art/concrete-n.webp';
import paint from '../art/paint.webp';
import paintN from '../art/paint-n.webp';
import weather from '../art/weather.webp';
import waves from '../art/waves.webp';
import irradiance from '../art/irradiance.webp';
import response from '../art/response.webp';
import vert from './surface.vert.glsl';
import frag from './surface.frag.glsl';

export async function maps(renderer){
  const loader=new T.TextureLoader(),data={tile,tileN,mosaic,mosaicN,concrete,concreteN,paint,paintN,weather,waves,irradiance,response};
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
  const software=info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const out={software};
  await Promise.all(Object.entries(data).map(async([k,url])=>{
    const t=await loader.loadAsync(url);
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=software?1:Math.min(4,renderer.capabilities.getMaxAnisotropy());
    if(k==='irradiance'||k==='response'){
      t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.anisotropy=1;
      t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
    }
    out[k]=t;
  }));
  return out;
}
export function makePalette(maps,global){
  const pal={};
  function mat(key,pattern,meters,gain,metal,kind=0,atlas=null){
    const uniforms={
      ...global, uIrradiance:{value:maps.irradiance},uResponse:{value:maps.response},uTex:{value:atlas||maps[pattern]}, uNorm:{value:maps[pattern+'N']},
      uScale:{value:1/meters},uRelief:{value:gain},uMetal:{value:metal},
    };
    pal[key]=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,defines:{TYPE:kind},
      transparent:kind===3,depthWrite:kind!==3,side:kind===3?T.DoubleSide:T.FrontSide,
    });
    return pal[key];
  }
  mat('tile','tile',2,1,0);
  mat('mosaic','mosaic',1.6,1,0);
  mat('concrete','concrete',3.4,.95,0);
  mat('paint','paint',1.6,.75,.1);
  mat('metal','paint',1.2,.48,.78);
  mat('rubber','concrete',.65,.24,.02);
  mat('light','paint',1,0,0,2);
  mat('window','paint',1.4,.38,.84,3);
  mat('glass','paint',1.4,.27,.8,4);
  pal.sign=(name,atlas)=>mat(name,'paint',1,.2,.08,1,atlas);
  return pal;
}
