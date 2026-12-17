"""Sculpt the AE86 directly on Daniel White's horizontal sprite stack grid."""
import sys, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageFont, ImageDraw, ImageColor
sys.path.insert(0,str(Path('vendor/sprite-stacking/skills/sprite-stacking/scripts').resolve()))
from articulate import VoxelVolume, carve_wheel_wells, build_spinning_wheel, export_part, write_rig_manifest
out=Path('assets')
v=VoxelVolume(99,213,66)
def c(s): return ImageColor.getrgb('#'+s)
ink,black,trim,grey,silver,white,light,warm,hot=map(c,'0c0b1b 17152a 302d48 646186 a7a6c5 e6e3ed fffcea ffb287 fff1b3'.split())
b=v.box
# The near side is cool porcelain. The upper edges catch the sun.
for y in range(2,211):
    t=max(0,7-y,y-204)
    x=7+round(t*.62)
    h=round(np.interp(y,[2,14,70,143,190,210],[42,44,44,42,38,35]))
    b(x+2,96-x,y,y,6,9,ink)
    b(x+1,97-x,y,y,10,14,trim)
    b(x,98-x,y,y,15,24,black)
    b(x,98-x,y,y,22,22,grey)
    b(x,98-x,y,y,24,24,ink)
    b(x,98-x,y,y,25,h-3,white)
    b(x,98-x,y,y,25,26,silver)
    b(x,98-x,y,y,30,31,black)
    b(x,98-x,y,y,h-3,h-2,light)
    b(x+1,97-x,y,y,h-1,h-1,warm)
    b(x+2,96-x,y,y,h,h,light)
    if 146<=y<=200:
        b(14,84,y,y,h,h,silver)
        b(15,83,y,y,h,h,white)
        b(18,80,y,y,h,h,light)
# Greenhouse: raked windscreen, sloping liftback and divided rear quarters
for z in range(43,65):
    q=z-43
    a=round(12+q*2.22)
    f=round(149-q*1.55)
    x=10+round(.36*q)
    if q>18: x+=q-18; a+=q-18; f-=q-18
    b(x,98-x,a,f,z,z,ink if q<20 else white)
    if q<20:
        b(x+2,96-x,a,a+4,z,z,ink)
        b(x+3,95-x,f-4,f,z,z,ink)
        if 1<q<18:
            for i in range(x+5,94-x):
                # Reflected sky, rear demister lines and a single wiper
                r=(i+q*2)
                glass='242441' if q<5 else '363258' if q<10 else '53436b' if q<15 else '946079'
                if 25<r<35 or 85<r<89: glass='735577' if q<10 else 'bc7884'
                if q%4==0: glass='363050'
                if (q==3 and 48<i<76) or (q==4 and 47<i<56):glass='181527'
                b(i,i,a,a+3,z,z,c(glass))
                b(i,i,f-2,f,z,z,c('373655' if r<55 else '865d79' if r<85 else 'ff9a7a'))
        for i in (x,98-x):
            b(i,i,a+5,f-5,z,z,ink)
            if 1<q<18:
                for y in range(a+10,f-7):
                    if 79<=y<=83 or 86<=y<=87:continue
                    val=y-q
                    g='21203c' if q<10 else '343153'
                    if val<50 or 99<val<112 or 114<val<118:g='484164' if q<11 else '725173'
                    if q<=3:g='19172c'
                    b(i,i+(2 if i<49 else -2),y,y,z,z,c(g))
        for u in (x,98-x): b(u,u+(2 if u<49 else -2),a,a+4,z,z,light)
    else:
        b(x,98-x,a,f,z,z,warm if q==20 else white)
        b(x+3,95-x,a+1,f-1,z,z,light)
b(24,74,65,111,65,65,light)
# Black surrounds, sculpted doors, handles, mirrors, marker lights
for sign in (-1,1):
    def side(i,j,y,Y,z,Z,col):
        l,r=sorted((49+sign*i,49+sign*j)); b(l,r,y,Y,z,Z,col)
    for y in (75,143):
        side(42,42,y,y,12,40,grey)
    side(41,42,80,88,36,37,black)
    side(42,42,80,87,37,37,trim)
    side(42,42,81,81,34,34,grey)
    side(42,42,63,72,11,13,grey)
    side(40,42,135,142,42,44,ink)
    side(42,48,134,139,44,48,black)
    side(42,47,134,139,49,49,grey)
    side(43,47,134,134,45,47,silver)
    side(38,42,194,198,32,33,c('ff812b'))
    side(40,42,6,15,32,38,c('8c183f'))
    side(41,42,6,14,35,37,c('ff332d'))
    # raised pop-up headlights
    for y in range(185,203):
        h=38+(y-185)//2
        side(19,37,y,y,37,h-1,ink);side(19,37,y,y,h,h,silver)
        side(19,37,y,y,h,h+1,light)
    side(20,36,202,203,37,45,trim)
    side(21,35,204,204,38,44,hot)
    side(22,34,204,204,40,44,light)
    side(22,35,204,204,43,43,c('ffffff'))
    side(25,33,207,211,14,21,c('ec7824'))
    side(26,32,211,212,15,20,c('ffde5d'))
    side(27,39,207,211,29,32,c('ff712b'))
