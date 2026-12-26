// Match the offline irradiance atlas to the procedurally authored station.
// Unwrap primitive surfaces before batching so static illumination needs just
// two UV floats per vertex. Each chart is surrounded by two texels of gutter.
export const ATLAS_W=4096,ATLAS_H=3072;
export class Atlas {
  constructor(){this.charts=[];}
  register(mesh,geo,mat,model){
    const uv=geo.attributes.uv, n=uv.count;
    const start=mesh.l.length;
    if(mat==='light'||mat==='window'){
      for(let j=0;j<n;j++)mesh.l.push(-1,-1);
      return;
    }
    const p=geo.parameters||{}, type=geo.type;
    let factor=1;
    const [x,y,z]=model.elements.slice(12,15);
    if(mat==='metal'||mat==='rubber')factor=.74;
    if(mat.startsWith('atlas'))factor=.86;
    if(z>10.5||z< -24.4||x< -5.3||y>4.22)factor*=.71;
    if(y<.15)factor*=.8;
    let scale=31*factor;
    const add=(offset,count,physicalU=0,physicalV=0)=>{
      let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity;
      for(let i=offset;i<offset+count;i++){
        const u=uv.getX(i),v=uv.getY(i);
        if(u<u0)u0=u;if(v<v0)v0=v;if(u>u1)u1=u;if(v>v1)v1=v;
      }
      const du=Math.max(.00001,u1-u0),dv=Math.max(.00001,v1-v0);
      const w=Math.max(2,Math.ceil(scale*(physicalU||du))+1);
      const h=Math.max(2,Math.ceil(scale*(physicalV||dv))+1);
      const flip=h>w;
      const length=mesh.l.length;
      for(let i=offset;i<offset+count;i++){
        const u=(uv.getX(i)-u0)/du*(w-1),v=(uv.getY(i)-v0)/dv*(h-1);
        mesh.l.push(flip?v:u,flip?u:v);
      }
      this.charts.push({mesh,length,count,w:(flip?h:w)+4,h:(flip?w:h)+4});
    };
    if(type==='BoxGeometry'||type==='RoundedBoxGeometry'){
      for(let face=0;face<6;face++)add(face*n/6,n/6);
    }else if(type==='CylinderGeometry'){
      const k=p.radialSegments,cap=2*k+1,diameter=p.radiusTop*2;
      const side=n-2*cap;
      add(0,side);add(side,cap,diameter,diameter);add(side+cap,cap,diameter,diameter);
    }else if(type==='PlaneGeometry')add(0,n,p.width,p.height);
    else if(type==='TorusGeometry')add(0,n,p.arc*p.radius,p.tube*6.283185);
    else if(type==='SphereGeometry'){
      geo.computeBoundingSphere();const r=geo.boundingSphere.radius;
      add(0,n,r*6.28318,r*3.14159);
    }else add(0,n);
    if(mesh.l.length-start!==n*2)throw new Error('UV count mismatch');
  }
  pack(){
    this.charts.sort((a,b)=>b.h-a.h||b.w-a.w);
    const rows=[];
    let height=0,area=0;
    for(const {mesh,length,count,w,h} of this.charts){
      let row=rows.find(r=>r.x+w<=ATLAS_W);
      if(!row){
        row={x:0,y:height};rows.push(row);height+=h;
      }
      for(let i=length;i<length+count*2;i+=2){
        mesh.l[i]=(mesh.l[i]+row.x+2.5)/ATLAS_W;
        mesh.l[i+1]=(mesh.l[i+1]+row.y+2.5)/ATLAS_H;
      }
      area+=w*h;
      row.x+=w;
    }
    if(height>ATLAS_H)throw new Error('Irradiance atlas overflow, height '+height);
    return {height,area,count:this.charts.length};
  }
}
