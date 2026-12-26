import * as T from 'three';
import {Build, PI,H,TAU,random,releaseCache} from './geo.js';
import {makeSigns} from './signs.js';
import {concourse} from './concourse.js';
import {structure} from './pump.js';
import {luggage} from './belongings.js';
import {makeTrain} from './train.js';

const bone=0xe3dfc6,cream=0xc8c9ab,teal=0x147777,aqua=0x3d9390,navy=0x17383f,iron=0x48565a;
const dark=0x142629,red=0xc3401f,verm=0xff5425,yellow=0xefaa26,steel=0xa1afa8;
const rnd=random(1573);

function arch(b,z,d,span,base,rise,thickness,mat,c,count=34){
  // Elliptical barrel with inward-facing soffit and longitudinal reveals.
  const p=[],n=[],u=[],ix=[];
  for(const side of [-1,1]){
    let length=0,px=0,py=0;
    for(let i=0;i<=count;i++){
      const a=i*PI/count,x=-span*Math.cos(a),y=base+rise*Math.sin(a);
      let nx=Math.cos(a)/span,ny=-Math.sin(a)/rise;
      const len=Math.hypot(nx,ny);nx/=len;ny/=len;
      length+=i?Math.hypot(x-px,y-py):0;px=x;py=y;
      p.push(x,y,z+side*d/2);n.push(nx,ny,0);u.push(length,side*d/2);
      if(i>0&&side===1){
        let j=i-1,k=j+count+1;
        ix.push(j,j+1,k,k,j+1,k+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);
  b.add(mat,c,0,0,0,g);
  if(thickness>0){
    for(let i=0;i<count;i++){
      const a=i*PI/count,da=PI/count;
      const pt=k=>[-(span+thickness*.5)*Math.cos(k),base+(rise+thickness*.5)*Math.sin(k),z];
      const a1=pt(a),a2=pt(a+da);
      const sx=a2[0]-a1[0],sy=a2[1]-a1[1];
      b.box(mat,c,(a1[0]+a2[0])/2,(a1[1]+a2[1])/2,z,Math.hypot(sx,sy)+.022,thickness,d,0,[0,0,Math.atan2(sy,sx)]);
    }
  }
}

export function station(view){
  const s=makeSigns(view.palette);
  const b=new Build(view.palette,view.scene,10);
  const start=16.5,end=-23.7,len=start-end,zc=(start+end)*.5;
  // Retaining walls and lower track channel
  b.box('concrete',0x73807c,2.27,-.76,zc,8.04,1.52,len);
  b.box('concrete',0x435055,-4.203,-1.482,zc,4.98,.276,len);
  b.box('mosaic',0x9eaa9f,2.432,.007,zc,7.731,.012,len);
  b.box('paint',yellow,-1.502,.019,zc,.414,.022,len);
  b.box('paint',0xede4ba,-1.115,.02,zc,.106,.02,len);
  b.box('metal',steel,-1.754,-.077,zc,.069,.202,len);
  for(let z=-23;z<16;z+=.58){
    b.box('rubber',0x463e2c,-4.2,-1.271,z,3.138,.103,.279);
    b.box('metal',0x7a6535,-1.5,.034,z,.39,.012,.014);
  }
  for(const x of [-4.39,-2.75])b.box('metal',steel,x,-1.142,zc,.112,.211,len);
  for(let side of [-1,1]){
    const x=side*6.38;
    b.box('tile',bone,x,2.32,zc,.32,5.523,len);
    b.box('mosaic',teal,x-side*.018,.869,zc,.355,2.048,len);
    b.box('tile',navy,x-side*.026,2.078,zc,.365,.412,len);
    b.box('tile',aqua,x-side*.026,2.345,zc,.364,.097,len);
    b.box('concrete',iron,x-side*.048,3.652,zc,.407,.315,len);
    b.box('metal',steel,x-side*.077,1.882,zc,.387,.065,len);
    for(let k=0;k<5;k++){
      const y=3.012+k*.127;
      b.tube(k===2?'paint':'metal',k===2?red:iron,[x-side*.321,y,start],[x-side*.321,y,end],k===2?.067:.039,10);
    }
    for(let z=15.2;z>-23.45;z-=3){
      b.box('metal',iron,x-side*.3,3.27,z,.186,.69,.08);
      b.box('metal',navy,x-side*.409,3.28,z,.055,.759,.067);
    }
    for(let z=12.4;z>-22.5;z-=12){
      b.box('metal',dark,x-side*.234,2.343,z,.151,.795,3.84,.043);
      b.panel(s.station,x-side*.315,2.348,z,3.719,.69,-side*H,.39);
      for(const [m,i] of [[z>0||side<0?s.poster:s.metro,1],[z<0?(side<0?s.metro:s.poster):s.ferry,-1]]){
        if(z>10&&i>0)continue;
        // Fit each frame inside its tile bay, clear of the arch ribs. The
        // lighthouse in the print anticipates the view from the upper hall.
        const narrow=side<0&&i===1&&z>0&&z<1;
        const p=z+(narrow?3.837:4.036)*i,w=narrow?1.052:1.286,h=w*1.5;
        b.box('metal',0x9b9a7d,x-side*.207,1.844,p,.107,h+.19,w+.144,.032);
        b.box('rubber',dark,x-side*.267,1.844,p,.038,h+.134,w+.092);
        b.panel(m,x-side*.288,1.844,p,w,h,-side*H,.072);
      }
    }
  }
  arch(b,zc,len,6.223,3.735,2.474,0,'tile',cream,54);
  for(let z=15.41;z>-23.5;z-=6){
    arch(b,z,.384,6.047,3.68,2.286,.176,'concrete',0x8e9991,24);
    for(const side of [-1,1]){
      arch(b,z+side*.19,.071,5.981,3.68,2.22,.075,'metal',0x61716e,24);
      b.box('concrete',0x88938a,side*6.099,2.001,z,.296,3.47,.423);
      b.box('metal',0x52605f,side*6.038,3.573,z,.31,.342,.545);
    }
    column(b,s,z);
  }
  // Platform girders. Pipe supports, braided conduits and loose looping drops.
  b.box('metal',0x525e5a,3.764,4.349,zc,.159,.729,len);
  for(let i of [-1,1])b.box('metal',0x35494a,3.764,4.349+.36*i,zc,.539,.065,len);
  for(const [x,y,r,c] of [[-4.5,4.62,.112,red],[-4.76,4.614,.084,steel],[-4.996,4.6,.069,iron],[-1.834,4.883,.074,steel],[-1.614,4.888,.089,iron],[3.079,4.329,.119,0xab4021],[2.798,4.329,.081,iron],[2.59,4.329,.088,iron],[4.886,3.978,.112,iron],[5.14,3.978,.093,iron]]){
    b.tube('paint',c,[x,y,start],[x,y,end],r,14);
    for(let z=15.41;z>-23.5;z-=3){
      b.tube('metal',steel,[x,y,z-.052],[x,y,z+.052],r+.017,12);
    }
  }
  for(let z=15.41;z>-23.5;z-=3){
    for(const [x,y,d] of [[-4.73,4.42,.866],[2.891,4.164,.958],[-1.728,4.742,.586],[4.993,3.821,.602]]){
      b.box('metal',iron,x,y,z,d,.066,.089);
      b.box('metal',iron,x,y+.525,z,.056,1.002,.09);
    }
  }
  for(let i=0;i<4;i++){
    b.curve('rubber',0x131f1e,[[-4.39+i*.12,4.485,8.728],[-3.55,3.942-i*.16,6.4],[-2.15,4.31-i*.145,4.77],[-1.7,4.7,3.417]],.015+i*.004,20);
    b.curve('rubber',dark,[[2.87,4.39,4.81],[2.16,4.233-i*.18,3.21],[1.78,4.023-i*.11,2.14],[-1.71,4.8,.51]],.018,24);
    b.curve('rubber',0x151c1b,[[4.81,3.966,5.9],[4.42,2.858-i*.36,4.3],[3.866,3.706,-.36],[3.41,4.422,-1.7]],.015,22);
  }
  for(let z=13.5;z>-22.5;z-=6){
    fixture(b,-.75,4.184,z,3.341,0xc2f6ff,7.25);
    fixture(b,-4.994,4.117,z-1,2.295,0xd2f9f8,4.1);
    fixture(b,4.951,3.544,z+.55,2.526,0xffb655,4.8);
  }
  for(let z of [3.09,-20.76])signpost(b,s,z);
  // Track end walls, old tunnel mouth
  for(const [z,yaw] of [[16.54,PI],[-23.801,0]]){
    b.nest(0,0,z,[0,yaw,0],()=>{
      b.box('concrete',0x54615c,-4.213,5.624,0,5.111,4.911,.192);
      b.box('concrete',0x263337,-4.197,1.764,-1.15,4.936,5.834,.39);
      for(let x of [-5.944,-1.935])b.box('concrete',0x737975,x,1.451,.105,.716,5.494,.874);
      b.box('metal',iron,-3.919,3.702,.208,4.907,.446,.664);
      for(let x of [-5.321,-4.967])b.tube('light',verm,[x,2.998,.62],[x,2.998,.676],.084,18,3.);
      if(yaw===PI){
        b.box('tile',cream,0,2.548,0,13.219,7.853,.21);
        b.panel(s.station,1.051,2.693,.12,3.527,.668,0,.429);
      }else{
        b.box('tile',cream,-1.136,2.378,0,1.523,6.647,.336);
        b.box('tile',cream,4.554,2.738,0,3.466,7.534,.33);
        b.box('mosaic',teal,4.419,1.138,.039,3.175,2.417,.31);
        b.box('concrete',0x76817c,1.266,5.861,0,4.106,3.698,.471);
      }
    });
  }
  // Ventilation grille above the flooded mezzanine. A bent louver and
  // several hanging fixture leads catch the light coming down the shaft.
  b.box('metal',dark,1.302,5.54,-3.51,2.611,.195,2.856);
  b.box('light',0xaafcff,1.302,5.429,-3.51,2.448,.036,2.66,0,null,3.32);
  for(let i=0;i<10;i++)b.box('metal',iron,.254+i*.232,5.338,-3.51,.086,.131,2.688,0,[0,0,i===7?.572:.19]);
  for(const x of [.094,2.451])b.box('metal',iron,x,5.354,-3.51,.118,.19,2.76);
  for(let i=0;i<3;i++){
    b.curve('rubber',0x162526,[[2.81,4.43,-2.92],[2.49,4.106,-2.562+i*.107],[2.176,2.51+i*.242,-2.919],[2.122,2.247+i*.344,-3.381],[2.393,3.499,-4.397],[2.721,4.538,-4.827]],.023,26);
  }
  b.section='car';makeTrain(b,s);
  b.section='deck';floodBarrier(b,s);
  furniture(b,s);
  structure(b,s);
  b.section='stairs';stairwell(b,s);
  b.section='upper';concourse(b,s);
  const staticGroup=b.flush();releaseCache();
  view.registerStatic?.(staticGroup);
  return {signs:s,staticGroup};
}

function column(b,s,z){
  const x=3.764;
  b.box('mosaic',teal,x,1.598,z,.949,3.561,.951,.036);
  b.box('concrete',0x53615e,x,.324,z,1.063,.719,1.072,.056);
  b.box('tile',navy,x,2.379,z,.981,1.043,.986,.029);
  b.box('tile',bone,x,3.191,z,.956,.582,.962,.026);
  b.box('paint',0xe4a734,x,1.781,z,.986,.083,.987,.017);
  for(const y of [1.892,2.932,3.429])b.box('metal',steel,x,y,z,.989,.044,1.001,.017);
  b.box('metal',0x334745,x,3.576,z,1.079,.211,1.099,.041);
  b.box('concrete',0x7e8c84,x,3.795,z,1.346,.316,1.395,.038);
  b.box('metal',iron,x,3.951,z,1.591,.181,1.629,.036);
  for(const dir of [-1,1]){
    b.rail('metal',iron,[x,3.01,z],[x,4.118,z+dir*1.521],.19,.248);
    b.panel(s.six,x,2.374,z+dir*.498,.851,.923,dir===1?0:PI,.11);
    b.panel(s.six,x+dir*.495,2.374,z,.851,.923,dir*H,.121);
    b.tube('metal',iron,[x+dir*.458,.911,z+.463],[x+dir*.458,3.462,z+.463],.029);
    b.tube('metal',iron,[x+dir*.458,.911,z-.463],[x+dir*.458,3.462,z-.463],.029);
  }
  // Emergency beacon and cable.
  b.tube('rubber',0x222222,[3.132,1.499,z+.26],[3.132,3.446,z+.26],.026);
  b.box('metal',0x18272c,3.169,2.94,z+.225,.291,.495,.322,.035);
  b.box('paint',red,3.041,2.94,z+.246,.12,.422,.303,.049);
  b.tube('light',0xff3717,[2.949,2.841,z+.24],[2.949,3.071,z+.24],.086,22,-8.);
  for(let y=2.827;y<3.129;y+=.082)b.ring('metal',iron,2.949,y,z+.24,.099,.008,[H,0,0],14);
  for(const d of [-1,1])b.tube('metal',steel,[2.883,2.797,z+.241+d*.079],[2.883,3.127,z+.241+d*.079],.007,6);
  b.box('metal',iron,3.171,1.39,z,.168,.648,.499,.033);
  b.panel(s.danger,3.081,1.386,z,.342,.424,-H,.092);
  if(Math.abs(z-3.41)<.01||Math.abs(z+14.59)<.01){
    const gx=x-.289;
    b.box('metal',iron,gx,.75,z+.55,.221,1.376,.082,.012);
    b.panel(s.depth,gx,.75,z+.594,.18,1.3,0,.117);
    for(const y of [.087,1.414]){
      b.tube('metal',steel,[gx,y,z+.581],[gx,y,z+.604],.015,6);
    }
  }
}
function fixture(b,x,y,z,l,c,power){
  for(const dir of [-1,1])b.tube('metal',iron,[x,y,z+dir*l*.425],[x,5.981,z+dir*l*.425],.021);
  b.box('metal',0x43504f,x,y+.083,z,.388,.158,l+.167,.022);
  b.box('paint',0x8a9588,x,y+.021,z,.482,.066,l+.09);
  for(const dir of [-1,1]){
    b.box('metal',0x45504d,x+dir*.185,y-.037,z,.027,.124,l+.103);
    b.tube('light',c,[x+dir*.089,y-.046,z-l*.5],[x+dir*.089,y-.046,z+l*.5],.047,10,power);
    for(const j of [-1,1])b.box('metal',iron,x+dir*.09,y-.046,z+j*l*.5,.141,.119,.095);
  }
}
function signpost(b,s,z){
  const x=.998;
  for(let dir of [-1,1]){
    b.tube('metal',0x444e49,[x+dir*1.159,3.483,z],[x+dir*1.159,6.073,z],.034);
    b.box('metal',0x4e5856,x+dir*1.159,3.812,z,.174,.076,.198);
  }
  b.box('metal',0x151f1f,x,3.392,z,3.503,.777,.281,.057);
  b.box('paint',dark,x,3.391,z+.111,3.431,.707,.078,.034);
  b.panel(s.way,x,3.391,z+.153,3.358,.65,0,.841);
  b.panel(s.head,x,3.391,z-.146,3.358,.65,PI,.74);
  b.box('light',0xffca6f,x,3.012,z,3.137,.022,.065,0,null,1.372);
  if(z>0){
    const xx=-1.647;
    b.tube('metal',iron,[xx,3.49,z-.9],[xx,5.946,z-.9],.03);
    b.tube('metal',0x182b2c,[xx,3.313,z-.956],[xx,3.313,z-.712],.398,46);
    b.ring('metal',0x87948d,xx,3.313,z-.705,.353,.022);
    b.panel(s.clock,xx,3.313,z-.695,.691,.691,0,.381);
  }
}

function floodBarrier(b,s){
  const z=-6.818;
  for(let i=0;i<8;i++){
    const x=-1.199+i*.985;
    b.box('metal',0x3e5152,x,1.184,z,.989,2.579,.172);
    for(let j=0;j<5;j++)b.box('metal',0x6e807a,x, .365+j*.449,z,.957,.335,.203,.027);
    b.box('metal',iron,x+.483,1.374,z,.067,2.981,.356);
    b.panel(s.stripe,x,1.818,z+.109,.968,.18,0,.15);
    b.panel(s.stripe,x,1.818,z-.109,.968,.18,PI,.11);
    b.box('paint',red,x,2.543,z,.985,.132,.261);
    for(let k=0;k<5;k++)b.box('metal',iron,x-.392+k*.196,3.235,z,.037,1.525,.039);
  }
  b.box('metal',iron,2.305,3.963,z,7.904,.163,.284);
  b.box('metal',dark,.717,1.273,z+.184,2.803,.881,.097,.027);
  b.panel(s.gate,.717,1.282,z+.237,2.729,.812,0,.148);
  b.panel(s.stripe,.718,2.125,z+.121,2.13,.068,0,.078);
  for(const x of [-1.428,2.921,5.819]){
    b.tube('metal',0x392c28,[x,2.612,z],[x,2.676,z],.154,16);
    b.tube('light',0xff491b,[x,2.677,z],[x,2.869,z],.105,16,-5.);
  }
}

function furniture(b,s){
  // Arrival steps disappear into the water. Handrails make the waterline legible.
  for(const x of [-1.417,2.233]){
    b.curve('paint',yellow,[[x,.145,5.732],[x,.822,5.732],[x,1.051,5.852],[x,1.061,6.143],[x,1.102,8.411],[x,1.489,10.072],[x,1.489,11.75],[x,.572,11.821]],.047,36,10);
    for(let z of [6.4,7.983,10.49]){
      b.tube('metal',steel,[x,.107,z],[x,z<9?1.092:1.491,z],.041);
      b.tube('rubber',dark,[x,.85,z],[x,.958,z],.046);
    }
  }
  for(let i=0;i<3;i++)b.box('concrete',0x838b81,.755,.058*(i+1),9.372+i*.399,3.173,.116*(i+1),.401);
  b.box('mosaic',0x7d8980,.755,.174,12.996,3.173,.348,5.27);
  for(let z of [3.146,-3.432,-15.255,-20.93,11.934]){
    b.nest(5.601,0,z,[0,-H,0],()=>{
      for(const dir of [-1,1]){
        b.box('metal',iron,dir*1.017,.446,0,.105,.841,.619,.022);
        b.tube('metal',steel,[dir*1.181,.373,-.203],[dir*1.181,1.284,-.203],.041);
      }
      for(let i=0;i<4;i++){
        b.box('paint',0x946340,0,.481,-.103+i*.12,2.643,.087,.108,.018);
        b.box('paint',0xab7752,0,.772+i*.128,-.204,2.641,.103,.079,.016,[-.081,0,0]);
      }
    });
  }
  luggage(b,s,5.587,.527,-2.896,-H+.123);
  luggage(b,s,5.556,.523,12.514,-H-.183,true);
  for(const z of [-2.588,-14.584]){
    b.box('paint',yellow,-1.231,1.14,z,.064,2.324,.073);
    const atExit=z<-7;
    b.box('metal',dark,-1.191,2.006,z,.971,.321,.087,.017);
    b.panel(atExit?s.right:s.via,-1.191,2.006,z+.048,.92,.244,0,.562);
  }
  for(let i=0;i<29;i++){
    let x=-1.123+rnd()*6.915,z=rnd()*35-21;
    b.plane('paint',0xa39c81,x,.056,z,.291,.439,[-H,0,rnd()*TAU]);
  }
}
function stairwell(b,s){
  for(const dir of [-1,1]){
    const x=1.212+dir*1.698;
    b.box('tile',bone,x,4.083,-26.938,.206,9.233,6.436);
    b.box('mosaic',teal,x-dir*.037,2.934,-27.058,.182,.647,7.387,0,[.552,0,0]);
    b.tube('paint',yellow,[x-dir*.252,1.057,-23.422],[x-dir*.252,4.967,-30.023],.046,16);
    for(let i=0;i<6;i++)b.tube('metal',iron,[x-dir*.252,i*.735,-23.628-i*1.26],[x-dir*.252,1.164+i*.736,-23.628-i*1.26],.031);
  }
  for(let i=0;i<22;i++){
    const z=-23.802-i*.29,y=.179*(i+1);
    b.box('concrete',0xa7a493,1.212,y-.146,z,3.194,.292,.301);
    b.box('paint',yellow,1.212,y+.001,z+.122,3.191,.026,.052);
  }
  b.box('tile',cream,1.212,4.991,-23.842,3.353,4.284,.235);
  b.box('tile',cream,1.212,7.135,-26.938,3.322,.151,7.481,0,[.48,0,0]);
  for(let i=0;i<4;i++){
    let z=-24.124-i*1.678;
    b.box('metal',iron,1.212,5.362+i*.871,z,3.422,.183,.23);
    b.box('light',0xd2eee2,1.212,5.257+i*.871,z,2.091,.05,.153,0,null,1.664);
  }
  b.box('paint',iron,1.212,2.956,-23.496,3.324,.35,.238);
  b.panel(s.wade,1.212,2.971,-23.375,1.112,.319,0,1.487);

}
