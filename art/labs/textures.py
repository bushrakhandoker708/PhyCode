# Makes the web copies of the surface maps and the sky. usage: tex.py <scratch> <out>
import sys, pathlib, numpy as np
from PIL import Image
S,O=map(pathlib.Path,sys.argv[1:3]); O.mkdir(parents=True,exist_ok=True)
P=S/'pack/Labs/surfaces'
def three(name,d,n,a,size=1024):
    for tag,p,q in (('d',d,80),('n',n,86),('r',a,74)):
        Image.open(p).convert('RGB').resize((size,size),Image.LANCZOS).save(O/f'{name}-{tag}.webp',quality=q,method=6)
def ph(n): return [S/'raw'/n/f'{k}.jpg' for k in ('Diffuse','nor_gl','arm')]
def pk(n): return [P/f'{n}_{k}.jpg' for k in ('Diffuse','nor_gl','arm')]
three('asphalt',*pk('asphalt_02')); three('concrete',*ph('brushed_concrete')); three('rubber',*ph('rubberized_track'),512); three('steel',*ph('metal_plate'),512)
def acg(name,a,size=1024):
    q=S/'raw'/a/f'{a}_1K-JPG_'; r=Image.open(f'{q}Roughness.jpg').convert('L'); one=Image.new('L',r.size,255); none=Image.new('L',r.size,0)
    Image.open(f'{q}Color.jpg').convert('RGB').save(O/f'{name}-d.webp',quality=78,method=6); Image.open(f'{q}NormalGL.jpg').convert('RGB').save(O/f'{name}-n.webp',quality=80,method=6); Image.merge('RGB',(one,r,none)).resize((512,512)).save(O/f'{name}-r.webp',quality=70,method=6)
acg('grass','Grass004')
from PIL import ImageEnhance
c=Image.open(O/'concrete-d.webp').convert('RGB'); ImageEnhance.Brightness(ImageEnhance.Color(c).enhance(.22)).enhance(1.45).save(O/'concrete-d.webp',quality=80,method=6)
def read_hdr(p):
    b=open(p,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); _,h,_,w=b[i:j].split(); h,w=int(h),int(w); d=np.frombuffer(b,np.uint8,offset=j+1); out=np.zeros((h,w,4),np.uint8); k=0; d=bytes(d)
    for y in range(h):
        k+=4
        for c in range(4):
            x=0
            while x<w:
                n=d[k]; k+=1
                if n>128: out[y,x:x+n-128,c]=d[k]; k+=1; x+=n-128
                else: out[y,x:x+n,c]=np.frombuffer(d[k:k+n],np.uint8); k+=n; x+=n
    e=out[...,3:].astype(np.float32); return np.where(e>0,out[...,:3]*np.exp2(e-136),0).astype(np.float32)
def write_hdr(p,a):
    m=a.max(-1); e=np.where(m>1e-32,np.floor(np.log2(np.maximum(m,1e-32)))+1,0); s=np.exp2(8-e); o=np.zeros((*m.shape,4),np.uint8); o[...,:3]=np.clip(a*s[...,None],0,255); o[...,3]=np.where(m>1e-32,e+128,0)
    # Flat, uncompressed pixels: a valid file as long as no pixel looks like a run marker, which the first two bytes 2,2 would.
    o[...,0]=np.where((o[...,0]==2)&(o[...,1]==2),3,o[...,0]); open(p,'wb').write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n'%m.shape+o.tobytes())
def half(a): return (a[::2,::2]+a[1::2,::2]+a[::2,1::2]+a[1::2,1::2])/4
for n,src in (('sky',S/'raw/kloofendal_48d_partly_cloudy_puresky_1k.hdr'),('hall',S/'raw/empty_warehouse_01_1k.hdr'),('dusk',S/'pack/Labs/lighting/industrial_sunset_02.hdr'),('field',S/'pack/Labs/lighting/kloppenheim_06.hdr')):
    a=half(half(read_hdr(src))); print(n,a.shape,'brightest at (u,v)',[round(float(x),3) for x in np.array(np.unravel_index(a.sum(-1).argmax(),a.shape[:2]))[::-1]/np.array(a.shape[1::-1])]); write_hdr(O/f'{n}.hdr',a)

t=Image.open(S/'shots/trees.png'); t.resize((1024,256),Image.LANCZOS).save(O/'trees.webp',quality=82,method=6)
