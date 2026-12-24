import sys,numpy as np
def read(p):
    d=open(p,'rb').read(); i=d.index(b'\n\n')+2; j=d.index(b'\n',i); _,h,_,w=d[i:j].split(); h,w=int(h),int(w); a=np.frombuffer(d,np.uint8,offset=j+1); out=np.zeros((h,w,4),np.uint8); k=0
    for y in range(h):
        k+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(a[k])
                if n>128: out[y,x:x+n-128,c]=a[k+1]; x+=n-128; k+=2
                else: out[y,x:x+n,c]=a[k+1:k+1+n]; x+=n; k+=1+n
    e=out[...,3].astype(np.float32)-136
    return out[...,:3].astype(np.float32)*np.exp2(e)[...,None]
def write(p,f):
    m=np.maximum(f.max(-1),1e-9); e=np.ceil(np.log2(m)); s=np.exp2(8-e); o=np.concatenate([np.clip(f*s[...,None],0,255),(e+128)[...,None]],-1).astype(np.uint8)
    open(p,'wb').write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n'%f.shape[:2]+o.tobytes())
if __name__=='__main__':
    f=read(sys.argv[1]); l=f.sum(-1); y,x=np.unravel_index(l.argmax(),l.shape); h,w=l.shape
    print('sun u',(x+.5)/w,'elev',90-180*(y+.5)/h,'max',l.max()/3); 
    for e in (60,30,15,8,3,1): print(e,f[int((90-e)/180*h)].mean(0))
