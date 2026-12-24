# One tile of light under small waves: rays from the sun bent by a wavy surface and counted on the ground.
import numpy as np, sys
from PIL import Image
rng=np.random.default_rng(5); N=3000; g=(np.arange(N)+.5)/N; X,Y=np.meshgrid(g,g); dx=np.zeros((N,N)); dy=np.zeros((N,N))
for _ in range(42):
    k=rng.integers(-7,8,2)
    if not k.any(): continue
    q=np.hypot(*k); a=rng.normal()*q**-1.55; s=a*np.cos(2*np.pi*(k[0]*X+k[1]*Y)+rng.uniform(0,6.28)); dx+=s*k[0]; dy+=s*k[1]
d=.03/np.sqrt((dx**2+dy**2).mean()/2); S=512
h=np.zeros((S,S))
for off in (.92,1,1.08): h+=np.histogram2d(((Y+dy*d*off)%1).ravel(),((X+dx*d*off)%1).ravel(),bins=S,range=[[0,1],[0,1]])[0]
h/=h.mean(); print(h.max(),np.percentile(h,[5,50,95,99])); Image.fromarray((np.clip(h/5,0,1)**.5*255).astype('uint8')).save(sys.argv[1],quality=82)
