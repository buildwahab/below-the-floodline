import * as T from 'three';
import {TAU,random} from './geo.js';

const bone='#f8eed9',night='#0a1d27',yellow='#ffb82e',orange='#ff4c22',milk='#ecf3e9',sea='#006e78';
const sans='Arial, Helvetica, sans-serif',mono='"Courier New", monospace';

export function ink(ctx){
  const rect=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function path(c,pts,lw=0){
    ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);
    if(lw){ctx.lineWidth=lw;ctx.strokeStyle=c;ctx.stroke();}
    else{ctx.closePath();ctx.fillStyle=c;ctx.fill();}
  }
  function circle(c,x,y,r,stroke=0){
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(stroke){ctx.strokeStyle=c;ctx.lineWidth=stroke;ctx.stroke();}
    else{ctx.fillStyle=c;ctx.fill();}
  }
  function text(t,c,x,y,h,w=0,weight=700,align='left',font=sans){
    ctx.save();ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';
    ctx.font=weight+' '+h+'px '+font;
    ctx.translate(x,y);
    if(w){const s=w/ctx.measureText(t).width;ctx.scale(s,1);}
    ctx.fillText(t,0,0);
    ctx.restore();
  }
  function arrow(c,x,y,s,angle=0){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);
    path(c,[[-.09,.47],[.09,.47],[.09,-.15],[.325,.085],[.45,-.055],[0,-.505],[-.45,-.055],[-.325,.085],[-.09,-.15]]);
    ctx.restore();
  }
  function mark(c,x,y,s){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    circle(c,0,0,.454,.079);
    path(c,[[-.4,.15],[-.17,-.2],[0,.025],[.17,-.2],[.4,.15]],.082);
    rect(c,-.4,.119,.8,.077);
    ctx.restore();
  }
  return {rect,path,circle,text,arrow,mark};
}

