"""All surface maps in this project are generated here, from blank arrays.
Uses numpy, scipy and Pillow. No internet access or input imagery.
"""
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from PIL import Image
OUT=Path(__file__).resolve().parents[1]/'art'
OUT.mkdir(exist_ok=True)
rng=np.random.default_rng(73563)
N=1024
def grid():
    y,x=np.mgrid[0:N,0:N]
    return (x+0.5)/N,(y+0.5)/N
X,Y=grid()
def noise(k,v=None):
    return nd.zoom(rng.standard_normal((v or k,k)).astype('f'),(N/(v or k),N/k),order=3,mode='grid-wrap',grid_mode=True)
def sat(v): return np.clip(v,0,1)
def fBm(k,n=5,atten=.65,yf=1):
    return sum(noise(int(k*2**i),int(k*yf*2**i))*atten**i for i in range(n))
def save(name,col,h,rough,strength=1):
    def png(ar):return Image.fromarray((sat(ar)*255+.5).astype('uint8'))
    dx=(np.roll(h,1,1)-np.roll(h,-1,1))*strength
    dy=(np.roll(h,-1,0)-np.roll(h,1,0))*strength
    r=.5/(1+dx*dx+dy*dy)**.5
    if isinstance(col,tuple):col=np.stack(col,axis=-1)
    png(col).save(OUT/(name+'.webp'),quality=92,method=5)
    # Store normal xy and roughness in RGB.
    png(np.stack([.5+dx*r,.5+dy*r,rough],-1)).save(OUT/(name+'-n.webp'),quality=95,method=5)
def tile(name,nx,ny,stagger):
    weather=fBm(4,7,.72)
    dirt=fBm(15,5,.8)
    holes=sat((dirt*.65+weather*.39-1.9)*1.9)
    ix=X*nx+np.floor(Y*ny)%2*stagger
    iy=Y*ny
    tx=ix%1;ty=iy%1
    stain=noise(125,5)*.6+noise(47,7)*.4
    def one():return rng.standard_normal((ny,nx))[iy.astype(int)%ny,ix.astype(int)%nx]
    var=one()
    ex=(.5-np.abs(tx-.5))*N/nx
    ey=(.5-np.abs(ty-.5))*N/ny
    d=np.minimum(ex,ey)-holes*1.2+noise(460)*.3
    seam=sat((d-1.1)*1.25)
    edge=sat((d-1)/4)
    h=seam*.6+(1-(1-edge)**2)*.9+tx*one()*.95+ty*one()*.95+weather*.12+noise(60)*.043
    h+=dirt*.023-holes*.45
    glint=np.exp(-((d-2.8)**2)*.3)
    color=.882+var*.051+weather*.026+dirt*.012+glint*.049-(1-seam)*.39-holes*.18
    stain=sat((weather*-.47+stain-1.15)*.42)
    save(name,(color-.05*stain,color+one()*.013-.11*stain,color+one()*.021-.19*stain),h,.3+weather*.055+var*.05+holes*.27+(1-seam)*.34,.95)
def concrete():
    g=fBm(4,7,.76)
    d=fBm(48,5,.8)
    pore=sat((d*.8+g*.15-1.46)*1.27)
    cracks=sat((abs(noise(6)+noise(25)*.13+noise(122)*.04)-.035)*20)
    flake=sat((g+.4*d-2)*1.1)
    s=g*.066+d*.048-pore*.23-flake*.135-(1-cracks)*.095
    rust=sat((noise(14,3)*.55+noise(59,4)*.43+.22*g-.95)*.7)
    save('concrete',(.77+s-rust*.1,.775+s-rust*.17,.76+s-rust*.27),g*.22+d*.07-pore*.51-flake*.46+cracks*.1,.64-s*.46,.83)
def paint():
    g=fBm(5,7,.8)
    d=fBm(60,4,.77)
    smudge=fBm(35,4,.66,.2)
    chip=sat((g*.8+d*.3-2.48)*3)*sat((d*.6+1))
    stripe=sat((noise(9,310)-1.5)*.95)*.8
    c=.906+g*.034+d*.019+smudge*.024-stripe*.096-chip*.36
    save('paint',(c,c+.01-chip*.06,c+.01-chip*.095),g*.08+d*.014-chip*.58+noise(11,410)*.01,.36-g*.048+smudge*.046-chip*.14,.78)
def water():
    # Seamless multi-scale slope map. Runtime samples independent rotations
    # and advection speeds so waves interfere without a visible loop.
    g=fBm(5,6,.59,.8)
    d=fBm(42,4,.5,.85)
    h=nd.gaussian_filter(g,2,mode='wrap')*1.8+d*.105
    dx=np.roll(h,2,1)-np.roll(h,-2,1)
    dy=np.roll(h,-2,0)-np.roll(h,2,0)
    r=(1+dx*dx+dy*dy)**-.5
    Image.fromarray((sat(np.stack([.5+dx*r*.65,.5+dy*r*.65,.5+g*.135],axis=2))*255+.5).astype('uint8')).save(OUT/'waves.webp',quality=98,method=5)
    cloud=fBm(4,6,.7)
    streak=fBm(40,4,.7,.1)
    Image.fromarray((sat(np.stack([cloud*.18+.5,streak*.17+.5,d*.16+.5],axis=2))*255+.5).astype('uint8')).resize((512,512),Image.Resampling.LANCZOS).save(OUT/'weather.webp',quality=94)
if __name__=='__main__':
    water()
    tile('tile',8,16,.5)
    tile('mosaic',16,16,0)
    concrete()
    paint()
