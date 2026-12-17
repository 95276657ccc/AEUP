"""AE86 v2. Fit and texture a sprite-stacking rig from the four Image 2.6 projections.

Coordinates are in voxels: +y toward the nose, +z up, wheelbase 190 pixels.
All UV calibrations refer to the original 1536 x 1024 sheet in design/.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image,ImageFilter,ImageFont,ImageDraw
sys.path.insert(0,str(Path('vendor/sprite-stacking/skills/sprite-stacking/scripts').resolve()))
from articulate import VoxelVolume, carve_wheel_wells, build_spinning_wheel, export_part, write_rig_manifest

out=Path('assets')
sheet=Image.open('design/trueno-gpt-image-2.6-flare-20261217T082744Z-92191edb-1.png').convert('RGB')
assert sheet.size==(1536,1024)
tex=np.array(sheet.filter(ImageFilter.GaussianBlur(.74)))
def sample(u,v):
    return tex[np.rint(v).astype(int),np.rint(u).astype(int)]
def remap(x,pairs):
    return np.interp(x,*zip(*pairs))
def choose(m,a,b):return np.where(m[...,None],a,b)
def ink(s):return tuple(bytes.fromhex(s))
dark=ink('090918')
rubber=ink('101022')
cream=ink('fff3dd')
W,L,H=161,321,97
C=80
Y,X=np.mgrid[:L,:W]
A=abs(X-C)
v=VoxelVolume(W,L,H)
# The reference side view sets the belt line, door shut lines and the axle locations.
sideU=remap(Y,[(0,1475),(65,1279),(255,702),(320,500)])
hoodY=remap(Y,[(206,375),(220,392),(284,486),(306,518),(314,540),(320,548)])
# Gently rolled fenders; nose and tail tuck in at the two extreme ends.
width=remap(Y,[(0,59),(5,63),(17,64),(45,65),(90,65),(112,64),(225,64),(243,65),(272,65),(302,63),(315,61),(320,57)])
bonnet=remap(Y,[(0,53),(8,57),(22,60),(96,60),(176,60),(218,63),(250,60),(296,51),(314,44),(320,34)])
for z in range(5,97):
    # Chassis geometry. Account for the inset below the wraparound black bumper.
    r=width-remap(z,[(5,4),(10,2),(20,0),(36,0),(47,.5),(54,1),(63,5),(96,5)])
    rear=remap(z,[(5,87),(11,51),(16,32),(19,13),(22,0),(31,0),(33,4),(52,5),(57,8),(60,18),(96,110)])
    front=remap(z,[(5,317),(10,317),(18,320),(34,320),(36,315),(46,313),(60,252),(96,151)])
    occ=(A<=r)&(Y>=rear)&(Y<=front)&(z<=bonnet-np.maximum(A-56,0)*.49)
    sideV=remap(z,[(5,414),(28,348),(33,337),(38,324),(59,269),(95,156)])
    col=sample(sideU,sideV)
    # Mask white sheet background beyond the two overhangs. Keep the rocker stripe.
    col=choose(((Y<44)|(Y>282))&(z<25),rubber,col)
    col=choose((A<51)&(z<15),rubber,col)
    # Project the top face into the bonnet, retaining the flush headlight outlines.
    topU=262-(X-C)*1.95
    hood=sample(topU,hoodY)
    col=choose((Y>206)&(A<59)&(z>=bonnet-6),hood,col)
    col=choose((Y<=206)&(z>=57)&(A<=60),cream,col)
    # Front and rear use separate UV calibrations so the bumper, window and lights
    # agree even though the source images have different vertical proportions.
    backV=remap(z,[(5,919),(13,897),(16,889),(30,848),(33,838),(51,777),(57,759),(60,749)])
    back=sample(1048-(X-C)*3.02,backV)
    face=sample(270+(X-C)*2.94,remap(z,[(5,925),(29,852),(34,840),(44,794),(54,767)]))
    col=choose((Y<=rear+3)&(A<=r-1),back,col)
    col=choose((Y>=front-3)&(A<=r-1),face,col)
    col=choose((Y<=7)&(z>=34)&(z<=52)&(A>58),rubber,col)
    if z<25:
        col=choose((Y<=rear+4)&(A>=54),ink('201d32' if z>=20 else '100d21'),col)
        col=choose((Y>=front-5)&(A>=56),ink('151327'),col)
    if z<18:
        col=choose((Y<40),ink('0e0b1a'),col)
    # A continuous black fascia and brushed trim carry around the rear corners.
    if 18<=z<=33:
        c=['0a0915','161325','201c32','252237','41364a','a997a0','ffdfbc','d1b4b4','141124'][np.searchsorted([19,22,26,28,29,30,31,32],z)]
        col=choose((Y<rear+4)|((Y<31)&(A>=r-1)),ink(c),col)
    if 34<=z<=52:
        col=choose((Y<10),ink('191425' if z<50 else '352c40'),col)
    # Clean up the folded headlights and the painted edge of the front apron.
    if 37<=z<=52:
        lid=(Y>=282)&(Y<=310)&(A>=31)&(A<=54)&(z>=bonnet-2)
        col=choose(lid,ink('fff0dc'),col)
        col=choose(lid&((A==31)|(A==54)|(Y==282)|(Y>=308)),ink('473443'),col)
    if z<34:
        col=choose((Y>=312)&(A>=59),ink('1c1a2e'),col)
    if z<26:
        c=['242039','464056','0b0919','141323','28233b','40354a'][np.searchsorted([6,8,12,19,23],z)]
        col=choose((Y>=280)&(A>=55),ink(c),col)
    # Raked greenhouse. The projected pixels in the rear and front glass are
    # parameterised along the slope to avoid stripes on the steep liftback.
    if z>=55:
        half=remap(z,[(55,62),(60,60),(77,55),(91,48),(94,46),(96,40)])
        hatch=remap(z,[(55,9),(59,16),(62,21),(88,90),(92,102),(95,110),(96,118)])
        wind=remap(z,[(55,223),(64,218),(91,166),(94,155),(96,146)])
        cabin=(A<=half)&(Y>=hatch)&(Y<=wind)
        glass=sample(sideU,remap(z,[(55,274),(59,267),(89,173),(95,155),(96,155)]))
        # White A and C pillars, with dark rubber seals.
        glass=choose((Y<hatch+6)|(Y>wind-4),cream,glass)
        if z>=92:
            glass=sample(262-(X-C)*1.65,remap(Y,[(98,140),(109,152),(148,272),(161,280)]))
            glass=choose((A>=half-1),ink('dfad91'),glass)
            glass=choose((A>=half-3)&(A<half-1),cream,glass)
        if z<=93:
            rv=remap(Y,[(12,758),(20,744),(25,740),(93,656),(102,650),(108,643)])
            rw=remap(Y,[(12,58),(25,56),(70,49),(105,43)])
            hatchCol=sample(1047-(X-C)*remap(Y,[(14,2.70),(104,2.4)]),rv)
            # The dusk sky catches the sloped glass along the left edge.
            glint=(X-C)-rw*.8-(Y-65)*.27
            hatchCol=choose((glint>0)&(glint<6)&(Y>53),ink('d88769'),hatchCol)
            hatchCol=choose((glint>2)&(glint<5)&(Y>63),ink('ffcd90'),hatchCol)
            hatchCol=choose((glint>-4)&(glint<-2)&(Y>66),ink('bc7770'),hatchCol)
            hatchCol=choose((A>=rw-1)&(A<rw+1),dark,hatchCol)
            hatchCol=choose(A>=rw+1,cream,hatchCol)
            glass=choose(Y<=hatch+4,hatchCol,glass)
            fw=remap(Y,[(158,42),(219,57)])
            frontGlass=sample(262-(X-C)*1.91,remap(Y,[(154,276),(165,286),(218,385),(226,391)]))
            frontGlass=choose(A>=fw,dark,frontGlass)
            frontGlass=choose(A>=fw+2,cream,frontGlass)
            glass=choose(Y>=wind-3,frontGlass,glass)
        col=choose(cabin,glass,col)
        occ|=cabin
    v.occ[z]=occ
    v.rgb[z]=col

b=v.box
# Recessed wheels, rolled lips and side mirrors with a painted sky edge.
axles=[65,255]
for sign in (-1,1):
    def side(l,r,y,Y,z,Z,c):b(C+l*sign,C+r*sign,y,Y,z,Z,ink(c))
    side(56,66,188,194,59,62,'090819')
    side(64,75,187,193,61,68,'080715')
    side(65,74,188,192,69,69,'815963')
    side(65,74,187,187,63,67,'49435a')
    side(66,73,187,187,64,67,'192248')
    side(65,72,187,187,67,67,'8f7990')
    side(64,74,193,194,63,68,'181727')
    # Twin rectangular lenses. Use solid clusters so the mullion survives downsampling.
    side(24,62,3,15,35,51,'100c19')
    for l,r in [(26,43),(46,60)]:
        side(l,r,2,6,37,49,'680d26')
        side(l,r,2,3,44,48,'e60f2b')
        side(l+1,r-1,2,2,47,48,'ff3841')
        side(l+1,l+4,2,2,48,48,'ffab81')
        side(l,r,2,3,42,43,'290c1b')
        side(l,r,2,3,37,41,'ce4517')
        side(l+1,r-1,2,2,39,41,'ff841a')
        side(l+3,l+6,2,2,39,40,'ffd36b')
    side(61,64,4,15,35,50,'180c1c')
    side(61,64,5,13,44,48,'e31520')
    side(61,64,5,13,37,41,'ff831a')
    # Pinstripe and return of front indicator.
    side(60,62,296,304,36,38,'ff832c')
# Low satin black lip wing with a bronze rim; centre stays below the wiper.
b(26,134,10,18,57,61,dark)
b(24,136,6,18,61,63,ink('191727'))
b(24,136,6,8,63,64,ink('31283d'))
b(25,135,6,6,64,64,ink('b37972'))
b(25,135,9,17,64,64,ink('393042'))
b(27,133,12,16,64,64,ink('242036'))
# Inset licence plate. Maintain clear gaps between the tiny digits at race scale.
b(60,100,2,7,29,49,ink('0c0b18'))
b(63,97,1,4,30,45,ink('746374'))
b(64,96,1,2,31,44,ink('fff2d7'))
b(64,96,1,1,43,44,ink('d5c4b5'))
glyphs={'1':(2,6,2,2,7),'3':(7,1,7,1,7),'-':(0,0,7,0,0),
        '9':(7,5,7,1,7),'5':(7,4,7,1,7),'4':(5,5,7,1,1)}
for i,digit in enumerate('13-954'):
    for j,row in enumerate(glyphs[digit]):
        for k in range(3):
            if row&(4>>k):
                x=94-5*i-k
                b(x,x,1,1,40-j*2,41-j*2,ink('152532'))
# Undertray, single rolled tailpipe.
b(42,118,24,55,15,19,ink('0c0b19'))
for x in range(111,129):
    for z in range(7,20):
        r=np.hypot(x-119,z-13)
        if r<5.6:
            b(x,x,1,31,z,z,ink('483a4c' if x<115 else '20192a'))
            b(x,x,0,2,z,z,ink('060512' if r<4 else 'ffc699' if z>15 else '847789'))
# Period door lettering. Rendered again as a perspective decal for close-ups.
im=Image.new('L',(640,76))
ImageDraw.Draw(im).text((0,0),'藤原とうふ店 (自家用)',255,ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc',47))
letters=np.array(im.crop(im.getbbox()).resize((88,12),Image.Resampling.LANCZOS))
for j,i in zip(*np.where(letters>101)):
    for s in (-1,1):
        y=164+(44-i)*s
        x=np.where(v.occ[55-j,y])[0]
        v.set(x[-1] if s>0 else x[0],y,55-j,dark)
carve_wheel_wells(v,axles,(15,145),axis='y',radius=23,depth=19,z_center=21,liner_col=dark)
params=dict(export_normals=False,export_materials=False,export_emissive=False)
parts=[export_part(v,out,'body',pivot=(C,160,26),**params)]
for y in axles:
    for x in [16,129]:
        w=build_spinning_wheel(0,radius=21,width=16,style='alloy',axis='y')
        zz,yy,xx=np.indices(w.occ.shape)
        dist=np.hypot(zz-21,yy-22)
        # Bake the actual Watanabe rim from the side projection on each wheel.
        wheel=sample(702+(yy-22)*2.94,376-(zz-21)*2.94)
        tread=choose(((xx%4)==1),ink('090813'),ink('242035'))
        w.rgb[:]=choose((xx==0)|(xx==15),wheel,tread)
        w.rgb[(dist>19)&((xx==0)|(xx==15))]=dark
        parts.append(export_part(w,out,f'w{x}_{y}',origin=(x,y-22,0),pivot=(x+7.5,y,21),**params))
write_rig_manifest(out,parts,(W,L,H))

