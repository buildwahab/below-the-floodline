// Personal effects left above the deepest water. All dimensions in metres.
import {H,PI} from './geo.js';

export function luggage(b,s,x,y,z,yaw=0,deep=false){
  const skin=deep?0x4f7066:0xe39936,band=deep?0x2e3536:0x783e29;
  const steel=0xa59260;
  b.nest(x,y,z,[0,yaw,.018,'YXZ'],()=>{
    b.box('paint',skin,0,.256,0,.702,.492,.264,.064);
    b.box('rubber',band,0,.258,.046,.713,.501,.043,.021);
    for(const k of [-1,1]){
      const px=k*.227;
      b.box('rubber',band,px,.26,0,.054,.493,.278,.016);
      b.box('metal',steel,px,.344,.143,.077,.063,.012,.005);
      b.box('rubber',band,px,.342,.153,.05,.04,.009);
      for(let j=0;j<4;j++){
        b.tube('metal',steel,[px,.176+j*.033,.137],[px,.176+j*.033,.143],.005,7);
      }
      for(const top of [-1,1]){
        b.box('rubber',band,k*.303,.255+top*.196,.005,.103,.098,.269,.033);
        b.tube('metal',steel,[k*.309,.261+top*.191,.136],[k*.309,.261+top*.191,.144],.012,9);
      }
      b.box('metal',steel,k*.091,.502,0,.048,.025,.059,.005);
    }
    b.curve('rubber',band,[[-.092,.508,0],[-.077,.568,.002],[0,.574,.003],[.077,.568,.002],[.092,.508,0]],.016,14,8);
    b.box('paint',0xead9aa,.03,.271,.137,.19,.144,.013,.005,[0,0,-.22]);
    b.panel(s.ticket,.03,.271,.145,.189,.143,0,.097);
    b.curve('rubber',0x6b5035,[[-.09,.538,.001],[-.108,.542,.062],[-.146,.491,.141],[-.136,.448,.162]],.004,9,5);
    b.box('paint',0xf1ebd4,-.135,.406,.166,.051,.106,.009,.004,[0,0,.098],.14);
    for(let j=0;j<5;j++)b.box('rubber',0x403c36,-.151+j*.007,.4,.171,.003,.058,.003);
  });
}
export function carriageDetails(b,s){
  luggage(b,s,-1.053,.663,-3.853,H-.117);
  luggage(b,s,1.072,.66,-9.791,-H+.187,true);
  // An umbrella caught in the far seat rail, brass ferrule at the low end.
  b.nest(-1.028,.821,-10.808,[-.198,.134,-.381],()=>{
    b.tube('metal',0xb7b69c,[0,-.186,0],[0,.436,0],.011,8);
    b.curve('rubber',0x54382d,[[0,.403,0],[0,.467,0],[.03,.488,0],[.065,.47,0],[.061,.426,0]],.014,12,7);
    for(let i=0;i<7;i++){
      let t=i*PI*2/7;
      b.ellipse('paint',i%2?0xbb4232:0x942e24,Math.sin(t)*.04,.039,Math.cos(t)*.04,.04,.305,.038,[0,t,.083],11);
    }
    b.tube('rubber',0x482227,[0,.173,0],[0,.196,0],.083,14);
  });
  for(const z of [-2.14,-8.174,-15.156]){
    b.box('metal',0x283838,-1.448,1.75,z,.079,.34,.176,.021);
    b.box('paint',0xdb4126,-1.404,1.756,z,.031,.289,.159,.012);
    b.tube('metal',0xd9d4a3,[-1.388,1.742,z],[-1.36,1.742,z],.057,12);
    b.tube('light',0xff6227,[-1.359,1.742,z],[-1.344,1.742,z],.036,12,1.257);
  }
}
