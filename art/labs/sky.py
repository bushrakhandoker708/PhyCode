"""Makes the sky picture and its light from the Poly Haven file. python sky.py <out>, run in the scratch folder."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hdr import read,write
import numpy as np
from PIL import Image
O=sys.argv[1]
f=read('raw/new/qwantani_late_afternoon_puresky_4k.hdr'); h,w,_=f.shape
a=f.reshape(h//2,2,w//2,2,3).mean((1,3))          # 2048x1024
top=a[:int(1024*(1100/2048))]                      # a little below the horizon
x=np.clip(top/4,0,1); s=np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
im=Image.fromarray((np.clip(s*255+np.random.rand(*s.shape)-.5,0,255)).astype('uint8')); print(im.size)
im.save(O+'/sky.webp',quality=90,method=6); im.resize((1024,im.size[1]//2),Image.LANCZOS).save(O+'/sky-small.webp',quality=88,method=6)
# Light: the sun is a lamp of its own, so its disc is cut down here.
b=a.reshape(128,8,256,8,3).mean((1,3)); b=np.minimum(b,12); b[70:]=np.array([.10,.12,.05])*1.2
write(O+'/sky.hdr',b.astype(np.float32)); print(b[:64].mean((0,1)))
