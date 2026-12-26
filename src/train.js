import {carriageDetails} from './belongings.js';
import {PI,H} from './geo.js';

const x0=-3.58, front=3.8, end=-17.35;
const red=0xd5331b,lightRed=0xff4b21,ivory=0xffe5b7,rim=0x14262a,deep=0x0c1415;
const steel=0x9ba59b,black=0x1a2221,brass=0xef9e2a,deck=0x435454;

// Local x=0 is the car's centre. The leading cab is at positive z.
export function makeTrain(b,s){
  b.nest(x0,0,0,null,()=>{
    const zc=(front+end)/2,len=front-end;
    b.box('metal',0x333f40,0,-.16,zc,3.17,.46,len,.085);
    b.box('rubber',deck,0,.087,zc,3.12,.079,len);
    b.box('metal',0x747f78,0,2.986,zc,3.17,.39,len,.182);
    b.box('paint',ivory,0,2.776,zc,3.02,.096,len-.13);
    b.box('paint',0x6b827f,0,3.18,zc,2.51,.19,len-.38,.087);
    for(let z=2.3;z>end+1;z-=4.4){
      b.box('metal',0x475150,0,3.317,z,1.72,.26,2.32,.053);
      for(let j=0;j<9;j++)b.box('metal',0x859996,0,3.416,z+.76-j*.193,1.58,.11,.066);
    }
    for(const side of [-1,1]){
      const x=side*1.547;
      const rot=[0,side*H,0];
      b.box('metal',steel,x,2.98,zc,.071,.072,len-.32);
      b.box('paint',red,x,2.752,zc,.095,.313,len-.33);
      b.box('metal',0xd5b6a0,x,2.614,zc,.12,.038,len-.33);
      b.box('rubber',rim,x,.003,zc,.12,.175,len-.41);
      b.box('metal',steel,side*1.455,.132,zc,.19,.023,len-.62);
      for(const [za,zb] of [[3.53,.29],[-1.69,-5.71],[-7.85,-11.93],[-13.93,-17.24]]){
        const z=(za+zb)/2,l=za-zb;
        b.box('paint',red,x,.63,z,.104,1.069,l);
        b.box('paint',ivory,x,2.452,z,.104,.323,l);
        b.box('paint',ivory,x,1.19,z,.108,.203,l);
        b.box('metal',0xafb1a1,x+side*.059,1.065,z,.033,.046,l);
        b.box('paint',ivory,x+side*.052,.905,z,.018,.051,l);
        const endW=(l-2.403)*.5;
        for(const dir of [-1,1]){
          b.box('paint',ivory,x,1.789,z+dir*(l-endW)*.5,.104,1.033,endW);
        }
        for(const k of [-1,1]){
          const off=x+side*k*.058,r=[0,side*k*H,0];
          b.rounded('rubber',black,off,1.788,z,2.574,1.235,.135,.082,r);
          b.rounded('metal',steel,off+side*k*.004,1.788,z,2.544,1.20,.13,.022,r);
        }
        b.rounded('window',0x829da1,x,1.788,z,2.432,1.096,.105,0,rot);
        b.box('metal',steel,x,1.796,z,.073,1.179,.045);
        b.box('metal',steel,x,2.052,z,.043,.027,2.441);
        b.box('rubber',deep,x-side*.077,1.171,z,.108,.058,2.551,.019);
        b.panel(s.transit,x+side*.054,.691,z,.99,.18,side*H,.021);
        // Transverse ribs and the mechanical seam between body panels.
        for(let j=0;j<3;j++)b.box('metal',0x7c332a,x+side*.054,.246+j*.066,z,.016,.021,l);
        for(const d of [-1,1])b.box('metal',0x6b7471,x+side*.052,1.324,z+d*(l/2-.042),.012,2.358,.02);
        if(z<1.84){
          for(let j=0;j<4;j++){
            const p=z+(j-1.5)*.564;
            b.box('paint',j===2?0xda7134:0x26858c,side*1.14,.588,p,.554,.16,.547,.072);
            b.box('paint',j===2?0xd7662b:0x22727d,side*1.347,.863,p,.15,.531,.536,.071,[0,0,-side*.149]);
            b.box('metal',0x4e5b5b,side*1.19,.329,p,.402,.32,.542);
          }
          for(const dir of [-1,1]){
            const p=z+dir*1.183;
            b.curve('metal',steel,[[side*.89,.121,p],[side*.89,1.002,p],[side*.95,1.115,p],[side*1.406,1.115,p]],.024,10);
          }
          b.panel(s.route,x-side*.061,2.471,z,2.05,.295,-side*H,.08);
        }
      }
      for(const z of [-.7,-6.78,-12.93]){
        const open=(side===1&&z!==-6.78);
        for(const dir of [-1,1]){
          b.box('metal',steel,x,1.37,z+dir*.967,.153,2.47,.067);
          b.box('rubber',black,x-side*.051,1.351,z+dir*.915,.08,2.424,.045);
          if(!open){
            const p=z+dir*.478;
            b.box('metal',0xc0c6bc,x,.621,p,.098,1.007,.932);
            b.box('metal',0xb4bdb1,x,2.383,p,.098,.426,.932);
            for(const j of [-1,1])b.box('metal',0xb4bdb1,x,1.637,p+j*.386,.098,1.091,.151);
            b.box('rubber',deep,x,1.312,p-dir*.46,.104,2.344,.053);
            b.rounded('window',0x8ba09f,x,1.64,p,.666,1.128,.093,0,rot);
            for(const k of [-1,1])b.rounded('rubber',black,x+side*k*.054,1.64,p,.734,1.19,.102,.065,[0,side*k*H,0]);
            b.panel(s.warning,x-side*.053,.948,p,.63,.097,-side*H,.009);
          }else{
            b.tube('paint',brass,[x-.061,.147,z+dir*.9],[x-.061,2.554,z+dir*.9],.027);
          }
        }
        if(open){
          b.box('metal',steel,x,2.543,z,.18,.149,1.9);
          b.box('light',0xffbd41,x+.093,2.544,z,.018,.049,1.722,0,null,2.28);
          b.box('paint',brass,x+.04,.154,z,.33,.038,1.86);
        }
        if(side===-1)b.panel(z===-12.93?s.right:s.carExit,x+.071,2.402,z,1.206,.268,H,.26);
      }
      b.tube('metal',steel,[side*.739,2.287,1.478],[side*.739,2.287,-16.615],.024);
      for(let z=1.134;z>-16.4;z-=1.332){
        b.ring('paint',0xefdfaf,side*.739,2.032,z,.092,.018,[0,side*H+.245*Math.sin(z*3.91),0],20);
        b.box('rubber',0x2b3737,side*.739,2.212,z,.019,.19,.055);
        b.box('metal',0x5c716f,side*.739,2.282,z,.086,.068,.093);
      }
    }
    for(let z=.3;z>-17;z-=4){
      b.box('metal',black,0,2.708,z,.457,.086,2.31,.026);
      for(const dx of [-.088,.088])b.box('light',0xb6faff,dx,2.654,z,.103,.041,2.21,.016,null,3.4);
      for(const side of [-1,1])b.tube('metal',steel,[side*.731,2.287,z+1.21],[side*.731,2.724,z+1.21],.024);
    }
    for(const z of [-2.3,-5.19,-8.407,-11.32,-14.53]){
      b.tube('metal',0xc1cfbf,[0,.126,z],[0,2.712,z],.029);
      b.tube('paint',brass,[0,.816,z],[0,1.902,z],.032);
      b.tube('metal',steel,[0,.126,z],[0,.196,z],.089);
    }
    for(const z of [1.57,-17.25]){
      b.box('paint',0x66787a,0,1.344,z,3.025,2.65,.12);
      b.box('metal',0xb6bbac,0,1.274,z,1.18,2.29,.185,.046);
      for(const dir of [-1,1]){
        b.rounded('rubber',rim,0,1.627,z+.095*dir,.85,.992,.11,0,[0,dir===1?0:PI,0]);
        b.rounded('glass',0x788c83,0,1.627,z+.098*dir,.789,.921,.099,0,[0,dir===1?0:PI,0]);
        b.panel(s.warning,0,.944,z+.095*dir,.89,.165,dir===1?0:PI,.02);
      }
    }
    carriageDetails(b,s);
    cab(b,s);
  });
}

