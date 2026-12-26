"""Encode the irradiance maps produced by bake.cpp, without any external imagery."""
import sys, struct
from pathlib import Path
from PIL import Image
src=Path(sys.argv[1])
out=Path(sys.argv[2]) if len(sys.argv)>2 else Path('art')
with open(src/'station.bin','rb') as file:
    size=struct.unpack('II',file.read(8))
with open(src/'light.rgb','rb') as file:
    for name in ('irradiance','response'):
        data=file.read(size[0]*size[1]*3)
        image=Image.frombytes('RGB',size,data).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        path=out/(name+'.webp')
        image.save(path,quality=94,method=4)
        print(path,path.stat().st_size)
