"""Paint layered, seeded pixel landscapes and roadside sprites at native resolution."""
from PIL import Image, ImageColor, ImageDraw, ImageFont
import numpy as np
import math,random
random.seed(86)
R=random.randint; U=random.uniform; pick=random.choice
def rgb(col):return np.array(ImageColor.getrgb('#'+col))
def grad(n,keys):
    return np.stack([np.interp(np.arange(n),list(keys),vals) for vals in zip(*(rgb(s) for s in keys.values()))],axis=1)
def noise(n,steps):
    return sum(np.interp(np.arange(n),np.arange(0,n+w,w),[U(-a,a) for _ in range(0,n+w,w)]) for w,a in steps)
def line(x,y,X,Y,col,w=1):d.line((int(x),int(y),int(X),int(Y)),'#'+col,w)
def box(x,y,w,h,col):d.rectangle((int(x),int(y),int(x+w-1),int(y+h-1)),'#'+col)
def disk(x,y,r,col,s=1):
    d.ellipse((int(x-r),int(y-r*s),int(x+r),int(y+r*s)),'#'+col)
def glow(x,y,w,h,col,weight):
    global im,d
    b=np.array(im).astype(float); Y,X=np.ogrid[:im.height,:im.width]
    q=np.exp(-((X-x)/w)**2-((Y-y)/h)**2)*weight
    b=b+(rgb(col)-b)*q[:,:,None]
    im=Image.fromarray(np.clip(b,0,255).astype('uint8')); d=ImageDraw.Draw(im)
W,H=1600,310
sky=grad(H,{0:'282164',38:'5e439e',81:'b658a5',122:'ff7976',165:'ffaf67',199:'ffda82',310:'f68684'})
im=Image.fromarray(np.repeat(sky[:,None,:],W,axis=1).astype('uint8'))
sun=920
glow(sun,137,200,100,'ff9241',.8)
glow(sun,138,93,82,'ffda65',.95)
for _ in range(420):
    x=R(0,W); y=R(0,83)
    col=pick(['d486c5','8962c6','fee4cb'])
    if R(0,28)==0:
        line(x-1,y,x+1,y,col);line(x,y-2,x,y+2,col)
    box(x,y,1,1,col)
# long, lit vapour trails
for x,y in [(866,66),(852,65),(431,91),(1200,53)]:
    line(x,y,x+162,y-89,'b574c2')
    line(x,y,x+69,y-38,'ffd6ae')
    box(x-2,y,4,1,'fffbd6')
for y in range(-51,52):
    t=int((51**2-y*y)**.5)
    if y not in (25,33,34,41,42,43,49,50,51):
        line(sun-t,130+y,sun+t,130+y,'fffed6' if y<19 else 'fff4af')