function cab(b,s){
  // Enamel body shell, recessed rubber wrap, glazing and stainless trim.
  b.box('paint',red,0,.914,3.552,3.192,1.754,.534,.211);
  b.box('paint',ivory,0,2.306,3.535,3.172,1.456,.559,.221);
  b.box('paint',red,0,2.877,3.497,3.183,.42,.62,.176);
  b.rounded('rubber',0x0b1719,0,2.225,3.822,2.963,1.533,.249);
  b.rounded('metal',0x9eaca2,0,2.225,3.825,2.977,1.547,.251,.018);
  b.rounded('paint',0x192628,0,2.198,3.829,2.855,1.423,.19);
  for(const side of [-1,1]){
    const x=side*.697;
    b.rounded('rubber',0x030809,x,2.055,3.842,1.312,1.033,.131);
    b.rounded('glass',0x5b8886,x,2.055,3.846,1.229,.958,.098);
    b.rounded('metal',0x7f9b99,x,2.055,3.849,1.249,.977,.104,.018);
    b.tube('metal',0x53605b,[side*.829,1.515,3.87],[side*.465,1.965,3.897],.015);
    b.tube('rubber',0x131919,[side*.275,1.762,3.907],[side*.814,2.363,3.907],.024);
    b.tube('metal',steel,[side*.848,1.519,3.843],[side*.848,1.519,3.899],.037);
    b.box('metal',0x544e3e,side*1.559,2.17,3.392,.117,.673,.175,.051);
    b.curve('metal',black,[[1.5*side,1.67,3.623],[1.688*side,1.67,3.774],[1.71*side,2.1,3.77]],.018,7);
    b.box('rubber',deep,side*1.702,2.15,3.74,.165,.315,.09,.041);
  }
  b.rounded('metal',0x424947,0,2.75,3.851,1.977,.325,.058);
  b.panel(s.dest,0,2.749,3.855,1.906,.258,0,2.19);
  b.box('metal',0xc5bfb1,0,1.492,3.846,2.747,.036,.038,.014);
  b.box('paint',0xeb3c1c,0,1.203,3.811,2.891,.514,.061,.029);
  b.box('paint',ivory,0,1.393,3.848,2.918,.049,.018);
  b.box('paint',0xecc9ad,0,.88,3.829,2.869,.046,.019);
  b.panel(s.logo,0,1.174,3.847,.339,.339,0,.112);
  b.panel(s.number,.536,1.164,3.849,.433,.136,0,.066);
  for(const side of [-1,1]){
    const x=side*1.116;
    b.rounded('rubber',rim,x,1.15,3.86,.539,.514,.159);
    b.tube('metal',0xb6ab8c,[x,1.173,3.856],[x,1.173,3.928],.193,36);
    b.tube('rubber',0x171916,[x,1.173,3.93],[x,1.173,3.943],.169,36);
    b.ring('metal',0xf4dfb0,x,1.173,3.942,.156,.013);
    b.tube('light',0xffdd98,[x,1.173,3.945],[x,1.173,3.974],.135,36,110);
    b.ellipse('light',0xffefd6,x,1.173,3.972,.09,.09,.021,null,18,126);
    b.tube('metal',black,[x,2.756,3.851],[x,2.756,3.883],.077,20);
    b.tube('light',0xff3617,[x,2.756,3.885],[x,2.756,3.897],.057,20,3.867);
    b.curve('metal',0xc9c6a6,[[side*1.377,.814,3.76],[side*1.426,.814,3.922],[side*1.426,1.327,3.922],[side*1.377,1.327,3.76]],.018,12);
    b.box('metal',0x343a36,side*1.07,.514,3.82,.849,.39,.308,.042);
    b.box('rubber',0x192323,side*1.07,.507,4.016,.717,.266,.139,.058);
  }
  b.box('metal',0x5b6260,0,.586,3.845,2.716,.192,.109,.039);
  b.box('rubber',black,0,.391,4.03,.836,.451,.582,.057);
  b.box('metal',0x6f7876,0,.418,4.331,.62,.473,.076,.032);
  for(let j=0;j<6;j++){
    b.box('rubber',deep,-.562,.999+j*.058,3.851,.442,.032,.017);
    b.box('metal',0x7c392b,-.562,1.01+j*.058,3.865,.442,.009,.021);
  }
  for(let j=0;j<6;j++)b.box('metal',steel,(j-2.5)*.435,.716,3.853,.052,.05,.029,.009);
}
