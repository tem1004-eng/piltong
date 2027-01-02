import sys,glob,os
from PIL import Image
import numpy as np
# 여섯 칸으로 자르고 칸 사이의 크림색 선을 떼어 냅니다
def trim(a):
    def plain(v): return v.std(axis=0).max()<16 and v.mean()>190
    h,w,_=a.shape; t=0;b=h;l=0;r=w
    while t<h//6 and plain(a[t]): t+=1
    while b>h*5//6 and plain(a[b-1]): b-=1
    while l<w//6 and plain(a[:,l]): l+=1
    while r>w*5//6 and plain(a[:,r-1]): r-=1
    m=5; return t+m,b-m,l+m,r-m
for f in sorted(glob.glob('src/*.jpg')):
    n=os.path.basename(f)[:2]
    if os.path.exists(f'pan/{n}_6.jpg') and '-f' not in sys.argv: continue
    im=Image.open(f).convert('RGB'); W,H=im.size; out=[]
    for i in range(6):
        c=im.crop((i%3*W//3,i//3*H//2,(i%3+1)*W//3,(i//3+1)*H//2)); t,b,l,r=trim(np.asarray(c).astype(int)); c=c.crop((l,t,r,b)); c.save(f'pan/{n}_{i+1}.jpg',quality=92); out.append(c.size)
    print(n,(W,H),out)