def cloud(x,y,r,cols):
    # banks of scalloped clouds, ivory lower rims
    mask=Image.new("1",(W,H))
    skyD=ImageDraw.Draw(mask)
    for j in range(27):
        t=U(-1,1); cx=x+int(t*r*2);cy=y+R(-6,5);a=r*(1-abs(t)*.75)*U(.45,1)
        for k in range(14):
            u=R(-int(a),int(a));v=R(-int(a*.52),1);s=R(2,3+int(a*.45))
            skyD.ellipse((cx+u-s,cy+v-s*.73,cx+u+s,cy+v+s*.68),1)
    for i,(dx,dy) in enumerate([(0,0),(-2,-2),(-5,-7)]):
        im.paste('#'+cols[i],(dx,dy,W+dx,H+dy),mask)
    for k in range(53):
        u=x+R(-2*r,2*r);v=y+R(-r//5,r//3)
        box(u,v,R(6,43),pick([1,1,1,2]),pick(cols))
for x,y,r in [(80,65,62),(1430,71,55),(540,40,94),(1147,26,71),(734,85,41),(1035,79,32),(320,120,34),(820,111,19),(982,128,13)]:
    cloud(x,y,r,('ff986d','d75587','663888') if y<72 else ('ffbd75','ff756b','cd4b83'))
for i in range(180):
    x,y=R(0,W),R(85,162)
    col=pick(['ff9b70','ffcf86','fc716b'])
    if abs(x-sun)<61 and y<145:continue
    for _ in range(R(1,4)):box(x+R(-17,17),y+R(0,4),R(3,45),1,col)
for j in range(5):
    m=noise(W,[(120,29),(53,12),(22,6),(9,4),(4,2),(1,1)])
    m+=166+j*16+17*np.exp(-((np.arange(W)-sun)/109)**2)
    base=['d95b78','ae4874','793973','4e3070','2d2356'][j]
    tint=['fe926b','ef6965','be5272','8d4576','623469'][j]
    for x,t in enumerate(m):
        col=rgb(base); k=max(0,1-abs(x-sun)/190)
        line(x,t,x,H,bytes((col+(rgb(tint)-col)*k).astype('uint8')).hex())
        if j in (1,2,3) and R(0,3)==0:line(x,t+R(2,6),x-7,t+R(6,13),base)
        if j>2:
            line(x,t-R(0,3),x,t+2,base)
            if R(0,9)==0:box(x,t+R(4,20),R(1,2),1,pick(['ff9e65','ed6172','ffcf8e']))
for j in range(4):
    y=242+j*15
    for _ in range(210):
        x=R(0,W); w=R(3,10+j*2); h=R(5,20+j*7)
        if R(0,12)==0:h+=R(10,32)
        col=pick([['563563','62366d'],['40275e','452962'],['312356','272048'],['211841','171537']][j])
        box(x,y-h,w,h+20,col);box(x,y-h,1,h,'ab4972')
        if h>28:box(x+2,y-h-2,w//2,2,col);line(x+4,y-h-7,x+4,y-h,col);box(x+4,y-h-7,1,1,'ff524e')
        for a in range(x+2,x+w-1,3):
            for t in range(y-h+2,y,4):
                if R(0,2)==0:box(a,t,2,1,pick(['ff9651','ffe389','ffb39d','b84978','9770c0']))
# Lattice radio masts
for x,y,h in [(707,250,66),(1005,244,34),(751,235,29),(281,235,64),(1331,233,52)]:
    for i in range(9):
        a=y-h+i*h/9;b=a+h/9;r=i*i/10;rr=(i+1)**2/10
        for s in (-1,1):
            line(x+s*r,a,x+s*rr,b,'452152',2);line(x+s*r,a,x-s*rr,b,'452152')
        if i in (3,6):
            box(x-r-3,a,r*2+7,3,'442149');box(x-r-3,a,r*2+7,1,'ff8767')
    line(x,y-h,x,y-h-11,'522055');box(x-1,y-h-11,2,2,'ff3c41')
glow(sun,177,99,56,'ff974e',.32)
glow(707,173,6,6,'ff3d45',.42)
im.save('assets/valley.png')
# Trees in flower. Branches, leaf clusters and broken edges at three scales.
def tree(seed,cols):
    global im,d
    random.seed(seed)
    im=Image.new('RGBA',(258,244));d=ImageDraw.Draw(im)
    def limb(x,y,X,Y,w):
        line(x,y,X,Y,'1b132c',w)
        line(x-w*.43,y,X-w*.43,Y,'612448',max(1,w//6))
    limb(133,245,124,176,20);limb(124,178,137,123,15)
    clusters=[]
    for i in range(22):
        x=R(34,222); y=R(32,102)+int(abs(x-129)*.32)
        l=R(125,167);j=R(80,180)
        limb(129,l,j,l-22,6);limb(j,l-22,x,y,4)
        clusters.append((x,y,R(20,38)))
    for x,y,r in sorted(clusters,key=lambda t:-t[1]):
        for k in range(68):
            a=U(-3.15,3.15);f=r*U(0,1.1);u=f*math.cos(a);v=f*math.sin(a)*.64
            z=int(np.clip(1.52-(u*.7+v)/r*2.3+U(-.7,.7),0,3))
            m=R(3,11)
            disk(x+u,y+v,m,cols[z],.66)
            for p in range(10):
                dx=R(-m,m);dy=R(-m,m)
                box(x+u+dx,y+v+dy,R(1,4),R(1,3),cols[min(4,z+int(dy<-4))])
    return im
tree(23,['401439','812053','ca2b67','ff5476','ffb487']).save('assets/sakura.png')
tree(93,['171233','231642','372055','542568','982763']).save('assets/shade.png')
# Conifers
im=Image.new('RGBA',(108,258));d=ImageDraw.Draw(im)
box(51,5,6,253,'1c1636')
for i in range(650):
    y=R(4,209); x=int(U(-1,1)*(y/5+2))
    col=pick(['171331','1a1436','26153d','25163d']+(['54215a','732754'] if x<0 else []))
    line(54,y,54+x,y+abs(x)*.5,col,R(2,5))
    for j in range(5):line(54+x+j-2,y+abs(x)*.5,54+x+j-1,y+abs(x)*.5+R(0,9),col)
im.save('assets/cedar.png')
# Embankment
im=Image.new('RGB',(240,166),'#211834');d=ImageDraw.Draw(im)
for y in range(-24,178,12):
    for x in range(-30,270,24):
        u=x+y%24
        d.polygon([(u,y),(u+11,y+11),(u,y+22),(u-11,y+11)],'#'+pick(['372642','352745','302341','2c2140']))
        line(u-11,y+11,u,y,'553453')
        line(u+10,y+11,u,y,'432d50')
        for i in range(12):box(u+R(-6,6),y+R(3,17),2,1,'2a1c38')
im.save('assets/wall.png')
# Long-exposure reflections below the far bank
shore=Image.open('assets/valley.png')
im=Image.new('RGB',(W,640),'#221839')
im.paste(shore)
d=ImageDraw.Draw(im)
for x in range(0,W,6):
    box(x,303,R(6,15),R(2,7),'181131')
    if R(0,1):box(x,303,R(1,5),1,pick(['ff835a','ffe1a4','ff6085']))
for y in range(306,640):
    f=(y-306)/334
    scan=shore.crop((0,300-int(132*f),W,301-int(132*f)))
    im.paste(Image.blend(scan,Image.new('RGB',(W,1),'#241937'),.39+f*.51),(R(-4,4),y))
for _ in range(6200):
    x=R(0,W);y=R(306,639)
    box(x,y,R(1,15),1,pick(['251534','26183d','321d48','4c2852','271738']))
for x in range(0,W,22):
    col=pick(['e75c67','ffab6f','fe8868','7f3a66'])
    for i in range(R(2,21)):
        u=R(-6,6)
        box(x+u,308+R(0,70),R(1,7),1,col if R(0,4)==0 else '67315c')
for _ in range(410):
    y=R(306,520);x=sun+R(-80,80)
    box(x,y,R(1,21),1,pick(['ae4564','ff9167','f8696c','74355f']))
glow(sun,316,90,123,'ff7a56',.25)
im.save('assets/valley.png')