# Rear skirt and bumper
b(10,88,0,6,11,22,black);b(10,88,0,6,20,21,grey);b(11,87,1,5,9,10,ink)
b(9,89,1,4,23,31,white);b(10,88,1,3,23,24,silver)
b(9,89,1,4,31,39,ink)
for x in (10,63):
    b(x,x+25,0,2,32,38,c('8f1738'))
    b(x,x+25,0,0,33,37,c('f62434'))
    b(x,x+25,0,0,36,37,c('ff7851'))
    b(x,x+25,0,0,34,34,c('b11431'))
    for i in [7,18]: b(x+i,x+i,0,0,32,37,c('a41330'))
    i=x+(1 if x==10 else 19)
    b(i,i+5,0,0,35,37,c('ff9b39'))
    i=x+(20 if x==10 else 1)
    b(i,i+4,0,0,33,34,c('ffe4c9'))
b(37,61,0,1,32,38,black)
b(9,89,2,4,40,42,silver)
b(10,88,2,4,42,42,light)
# ducktail
b(10,88,3,9,43,45,ink);b(9,89,1,8,46,47,trim);b(9,89,1,8,48,48,c('946579'))
b(10,88,1,1,47,47,black)
# Exhaust
for x in range(68,75):
    for z in range(5,12):
        r=math.hypot(x-71,z-8)
        if r<3.25:b(x,x,0,9,z,z,ink if r<2.25 else grey if z<9 else silver)
# Grille and lower lip
b(10,88,208,212,9,13,ink);b(9,89,209,212,22,24,grey)
b(11,87,209,211,25,28,light);b(23,75,209,211,29,34,ink)
b(26,72,211,211,30,30,trim);b(24,74,210,211,34,34,grey)
b(30,68,210,212,13,21,ink);b(30,68,212,212,15,15,trim)
for x in (24,55): b(x,x+18,211,212,32,32,silver)
# Hand-lettered plate numerals, labels and door livery
def bitmap(s,font,size,w,h):
    im=Image.new('L',(500,70))
    ImageDraw.Draw(im).text((0,0),s,255,ImageFont.truetype('C:/Windows/Fonts/'+font,size))
    return np.array(im.crop(im.getbbox()).resize((w,h),Image.Resampling.LANCZOS))
for y in (0,212):
    b(39,59,y,y,20,30,ink)
    b(40,58,y,y,21,29,light)
    for j,row in enumerate(('111011101110111','100010100010100','111010101110111','101010100010101','111011101110111')):
        for i,n in enumerate(row):
            if n=='1': v.set(57-i-(i//6 if i<12 else 2),y,26-j,black)
    for x in (44,45,47,48,50,52,53):v.set(x,y,28,grey)
for j,i in zip(*np.where(bitmap('TRUENO','arialbd.ttf',32,21,4)>105)): v.set(59-i,0,37-j,silver)
for j,i in zip(*np.where(bitmap('藤原とうふ店 (自家用)','YuGothB.ttc',36,61,8)>89)):
    v.set(91,140-i,40-j,ink);v.set(7,78+i,40-j,ink)
axles=[45,167]
carve_wheel_wells(v,axles,(7,91),axis='y',radius=16,depth=12,z_center=15,liner_col=ink)
params=dict(export_normals=False,export_materials=False,export_emissive=False)
parts=[export_part(v,out,'body',pivot=(49,106,19),**params)]
for y in axles:
    for x in [7,82]:
        w=build_spinning_wheel(0,radius=15,width=10,style='alloy',axis='y')
        for j,z in zip(*np.where(w.occ[:,:,0])):
            t=math.atan2(j-15,z-16);r=math.hypot(j-15,z-16)
            col=ink if r>11 else (silver if j>14 else grey) if r>9.7 else black
            if 3<=r<=9 and math.cos(8*t)>.12:col=grey if j>15 else trim
            if r<2.5: col=grey if r>1 else ink
            for i in [0,9]: w.set(i,z,j,col)
        parts.append(export_part(w,out,f'w{x}_{y}',origin=(x,y-16,0),pivot=(x+4.5,y,15),**params))
write_rig_manifest(out,parts,(99,213,66))


