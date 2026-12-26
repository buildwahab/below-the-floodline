// Limit physical pixels independently of the CSS viewport. Sustained pressure
// drops resolution quickly. Raising it requires a longer window of spare time.
export function budget(mode,width,height,dpr,ratio=1,mobile=false,software=false){
  const slow=software&&mode==='auto';
  const cap={auto:slow?4e5:mobile?1.12e6:2.2e6,low:5.6e5,medium:1.46e6,high:3.72e6}[mode]||2.2e6;
  const area=Math.max(1,width*height);
  const wanted=Math.min(dpr||1,Math.sqrt(cap/area))*ratio;
  const scale=Math.min(dpr||1,Math.max(Math.sqrt(1.6e5/area),wanted));
  const fast=mode==='low'||ratio<.72||slow;
  return {scale,reflection:fast?.456:mode==='high'?.95:.681};
}
export class Resolution{
  constructor(){this.reset();}
  reset(){this.ratio=1;this.clear();}
  clear(){this.time=0;this.count=0;this.late=0;}
  observe(delta){
    if(!Number.isFinite(delta)||delta<=0||delta>15)return false;
    this.time+=Math.min(delta,.167);
    this.late+=+(delta>.094);
    const n=++this.count,avg=this.time/n;
    if(n<4)return false;
    if(this.late<3&&n<(avg>.059?11:avg>.032?39:111))return false;
    let next=this.ratio;
    if(avg>.036){
      next=Math.max(.46,next*(avg>.1?.62:avg>.059?.739:.865));
    }else if(avg<.0183&&n>99){
      next=Math.min(1,next*1.067);
    }
    this.clear();
    if(Math.abs(next-this.ratio)<.001)return false;
    this.ratio=next;
    return true;
  }
}
