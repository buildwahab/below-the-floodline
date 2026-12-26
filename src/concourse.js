import {PI,H} from './geo.js';

// The stairwell opens out to an elevated ferry concourse. The low end of the
// glass wall frames the breakwater light seen on the platform travel poster.
export const LANDING=3.95;
const steel=0x9fafa8,iron=0x334849,dark=0x132328,blue=0x145566,
  bone=0xd0d4ba,teal=0x298484,honey=0xe6a632,brass=0xad8751;

export function concourse(b,s){
  const cx=1.21,y=LANDING;
  b.nest(cx,y,-30.12,null,()=>{
    b.box('concrete',0x969d93,0,-.179,-4.996,12.416,.346,10.065);
    b.box('mosaic',0xabb1a4,0,-.005,-4.989,12.208,.017,10.112);
    // Inlaid approach markings and metal thresholds.
    for(const dir of [-1,1]){
      b.box('tile',teal,dir*.971,.007,-4.983,.263,.014,10.066);
      b.box('paint',honey,dir*1.155,.016,-4.986,.044,.014,10.046);
      b.box('tile',blue,dir*3.854,.004,-4.978,.43,.013,10.063);
      b.box('tile',bone,dir*3.888,2.558,.082,4.621,5.727,.241);
      b.box('mosaic',teal,dir*3.909,.83,-.041,4.579,1.732,.086);
      b.box('tile',bone,dir*6.143,2.359,-5.047,.306,5.448,10.361);
      b.box('mosaic',teal,dir*5.982,.802,-5.091,.119,1.63,10.346);
      b.box('tile',blue,dir*5.943,1.744,-5.072,.11,.322,10.337);
      b.box('metal',steel,dir*5.899,1.934,-5.089,.107,.052,10.228);
      b.box('metal',dark,dir*5.898,2.731,-5.542,.135,.751,3.713);
      b.panel(s.station,dir*5.821,2.731,-5.542,3.593,.636,-dir*H,.133);
      b.box('paint',iron,dir*5.811,2.218,-8.955,.181,2.211,1.523);
      b.panel(dir<0?s.ferry:s.poster,dir*5.714,2.218,-8.955,1.352,2.057,-dir*H,.105);
      for(let i=0;i<3;i++){
        const z=-1.097-i*3.419;
        b.box('paint',iron,dir*5.791,2.315,z,.37,4.696,.339);
        b.box('metal',brass,dir*5.631,2.277,z,.146,4.655,.092);
        b.box('concrete',0x78918d,dir*5.782,.371,z,.59,.759,.634);
        b.rail('metal',iron,[dir*5.791,3.362,z],[dir*4.278,4.547,z],.148,.12);
      }
    }
    b.box('paint',honey,0,.016,-.116,3.179,.023,.124);
    b.box('paint',blue,0,.021,-9.239,11.861,.031,.442);
    b.box('metal',brass,0,.043,-9.459,11.917,.018,.033);
    b.box('metal',brass,0,.043,-9.016,11.917,.018,.033);
    // Pale steel-and-glass train shed. Narrow bands of overcast daylight.
    b.box('concrete',0x8a978b,0,4.833,-4.974,12.301,.26,10.56);
    for(const x of [-3.4,-1.33,1.33,3.4]){
      b.box('light',0xcbe4de,x,4.672,-4.891,1.28,.036,9.862,0,null,.817);
      for(const dir of [-1,1])b.box('metal',iron,x+.664*dir,4.594,-4.892,.085,.176,9.926);
    }
    for(let i=0;i<8;i++){
      const z=-.51-i*1.339;
      b.box('metal',iron,0,4.569,z,12.16,.131,.147);
      b.box('metal',0x607570,0,4.487,z,12.158,.043,.204);
    }
    // Ferry-hall name board on a pair of suspension rods.
    for(const x of [-1.39,1.39])b.tube('metal',iron,[x,3.312,-3.089],[x,4.564,-3.089],.038);
    b.box('paint',dark,0,3.049,-3.091,3.855,.72,.234,.044);
    b.panel(s.pier,0,3.05,-2.968,3.721,.605,0,.728);
    b.panel(s.head,0,3.05,-3.215,3.548,.619,PI,.359);
    // Turnstiles in fail-open position. Green arrows lead to the landing.
    for(const dir of [-1,1])for(let j=0;j<3;j++){
      const x=dir*(1.173+1.647*j);
      b.box('metal',iron,x,.509,-2.932,.378,1.018,1.965,.071);
      b.box('metal',steel,x,.606,-2.932,.49,.936,1.901,.099);
      b.box('paint',teal,x,.723,-2.944,.523,.287,1.962,.058);
      b.box('rubber',dark,x,1.066,-2.887,.438,.111,1.774,.05);
      b.box('metal',0x45504d,x,1.134,-2.366,.32,.099,.383,.035,[.147,0,0]);
      b.box('glass',0x4b7679,x,1.185,-2.362,.273,.018,.29,.009,[.147,0,0]);
      b.box('light',0x7effbd,x,1.221,-2.491,.257,.015,.027,0,null,1.97);
      b.rounded('rubber',dark,x,.718,-1.944,.32,.245,.066);
      b.panel(s.go,x,.722,-1.939,.188,.173,0,1.528);
      if(j===0)continue;
      const xb=x-dir*.819;
      b.box('metal',iron,xb,.092,-2.753,1.243,.087,.137);
      b.box('metal',iron,xb,.938,-2.753,1.243,.061,.129);
      b.box('window',0x9bcbb9,xb,.515,-2.753,1.199,.802,.042);
      b.box('paint',red,xb,.617,-2.751,1.201,.096,.066);
    }
    // A row of wooden seats and an unclaimed case.
    for(const side of [-1,1]){
      b.nest(side*5.239,0,-5.883,[0,-side*H,0],()=>{
        for(const d of [-1,1])b.box('metal',iron,d*1.091,.264,0,.1,.528,.751);
        for(let j=0;j<5;j++){
          b.box('paint',0x945331,0,.505,j*.124-.185,2.808,.063,.113,.016);
          b.box('paint',0xb17848,0,.626+j*.117,-.284-j*.021,2.824,.095,.065,.019,[-.175,0,0]);
        }
        for(const dx of [-1.289,0,1.289])b.curve('metal',steel,[[dx,.452,.302],[dx,.689,.293],[dx,.741,.224],[dx,.745,-.233],[dx,.482,-.251]],.028,16);
      });
    }
    // A panoramic, partly open louver wall. The rail remains below eye level.
    for(const d of [-1,1]){
      const x=d*5.92;
      b.box('tile',teal,x,2.316,-9.849,.472,4.713,.448);
      b.box('metal',iron,x*.923,2.274,-9.689,.091,4.638,.24);
    }
    b.box('concrete',0x667e7b,0,.118,-9.863,11.903,.227,.504);
    b.box('metal',iron,0,.236,-9.888,11.904,.092,.576);
    b.box('metal',iron,0,4.207,-9.931,11.894,.547,.248);
    for(const x of [-4.932,-1.817,1.149,4.026]){
      b.box('metal',0x18414a,x,2.198,-9.899,.127,4.255,.185);
      b.box('metal',0x365352,x,.309,-9.912,.253,.188,.303);
      for(let i=0;i<3;i++)b.box('metal',brass,x,1.153+i*1.278,-9.788,.171,.05,.075);
    }
    for(const y of [3.663,3.943])b.box('metal',iron,0,y,-9.941,11.924,.084,.14);
    for(let j=0;j<15;j++)b.box('metal',0x294348,-5.553+j*.783,3.813,-9.945,.046,.289,.069);
    for(const y of [.516,.785,1.069]){
      b.tube('metal',y>1?brass:iron,[-5.87,y,-9.576],[5.87,y,-9.576],y>1?.043:.021,14);
    }
    for(let i=0;i<7;i++)b.tube('metal',iron,[-5.586+i*1.861,.229,-9.576],[-5.586+i*1.861,1.074,-9.576],.027,12);
    // A wall-mounted rescue ring echoes the floating one downstairs.
    b.ring('paint',0xe54a1e,4.336,.835,-9.414,.379,.097,null,38);
    for(let j=0;j<4;j++)b.ring('paint',0xffe1a8,4.336,.835,-9.414,.379,.101,[0,0,j*H+.42],10,.024,.288);
  });
}
const red=0xc4452a;
