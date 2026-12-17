from PIL import Image, ImageDraw
import numpy as np,random
random.seed(23)
rng=np.random.default_rng(86)
y,x=np.ogrid[:1024,:768]
q=(x-384)/320
def bump(v,r):return np.exp(-(v/r)**2)
def noise(w,h):
    return np.asarray(Image.fromarray(rng.normal(size=(h,w)).astype('f')).resize((768,1024)))
a=noise(768,1024)*5+noise(190,350)*2.4+noise(86,55)*1.7+noise(60,6)*1.3+noise(125,1024)*4
a+=bump(q,.69)*9
a+=bump(abs(q)-.925,.037)*14
a-=bump(abs(q)-.825,.01)*16
for i in (-.65,-.31,.31,.65):
    a-=bump(q-i,.072)*8+bump(q-i,.012)*3
a+=np.sin(q*164+np.sin(q*80))*1.3
arr=np.clip(a[:,:,None]+[55,44,69],0,255).astype('uint8')
arr[:,0:42]=arr[:,:42]//2+[12,8,17]
arr[:,-42:]=arr[:,-42:]//2+[12,8,17]
im=Image.fromarray(arr)
d=ImageDraw.Draw(im)
for i in range(2700):
    x=random.randrange(768);y=random.randrange(1024)
    d.line((x,y,x+random.randrange(1,6),y),random.choice(['#493751','#534060','#271f3b','#31253c']))
for i in range(18):
    x=random.randrange(768);y=random.randrange(1024)
    for _ in range(random.randrange(5,16)):
        X=x+random.randrange(-14,15);Y=y+random.randrange(11)
        d.line((x,y,X,Y),'#241e35');x,y=X,Y
for i in [64,704]:
    d.rectangle((i-5,0,i+5,1024),'#ffe6cf')
    d.line((i+5,0,i+5,1024),'#c58c8f',2)
for x in [379,388]:
    d.rectangle((x-2,0,x+2,1024),'#ff9737')
    d.line((x-2,0,x-2,1024),'#ffd366')
for i in range(0,1024,128):
    for x in [53,714]:
        d.rectangle((x-3,i,x+3,i+8),'#ff7441')
for i in range(970):
    x=random.choice([64,704,384])+random.randrange(-7,8);y=random.randrange(1024)
    d.line((x,y,x,y+random.randrange(6)),random.choice(['#b58779','#86606d','#98686d']))
im.save('assets/road.png',optimize=True)