export function makeSigns(palette){
  const size=2048,results={},sheets=[];
  let cx=5,cy=5,row=0,atlas,ctx,mat;
  const next=()=>{
    atlas=document.createElement('canvas');atlas.width=atlas.height=size;
    ctx=atlas.getContext('2d');sheets.push(atlas);
    const texture=new T.CanvasTexture(atlas);texture.anisotropy=4;
    mat='atlas'+sheets.length;palette.sign(mat,texture);
    cx=5;cy=5;row=0;
  };
  function add(id,w,h,bg,fn){
    if(!ctx)next();
    if(cx+w+5>size){cx=5;cy+=row+10;row=0;}
    if(cy+h+5>size)next();
    const op=ink(ctx);
    ctx.save();ctx.translate(cx,cy);
    if(bg)op.rect(bg,-4,-4,w+8,h+8);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    fn(op,w,h,ctx);
    ctx.restore();
    results[id]={mat,uv:[(cx+.5)/size,1-(cy+h-.5)/size,(w-1)/size,(h-1)/size]};
    cx+=w+10;row=Math.max(h,row);
  }
  add('way',1248,256,night,({rect,text,arrow,circle,path})=>{
    rect(yellow,0,0,254,256);
    arrow(night,127,128,184);
    text('Way out',yellow,305,135,155,562,750);
    rect('#8e8c69',925,33,3,190);
    path(bone,[[975,194],[1024,194],[1024,154],[1063,154],[1063,114],[1101,114],[1101,74],[1150,74]],15);
    arrow(bone,1013,85,92,.78);
    text('B',bone,1186,142,83,53,700,'center');
  });
  add('station',1312,240,night,({rect,text,circle,mark})=>{
    rect('#00a8a5',0,0,1312,14);
    circle(orange,120,128,79);
    text('6',night,120,136,138,74,800,'center');
    text('North Quay',milk,237,135,164,858,720);
    mark(milk,1202,128,118);
  });
  add('six',384,406,night,({rect,text,mark})=>{
    rect(orange,0,0,384,19);
    text('06',milk,188,177,271,307,800,'center');
    rect('#98bbb9',31,294,322,4);
    text('NORTH QUAY',milk,191,352,45,308,700,'center');
  });
  add('number',356,135,null,({text})=>text('06 14',milk,178,72,131,333,700,'center'));
  add('logo',240,240,null,({mark})=>mark(bone,120,120,225));
  add('dest',1072,166,'#130e0a',({text,circle,rect},w,h,c)=>{
    text('6',yellow,26,92,145,88,900);
    text('BREAKWATER',yellow,175,92,131,861,700);
    for(let i=0;i<1072;i+=7)rect('#1a0e04',i,0,1.7,166);
    for(let i=0;i<166;i+=7)rect('#1a0e04',0,i,1072,2.1);
  });
  add('transit',878,150,null,({text,mark})=>{
    mark(milk,81,77,134); text('TIDELINE',milk,179,81,124,671,800);
  });
  add('head',746,152,night,({rect,text,circle,arrow})=>{
    circle(orange,81,79,54);text('6',night,82,84,93,56,700,'center');
    text('Breakwater',milk,168,81,85,441);arrow(milk,679,80,82);
  });
  add('stripe',512,90,'#ea9f26',({path})=>{
    for(let i=-1;i<5;i++)path('#1d2222',[[i*128-53,0],[i*128+11,0],[i*128+69,90],[i*128+5,90]]);
  });
  add('gate',860,260,'#eff2dc',({text,rect,arrow,path})=>{
    rect('#c12c19',0,0,860,114);
    text('FLOOD BARRIER',milk,431,62,85,776,800,'center');
    arrow(night,88,188,99,-Math.PI/2);
    text('USE TRAIN TO CROSS',night,171,191,60,646,800);
  });
  add('via',718,189,'#ffc132',({text,arrow})=>{
    arrow(night,90,92,133,-Math.PI/2);
    text('Via train',night,197,100,129,467);
  });
  add('right',718,189,'#ffc132',({text,arrow})=>{
    arrow(night,624,92,133,Math.PI/2);
    text('Pumps',night,37,100,127,454);
  });
  add('wade',430,142,'#0c292f',({text,arrow})=>{
    arrow(yellow,357,70,102);text('EXIT B',yellow,31,78,77,245,800);
  });
  add('pump',720,200,night,({rect,text})=>{
    rect(orange,0,0,101,200);
    text('P',milk,52,101,114,71,700,'center');
    text('PUMP CONTROL',milk,136,75,75,548);
    text('PLATFORM  06    /    MANUAL',yellow,138,151,34,544,700,'left',mono);
  });
  add('danger',320,396,'#eee6c9',({rect,path,text})=>{
    path(night,[[160,18],[302,254],[18,254]]);
    path(yellow,[[160,41],[279,242],[41,242]]);
    path(night,[[164,85],[116,169],[151,164],[128,224],[205,136],[164,141],[196,85]]);
    rect('#a72f17',0,276,320,69);text('DANGER',milk,160,315,67,272,800,'center');
    text('HIGH VOLTAGE',night,160,369,30,262,700,'center');
  });
  add('warning',470,97,'#a72414',({text})=>text('KEEP CLEAR',milk,236,51,73,412,800,'center'));
  add('clock',512,512,null,({circle,text,path},w,h,c)=>{
    circle('#e9e0bf',256,256,254);
    for(let i=0;i<60;i++){
      c.save();c.translate(256,256);c.rotate(i*Math.PI/30);
      path(night,[[0,-228],[0,i%5?-209:-192]],i%5?4:11);
      c.restore();
    }
    for(let i=1;i<=12;i++){
      const a=i*Math.PI/6;
      text(String(i),night,256+Math.sin(a)*158,258-Math.cos(a)*158,45,0,700,'center');
    }
    path(night,[[200,142],[256,256],[434,203]],15);
    path('#ad2915',[[239,214],[326,447]],5);
    circle(night,256,256,15);
  });
  add('poster',512,768,'#ebbb7f',({path,circle,text,rect,mark})=>{
    rect('#f1d8a3',0,0,512,190);
    text('SUNSET',night,26,68,116,461,800);
    text('AT KESTREL BAY',night,29,150,45,456,700);
    circle('#db4c29',355,346,119);
    path('#5f8a85',[[0,446],[0,345],[86,309],[139,331],[191,375],[279,378],[381,428],[512,390],[512,658],[0,671]]);
    rect('#184e54',0,477,512,291);
    for(let i=0;i<11;i++){
      const w=140-(i%4)*24;
      rect('#c79b71',348-w/2+i*2,482+i*12,w,5);
    }
    path(night,[[0,416],[81,379],[157,420],[169,438],[209,444],[261,517],[315,555],[0,620]]);
    path(bone,[[89,426],[111,289],[144,289],[161,426]]);
    rect('#bf4325',87,298,75,19);
    rect(night,98,261,58,37);
    rect(yellow,109,267,36,23);
    path(night,[[90,261],[127,224],[162,261]]);
    path(night,[[0,537],[105,582],[221,621],[381,593],[512,518],[512,768],[0,768]]);
    mark(bone,67,687,76);text('TIDELINE',bone,130,673,60,318);text('SUMMER SERVICE',bone,132,723,24,313);
  });
  add('route',1536,274,'#d9dfca',({rect,text,circle,mark})=>{
    rect(night,0,0,1536,60);text('6   /   BREAKWATER LINE',milk,30,32,38,539);
    text('TIDELINE',milk,1293,34,30,158);
    mark(milk,1490,29,42);
    rect('#d24a20',0,141,1536,11);
    const names=['Anchor','Basin','Mill Hill','Narrows','North Quay','Rook St','Slipway','Crown','Breakwater'];
    names.forEach((s,i)=>{
      let x=98+i*167;
      circle(night,x,147,i===4?22:14);circle(i===4?yellow:milk,x,147,i===4?16:8);
      text(s,night,x,i%2?105:199,26,i===4?140:0,i===4?800:600,'center');
    });
    text('YOU ARE HERE','#bc3318',766,236,23,143,700,'center');
  });
  add('paper',335,468,'#dad1ba',({rect,text})=>{
    const rand=random(552);text('QUAY POST',night,168,45,44,291,900,'center');
    rect(night,15,76,305,4);
    text('NIGHT SERVICE',night,17,112,42,300,800);
    rect('#42525a',15,148,204,120);
    for(let i=0;i<3;i++)for(let j=0;j<30;j++){
      if(i<2&&j<13)continue;
      rect('#586260',16+i*103,147+j*10,64+rand()*31,4);
    }
  });
  for(const [name,word,bg] of [['intake','IN','#44f4dd'],['outfall','OUT',yellow]]){
    add(name,268,122,bg,({arrow,text})=>{
      text(word,night,16,66,79,142,800);arrow(night,210,61,87,Math.PI/2);
    });
  }
  add('shutter',791,288,night,({text,rect})=>{
    rect('#d13c19',0,0,791,117);
    text('EXIT B   /   LOCKED',milk,395,63,81,714,800,'center');
    text('START PUMP 06',yellow,395,204,94,695,800,'center');
  });
  add('pier',1184,197,night,({text,rect,arrow})=>{
    rect(yellow,0,0,195,197);arrow(night,98,99,131);
    text('Pier Walk',milk,244,105,126,624);
    rect('#739a9c',909,31,3,134);
    text('B',yellow,1047,108,155,108,800,'center');
  });
  add('go',128,128,null,({arrow})=>arrow('#53f0b3',64,64,103));
  add('carExit',612,137,night,({text,arrow})=>{
    text('Exit B',yellow,28,75,101,356);arrow(yellow,504,69,94,Math.PI/2);
  });
  add('ticket',288,192,'#e1d3a8',({text,rect,mark})=>{
    rect('#c14e20',0,0,288,52);mark(milk,31,26,37);
    text('PIER WALK',milk,66,28,32,201,700);
    text('KST',night,20,107,82,139,800);
    text('06',night,198,99,48,70,700);
    text('BAGGAGE   /   63412',night,21,165,21,241,700,'left',mono);
  });
  add('ferry',456,684,'#407074',({text,rect,path,circle,mark})=>{
    text('QUAY',milk,29,80,152,391,900);
    text('FERRY',yellow,30,211,135,391,900);
    circle('#ebbb62',138,385,107);
    rect('#305459',0,402,456,282);
    for(let j=0;j<10;j++)rect('#548584',26+(j%3)*19,409+j*14,200-j*7,4);
    const w='#ede5c2';
    rect(w,158,373,202,47);rect(w,209,335,106,41);
    rect(night,232,296,9,45);rect(night,250,308,17,33);
    for(let j=0;j<7;j++)rect(night,170+j*26,381,17,25);
    for(let j=0;j<4;j++)rect(night,219+j*24,342,17,22);
    path('#c8532c',[[76,411],[407,403],[366,467],[128,468]]);
    path(night,[[112,442],[386,437],[365,468],[129,470]]);
    for(let i=0;i<5;i++)path(milk,[[0,449+i*17],[95,462+i*17],[229,456+i*17],[300,464+i*17],[456,444+i*17]],3);
    rect(night,0,550,456,134);
    text('HOURLY SAILINGS',milk,29,589,43,394,800);
    mark(yellow,43,645,36);text('PIER WALK    /    EXIT B',yellow,83,645,25,331,700);
  });
  add('metro',480,720,'#cfd7c8',({path,circle,text,rect,mark})=>{
    rect(night,0,0,480,103);mark(milk,56,51,62);
    text('Route map',milk,117,56,59,319);
    path('#8bc0bc',[[0,340],[130,340],[172,377],[297,377],[395,459],[480,459]],53);
    const lines=[
      ['#a54827',[[0,270],[143,270],[253,380],[253,558],[333,638]]],
      ['#366394',[[119,111],[119,412],[78,453],[78,609],[186,609],[253,541],[480,541]]],
      ['#757023',[[0,488],[287,488],[363,412],[363,130]]],
      ['#af6a27',[[32,144],[196,144],[257,205],[257,308],[480,308]]]
    ];
    const labels=['NORTH QUAY','MILL HILL','ROOK ST','BREAKWATER','BASIN','PIER WALK','EAST','OLD TOWN'];
    for(const [j,[col,pts]] of lines.entries()){
      path(col,pts,10);
      for(let k=1;k<pts.length-1;k++){
        const [x,y]=pts[k];circle(night,x,y,9);circle(milk,x,y,5);
        text(labels[(j*2+k)%labels.length],night,x+13,y-15,12,77,700);
      }
    }
    circle('#ad2d0f',253,380,20,5);
    rect(night,0,648,480,72);text('NORTH QUAY',yellow,30,687,45,278);text('06',milk,381,689,46,62,800);
  });
  add('online',791,288,night,({text,rect})=>{
    rect('#12796e',0,0,791,117);
    text('EXIT B   /   RELEASED',milk,395,63,79,714,800,'center');
    text('STAND CLEAR',yellow,395,204,94,654,800,'center');
  });
  add('pressure',288,288,null,({circle,text,path,rect},w,h,c)=>{
    circle('#f0e7cc',144,144,142);circle('#d4cbb3',144,144,133,4);
    for(let j=0;j<=40;j++){
      const a=-2.32+j*.116;
      c.save();c.translate(144,144);c.rotate(a);
      const ink=j>32?'#b8381d':night;
      path(ink,[[0,-120],[0,j%5?-109:-96]],j%5?2:5);
      c.restore();
      if(j%10===0)text(String(j/5),ink,144+Math.sin(a)*76,144-Math.cos(a)*76,26,0,700,'center');
    }
    text('BAR',night,144,214,27,62,700,'center');
    rect(night,120,231,48,4);
  });
  // A real metric scale. On its 1.3 m plate the 70 cm graduation crosses
  // the starting water level. The red section starts at the 80 cm mark.
  add('depth',108,780,'#f2dfb3',({rect,text,path})=>{
    rect(night,0,0,108,59);text('cm',milk,54,31,34,55,800,'center');
    rect('#bd321f',0,59,12,301);
    rect('#14545b',0,360,12,420);
    for(let cm=10;cm<=130;cm+=2){
      const y=(140-cm)*6;
      const ink=cm>=80?'#a1251a':night;
      const major=cm%10===0;
      rect(ink,12,y-(major?3:1.75),major?38:18,major?6:3.5);
      if(major&&cm<130&&cm>10)text(String(cm),ink,76,y+1,29,cm>=100?43:34,800,'center');
    }
    path('#ca2d16',[[0,347],[19,360],[0,373]]);
  });
  return results;
}
