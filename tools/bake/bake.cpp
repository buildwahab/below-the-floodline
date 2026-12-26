// Original compact diffuse lightmapper for the static station shell.
// Build with g++ -std=c++17 -O3 -fopenmp bake.cpp -o bake
#include <array>
#include <algorithm>
#include <vector>
#include <fstream>
#include <iostream>
#include <cstdint>
#include <cmath>
#include <cstdlib>
#include <limits>
#include <omp.h>
using namespace std;
using uint=uint32_t;
const float EPS=0.00000001f;
struct V {
  float x,y,z;
  inline float operator[](int k)const{return (&x)[k];}
  inline V operator+(const V& a)const{return {x+a.x,y+a.y,z+a.z};}
  inline V operator-(const V& a)const{return {x-a.x,y-a.y,z-a.z};}
  inline V operator*(const V& a)const{return {x*a.x,y*a.y,z*a.z};}
  inline V operator*(float a)const{return {x*a,y*a,z*a};}
  inline V& operator+=(const V& a){*this=*this+a;return *this;}
};
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline V norm(V a){return a*(1.f/sqrtf(max(EPS,dot(a,a))));}
inline V vmin(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
inline V vmax(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
inline float sat(float f){return max(0.f,min(1.f,f));}
inline float sq(float a){return a*a;}
inline V inv(V a){return {1.f/(a.x+1e-30f),1.f/(a.y+1e-30f),1.f/(a.z+1e-30f)};}
inline uint hashint(uint n){
  n^=n>>16;n*=0x7feb352d;n^=n>>15;n*=0x846ca68b;n^=n>>16;return n;
}
struct RNG{
  uint val;
  inline float next(){val=val*1664525+1013904223;return (val>>8)*(1.f/16777216);}
  inline V unit(){return {next()*2-1,next()*2-1,next()*2-1};}
};
struct Box{
  V lo={1e25f,1e25f,1e25f},hi={-1e25f,-1e25f,-1e25f};
  void add(V a){lo=vmin(lo,a);hi=vmax(hi,a);}
  void add(const Box& b){lo=vmin(lo,b.lo);hi=vmax(hi,b.hi);}
  float area()const{V s=hi-lo;return s.x*s.y+s.y*s.z+s.z*s.x;}
};
struct Vertex{V p,n;float u,v;V color;};
struct Face{uint a,b,c,flags;};
struct Triangle{V a,e,f,mid;uint id;};
struct Node{Box box;int left,right,start,count,axis;};
struct Light{V p,half;float r;V color;float range;int type;};
struct Pixel{V p,n;};
struct Irrad{V fixed,dynamic;}; // dynamic: AO, red alarm irradiance, train lamps
struct Hit{float t,u,v;int id;};
vector<Vertex> vertices;
vector<Face> faces;
vector<Triangle> tris;
vector<Node> tree;
vector<Light> lights;
vector<Pixel> pts;
vector<Irrad> light,work;
int width,height;
double t0;
void report(const char* s){cerr<<s<<" ["<<omp_get_wtime()-t0<<"s]\n";}
struct Bin{Box box;int n=0;};
int makeBVH(int begin,int end){
  int id=tree.size();tree.push_back({});
  Box box,centroids;
  for(int i=begin;i<end;i++){
    const auto& t=tris[i];box.add(t.a);box.add(t.a+t.e);box.add(t.a+t.f);centroids.add(t.mid);
  }
  int cnt=end-begin;
  tree[id].box=box;
  if(cnt<=6){tree[id].start=begin;tree[id].count=cnt;return id;}
  int axis=-1;float cut=0,best=numeric_limits<float>::infinity();
  constexpr int BINS=12;
  for(int k=0;k<3;k++){
    float low=centroids.lo[k],len=centroids.hi[k]-low;
    if(len<.0001f)continue;
    Bin bins[BINS]{};
    for(int i=begin;i<end;i++){
      const auto& t=tris[i];int b=min(BINS-1,int(BINS*(t.mid[k]-low)/len));
      bins[b].n++;
      bins[b].box.add(t.a);bins[b].box.add(t.a+t.e);bins[b].box.add(t.a+t.f);
    }
    Box b;int n=0;float cost[BINS]{};
    for(int j=0;j<BINS-1;j++){
      if(bins[j].n){b.add(bins[j].box);n+=bins[j].n;}
      if(n)cost[j]=b.area()*n;
    }
    b={};n=0;
    for(int j=BINS-1;j>0;j--){
      if(bins[j].n){b.add(bins[j].box);n+=bins[j].n;}
      if(n==0||n==cnt)continue;
      float c=cost[j-1]+b.area()*n;
      if(c<best){best=c;cut=low+len*j/BINS;axis=k;}
    }
  }
  if(axis<0){tree[id].start=begin;tree[id].count=cnt;return id;}
  int at=partition(tris.begin()+begin,tris.begin()+end,[&](const Triangle& t){return t.mid[axis]<cut;})-tris.begin();
  if(at==begin||at==end)at=(begin+end)/2;
  int a=makeBVH(begin,at),b=makeBVH(at,end);
  tree[id].axis=axis;tree[id].left=a;tree[id].right=b;
  return id;
}
inline bool hitBox(const Box& b,V p,V idir,float maxT){
  V f=(b.hi-p)*idir,g=(b.lo-p)*idir;
  V d=vmin(f,g),e=vmax(f,g);
  return max(max(d.x,d.y),max(d.z,0.f))<=min(min(e.x,e.y),min(e.z,maxT));
}
template<bool any>
inline Hit cast(V p,V dir,float maxT){
  V id=inv(dir);
  int todo[98],top=0;
  todo[top++]=0;
  Hit hit{maxT,0.f,0.f,-1};
  while(top){
    const auto& n=tree[todo[--top]];
    if(!hitBox(n.box,p,id,hit.t))continue;
    if(n.count){
      for(int i=n.start;i<n.start+n.count;i++){
        const Triangle& t=tris[i];
        V h=cross(dir,t.f);
        float det=dot(t.e,h);
        if(abs(det)<EPS)continue;
        float f=1.f/det;
        V s=p-t.a;
        float u=f*dot(s,h);
        if(u<0||u>1)continue;
        V q=cross(s,t.e);
        float v=f*dot(dir,q);
        if(v<0||u+v>1)continue;
        float d=f*dot(t.f,q);
        if(d>.0006f&&d<hit.t){
          hit={d,u,v,int(t.id)};
          if constexpr(any)return hit;
        }
      }
    }else if(dir[n.axis]<0){todo[top++]=n.left;todo[top++]=n.right;}
    else {todo[top++]=n.right;todo[top++]=n.left;}
  }
  return hit;
}
int raster(){
  for(const auto& f:faces){
    if(f.flags==2)continue;
    const auto&a=vertices[f.a];const auto&b=vertices[f.b];const auto&c=vertices[f.c];
    if(!f.flags)tris.push_back({a.p,b.p-a.p,c.p-a.p,(a.p+b.p+c.p)*(1.f/3),uint(&f-faces.data())});
    float ax=a.u*width-.5f,ay=a.v*height-.5f,bx=b.u*width-.5f,by=b.v*height-.5f,cx=c.u*width-.5f,cy=c.v*height-.5f;
    int x0=max(0,int(floorf(min({ax,bx,cx})))),y0=max(0,int(floorf(min({ay,by,cy}))));
    int x1=min(width-1,int(ceilf(max({ax,bx,cx})))),y1=min(height-1,int(ceilf(max({ay,by,cy}))));
    float xba=bx-ax,yba=by-ay,xca=cx-ax,yca=cy-ay;
    float det=xba*yca-xca*yba;if(abs(det)<EPS)continue;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float u=((x-ax)*yca-(y-ay)*xca)/det,v=((y-ay)*xba-(x-ax)*yba)/det,w=1.f-u-v;
      if(u<-.00032f||v<-.00032f||w<-.00032f)continue;
      pts[x+y*width]={a.p*w+b.p*u+c.p*v,norm(a.n*w+b.n*u+c.n*v)};
    }
  }
  int num=0;
  for(auto& p:pts)num+=dot(p.n,p.n)>.3f;
  return num;
}
void direct(int samples){
  #pragma omp parallel for schedule(dynamic,1024)
  for(int i=0;i<width*height;i++){
    const auto& q=pts[i];
    if(dot(q.n,q.n)<.1f)continue;
    V o=q.p+q.n*.004f;
    RNG rng{hashint(i)};
    auto& res=light[i];
    for(const auto& l:lights){
      V to=l.p-o;float ds=dot(to,to),len=dot(q.n,to);
      float ext=abs(dot(q.n,l.half))+l.r;
      if(ds>sq(l.range)||len< -ext)continue;
      float range=sq(1.f-sq(ds/sq(l.range)));
      if(range<.012f)continue;
      int n=max(1,int(samples*(ds<2.5?1.7f:ds<13?1.f:.5f)));
      float f=0;
      float phase=rng.next();
      for(int j=0;j<n;j++){
        V h=to+l.half*((j+phase)*2.f/n-1.f)+rng.unit()*l.r;
        float dist=sqrtf(dot(h,h));
        h=h*(1.f/max(.001f,dist));
        float cosine=dot(h,q.n);
        if(cosine<.0001f)continue;
        if(l.type==1)cosine*=sat(.2f+1.12f*h.y);
        if(l.type==3)cosine*=sat(.12f-1.12f*h.z);
        if(cosine<.00001f)continue;
        if(cast<true>(o,h,dist-.045f).id<0)f+=cosine/(.26f+sq(dist));
      }
      f*=range/n;
      if(l.type==2)res.dynamic.y+=l.color.x*f;
      else if(l.type==3)res.dynamic.z+=l.color.x*f;
      else res.fixed+=l.color*f;
    }
  }
}
void bounce(int samples){
  #pragma omp parallel for schedule(dynamic,512)
  for(int i=0;i<width*height;i++){
    const auto& q=pts[i];if(dot(q.n,q.n)<.1f)continue;
    V o=q.p+q.n*.005f;
    V side=norm(cross(q.n,abs(q.n.y)<.91f?V{0,1,0}:V{0,0,1}));
    V up=cross(q.n,side);
    RNG rng{hashint(i+23379)};
    float ao=0.f;V gi{};
    float phase=rng.next(),offset=rng.next();
    for(int j=0;j<samples;j++){
      float r=(j+offset)/samples,z=sqrtf(1.f-r);
      float a=6.2831853f*(phase+j*.61803398875f);
      V d=q.n*z+(side*cosf(a)+up*sinf(a))*sqrtf(r);
      auto hit=cast<false>(o,d,5.8f);
      float vis=sat(hit.t/1.4f);
      ao+=1.f-sq(1.f-vis);
      if(hit.id<0)continue;
      const Face& f=faces[hit.id];
      auto& a0=vertices[f.a];auto& b=vertices[f.b];auto& c=vertices[f.c];
      float w=1.f-hit.u-hit.v;
      float u=w*a0.u+hit.u*b.u+hit.v*c.u,v=w*a0.v+hit.u*b.v+hit.v*c.v;
      int at=min(width*height-1,max(0,int(u*width)+width*int(v*height)));
      if(dot(pts[at].n,d)>0.f)continue;
      auto L=light[at];
      V energy=vmin(L.fixed+V{.54f,.052f,.018f}*L.dynamic.y+V{.61f,.295f,.08f}*L.dynamic.z,{1.73,1.73,1.73});
      gi+=a0.color*energy*(.612f/(1.f+.128f*hit.t));
    }
    float k=1.f/samples;
    work[i]=light[i];work[i].dynamic.x=ao*k;work[i].fixed+=gi*k;
  }
  light.swap(work);
}
void filter(int radius){
  #pragma omp parallel for schedule(static)
  for(int i=0;i<width*height;i++){
    auto& q=pts[i];if(dot(q.n,q.n)<.1f)continue;
    Irrad s{};float weight=0;
    for(int b=-radius;b<=radius;b++)for(int a=-radius;a<=radius;a++){
      int j=i+a+b*width;if(j<0||j>=width*height)continue;
      auto& p=pts[j];V diff=p.p-q.p;
      if(dot(q.n,p.n)<.81f||dot(diff,diff)>.043f)continue;
      float w=1.f/(1.f+.58f*(a*a+b*b));
      s.fixed+=light[j].fixed*w;s.dynamic+=light[j].dynamic*w;weight+=w;
    }
    work[i]={s.fixed*(1.f/weight),s.dynamic*(1.f/weight)};
  }
  work.swap(light);
}
void writeMaps(const string& dir){
  vector<uint8_t> buf(6*width*height);
  #pragma omp parallel for schedule(static)
  for(int i=0;i<width*height;i++){
    int j=i;
    if(dot(pts[i].n,pts[i].n)<.1f){
      int best=16;
      for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){
        int other=i+a+width*b;
        if(other<0||other>=width*height||a*a+b*b>=best)continue;
        if(dot(pts[other].n,pts[other].n)>.1f){j=other;best=a*a+b*b;}
      }
      if(best==16)continue;
    }
    for(int c=0;c<3;c++)buf[i*3+c]=uint8_t(sat(cbrtf(.25f*light[j].fixed[c]))*255.f+.5f);
    for(int c=0;c<3;c++){
      const float v=light[j].dynamic[c];
      buf[(i+width*height)*3+c]=uint8_t(sat(c?sqrtf(.125f*v):v)*255.f+.5f);
    }
  }
  ofstream f(dir+"/light.rgb",ios::binary);
  f.write(reinterpret_cast<char*>(buf.data()),buf.size());
}
int main(int argc,char**argv){
  t0=omp_get_wtime();
  if(argc<2){cerr<<"Usage: bake WORKDIR [directSamples] [giSamples] [filterRadius]\n";return 2;}
  const string dir=argv[1];
  int samples=argc>2?atoi(argv[2]):3;
  int gi=argc>3?atoi(argv[3]):5;
  int radius=argc>4?atoi(argv[4]):1;
  ifstream f(dir+"/station.bin",ios::binary);if(!f)return 3;
  int n,m;f.read((char*)&width,4);f.read((char*)&height,4);f.read((char*)&n,4);f.read((char*)&m,4);
  vertices.resize(n);faces.resize(m);
  f.read((char*)vertices.data(),sizeof(Vertex)*n);f.read((char*)faces.data(),sizeof(Face)*m);
  if(!f)return 4;
  ifstream file(dir+"/lights.txt");
  Light l;while(file>>l.p.x>>l.p.y>>l.p.z>>l.half.x>>l.half.y>>l.half.z>>l.r>>l.color.x>>l.color.y>>l.color.z>>l.range>>l.type)lights.push_back(l);
  cerr<<"Lights: "<<lights.size()<<", size "<<width<<"x"<<height<<", threads "<<omp_get_max_threads()<<"\n";
  pts.resize(width*height);light.resize(width*height);work.resize(width*height);
  cerr<<"Texels: "<<raster()<<"\n";
  makeBVH(0,tris.size());report("BVH built");
  direct(samples);report("Direct");
  if(gi>0){bounce(gi);report("Indirect");}
  if(radius>0){filter(radius);report("Denoise");}
  writeMaps(dir);report("Wrote atlases");
}
