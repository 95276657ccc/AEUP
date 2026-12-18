"""Original RS fastback and GT rally saloon voxel rigs. Axes match the white 86."""
from pathlib import Path
import sys
import numpy as np
sys.path.insert(0,str(Path('vendor/sprite-stacking/skills/sprite-stacking/scripts').resolve()))
from articulate import VoxelVolume, build_spinning_wheel, carve_wheel_wells, export_part, write_rig_manifest

def ink(h):
    return tuple(bytes.fromhex(h))
night=ink('100f23')
black=ink('090816')
chrome=ink('b4b1c5')
amber=ink('ff9638')
ivory=ink('fff2c9')
Y,X=np.indices((321,161))
A=abs(X-80)

def profile(coord,*points):
    return np.interp(coord,*zip(*points))

def make(gt):
    out=Path('assets')/('gt' if gt else 'rs')
    out.mkdir(exist_ok=True)
    v=VoxelVolume(161,321,103)
    if gt:
        axes=(54,264)
        radius=22
        width=profile(Y,(0,56),(9,63),(40,65),(83,65),(113,62),(221,62),(245,65),(295,65),(320,57))
        belt=profile(Y,(0,56),(10,61),(66,62),(195,64),(233,61),(300,55),(320,52))
        roof=profile(Y,(40,60),(86,96),(98,100),(165,100),(179,97),(229,61))
        roof_half=profile(Y,(40,55),(97,47),(166,47),(230,56))
        paint=['101632','12234a','163c86','195cbc','278ce9','63c2ff','b0ecff']
    else:
        axes=(68,252)
        radius=21
        width=profile(Y,(0,49),(12,63),(48,69),(83,68),(118,62),(204,61),(239,66),(274,68),(305,61),(320,43))
        belt=profile(Y,(0,48),(14,57),(66,60),(117,56),(202,53),(257,50),(295,41),(320,31))
        roof=profile(Y,(20,48),(66,70),(109,84),(125,86),(143,86),(164,83),(222,52))
        roof_half=profile(Y,(20,56),(83,46),(118,41),(157,41),(220,54))
        paint=['30112a','651830','aa1e30','e7292e','ff4931','ff8351','ffce8d']
    pal=np.array([ink(c) for c in paint],dtype=np.uint8)
    def box(x,x1,y,y1,z,z1,color):
        v.box(80+x,80+x1,y,y1,z,z1,color)
    def pair(x,x1,*args):
        box(x,x1,*args)
        box(-x1,-x,*args)
    # The GT has a flat deck, squared-off shoulders and upright glass. The RS has
    # a single continuous curved canopy, sculpted haunches and a tapered nose.
    arch=np.minimum(abs(Y-axes[0]),abs(Y-axes[1]))
    # Broken silhouettes of the ridge and sky reflected in the enamel.
    sky=2*np.sin(X*.27+Y*.032)+np.cos(Y*.11)+np.floor(np.sin(X*.74)*1.4)
    for z in range(5,101 if gt else 87):
        flank=width-profile(z,(5,4),(12,1),(20,0),(45,0),(57,3),(66,5))
        front=320-max(0,z-(49 if gt else 28))*(.7 if gt else 1.55)
        back=max(0,15-z, (z-(53 if gt else 47))*.65)
        deck=belt-np.maximum(0,A-52)*(.23 if gt else .42)
        shell=(A<=flank)&(Y>=back)&(Y<=front)&(z<=deck)
        col=v.rgb[z]
        col[:]=pal[1 if z<17 else 2 if z<32 else 3]
        col[(A<=flank-2)&(z>=deck-3)]=pal[4]
        col[(A>=flank-2)&(z>=deck-4)]=pal[5]
        col[(A>43)&(A<46)&(z>=deck-3)]=pal[5]
        col[(A>flank-2)&(arch<27)&(z>29)]=pal[4]
        lip=np.hypot(arch,z-radius)
        col[(lip>radius+3)&(lip<radius+5)&(A>57)]=pal[5]
        col[(lip>radius+5)&(lip<radius+6)&(A>57)]=pal[2]
        col[(A>59)&(z>39)&(z<44+np.sin(Y*.08)*1.3)]=pal[2]
        col[(A>59)&(z>=47)&(z<49)&(Y>103)&(Y<210)]=pal[4]
        upper=(z>=deck-2)&(A<52)
        col[upper&(X<53)]=pal[5]
        col[upper&(abs(X-52-Y*.023)<1.3)]=pal[6]
        col[upper&(abs(A-38)<1.1)]=pal[2]
        col[upper&(A>47)]=pal[3]
        if z<=10:
            col[:]=night if z<10 else pal[5]
        if z in (15,16,32,33):
            col[A>54]=pal[1] if z%2 else pal[4]
        # Distinct sill graphics, panel seams and door hardware.
        side=(A>57)&(Y>axes[0]+25)&(Y<axes[1]-25)
        if gt:
            col[side&(abs(z-17-(Y-120)*.07)<2)]=amber
            col[side&((Y==91)|(Y==158)|(Y==226))&(z>16)]=pal[1]
            if 49<=z<=51:col[side&(((Y>96)&(Y<108))|((Y>163)&(Y<175)))]=night
        else:
            col[side&(abs(z-25+(Y-120)*.25)<5)&(Y<151)]=night
            col[side&(abs(z-31+(Y-120)*.25)<1)&(Y<151)]=pal[5]
            col[side&((Y==116)|(Y==207))&(z>14)]=pal[1]
            if 45<=z<=46:col[side&(Y>122)&(Y<136)]=black
        # Side windows taper towards the roof. Liftback glass is cut from one
        # continuous surface so the glint follows its curvature in all views.
        base=60 if gt else 51
        cap=100 if gt else 86
        half=np.minimum(width-4,roof_half+np.maximum(0,cap-z)*.32)
        canopy=(z>base)&(A<=half)&(z<=roof)&(Y>=(40 if gt else 20))&(Y<=(229 if gt else 222))
        if z>base:
            glass=canopy&(z>deck+.1)
            top=z>=roof-2
            rear=Y<(91 if gt else 113)
            nose=Y>(169 if gt else 155)
            pane=top&(nose|rear)&(A<half-4)
            windows=glass&(~top|pane)
            col[glass]=pal[4]
            col[glass&(A>half-2)]=pal[5]
            col[windows]=ink('141832')
            col[windows&(z>base+8)]=ink('212c50')
            col[windows&(z>cap-11)]=ink('344472')
            col[windows&(X<80)&top]=ink('273761')
            ref=X+Y*.30-z*.21
            col[windows&((abs(ref-78)<4)|(abs(ref-88)<1))]=ink('475884')
            col[windows&(A>half-7)&top]=ink('e09b83')
            col[windows&(A<half-6)&(A>half-8)&top]=night
            pillar=(abs(Y-(158 if gt else 121))<3)|(Y<(87 if gt else 90)-.5*(cap-z))|(Y>(171 if gt else 160)+1.25*(cap-z))
            col[windows&~top&pillar]=night
            col[windows&~top&(Y<90-.6*(cap-z))]=pal[3]
            col[windows&(z<=deck+2)]=black
            if not gt:
                col[glass&top&~rear&~nose&(A<half-4)]=ink('1e1b31')
            else:
                col[pane&rear&(z%6==1)]=ink('333758')
            reflection=windows&(top|~pillar)
            col[reflection&(abs(X-80)<25)&top]=ink('0e142b')
            col[reflection&top&(abs(X-80)<20)&(z-4<base+11+sky)]=ink('202953')
            col[reflection&top&(z<base+8+sky)]=ink('0a0e23')
            col[reflection&top&(abs(A-30-.11*(cap-z))<4)]=ink('393b68')
            col[reflection&top&(abs(A-31-.11*(cap-z))<1.4)]=ink('67648b')
            col[reflection&top&(X>105)&(A>half-10)]=ink('e08a67')
            col[reflection&top&(X>105)&(A>half-8)]=ink('ffd5a6')
            col[reflection&~top&(z<base+10+sky)]=ink('12102a')
            col[reflection&~top&(abs(Y+z*.6-185)<3)]=ink('565681')
            col[reflection&~top&(abs(Y+z*.6-184)<1)]=ink('f5b48c')
            col[glass&top&~nose&~rear&(X<49)]=pal[5]
            col[glass&top&~nose&~rear&(X==48)]=pal[6]
            shell|=canopy
        v.occ[z]=shell
    # Mirror stalks, arch lips and exhaust. Each model has its own body and wheels.
    pair(55,71,198,202,55,59,black)
    pair(65,74,194,201,58,64,pal[3])
    pair(65,74,194,194,59,63,night)
    pair(66,73,195,201,65,65,pal[5])
    box(-49,49,2,8,8,16,night)
    pair(33,44,0,13,7,15,chrome)
    pair(34,43,0,1,8,14,black)
    if gt:
        # Tall twin-plane wing, amber-ended tail strips, a hood intake and four fog lamps.
        pair(42,47,16,26,60,78,pal[2])
        pair(43,46,15,15,60,78,pal[5])
        box(-60,60,9,24,78,81,pal[3])
        box(-60,60,9,10,81,82,pal[6])
        pair(59,62,8,27,74,84,pal[4])
        pair(59,62,8,27,84,84,pal[6])
        box(-29,29,0,6,40,53,night)
        pair(25,61,1,10,35,55,black)
        for z in [37,47]:
            pair(27,59,0,3,z,z+6,ink('bf1534'))
            pair(28,58,0,1,z+4,z+5,ink('ff5261'))
        pair(49,59,0,2,38,42,amber)
        pair(27,38,0,1,38,42,ivory)
        box(-12,12,0,0,48,49,chrome)
        box(-17,17,233,267,59,64,pal[3])
        box(-18,18,239,267,65,67,pal[5])
        box(-15,15,266,268,60,64,black)
        for y in [246,253,260]:pair(30,43,y,y+2,60,61,night)
        box(-58,58,317,320,35,50,night)
        pair(24,55,319,320,37,48,ivory)
        pair(27,53,320,320,37,40,ink('94b7d4'))
        pair(53,58,318,320,37,47,amber)
        for j in [38,42,46]:box(-20,20,320,320,j,j,ink('555a75'))
        box(-30,30,319,320,15,29,black)
        for x in (35,49):
            for u in range(-6,7):
                h=int((36-u*u)**.5)
                pair(x+u,x+u,319,320,23-h,23+h,amber if h>=4 else ivory)
    else:
        # Flush ducktail, twin round lenses per side, a split diffuser and pop-ups.
        box(-57,57,3,17,51,56,pal[3])
        box(-59,59,2,14,57,59,pal[4])
        box(-58,58,2,4,59,60,pal[6])
        box(-55,55,0,10,31,49,night)
        box(-56,56,0,1,48,48,ink('592437'))
        for x in (31,48):
            for u in range(-7,8):
                for dz in range(-7,8):
                    d=u*u+dz*dz
                    if d>49:continue
                    c='ffb183' if d<=6 else 'a4132b' if d<17 else 'ff344d' if d<37 else '710e2b'
                    pair(x+u,x+u,0,1,40+dz,40+dz,ink(c))
        for x in (12,22,29):pair(x,x+1,0,13,6,14,ink('322338'))
        box(-39,39,318,320,15,24,night)
        for z in (16,19,22):box(-36,36,320,320,z,z,ink('4a3046'))
        box(-5,5,314,315,33,34,chrome)
        pair(42,53,315,317,21,24,amber)
        pair(31,53,267,291,42,55,pal[2])
        pair(30,54,270,290,55,57,pal[4])
        pair(31,53,290,292,43,54,black)
        pair(33,51,292,293,45,52,ivory)
        pair(33,51,293,293,45,46,chrome)
        pair(16,19,237,265,50,52,night)
        pair(23,26,237,265,50,52,night)
    box(-28,28,0,0,31 if gt else 29,31 if gt else 29,pal[4])
    box(-7,7,0,0,47 if gt else 41,48 if gt else 42,chrome)
    pair(40,45,1,3,24,26,pal[4])
    # Low plate with distinct digit clusters.
    box(-17,17,0,2,17,30,black)
    box(-15,15,0,0,18,28,ivory)
    for i,glyph in enumerate(([7,1,7,4,7],[5,5,7,1,1],[7,5,5,5,7],[7,5,7,5,7]) if gt else
                              ([7,5,7,1,7],[7,4,7,1,7],[7,1,7,4,7],[7,1,1,1,1])):
        for j,row in enumerate(glyph):
            for k in range(3):
                if row&(4>>k):
                    x=12-i*7-2*k
                    box(x-1,x,0,0,26-2*j,27-2*j,night)
    carve_wheel_wells(v,axes,(10,150),axis='y',radius=radius+2,depth=24,z_center=radius,liner_col=night)
    opts=dict(export_normals=False,export_materials=False,export_emissive=False)
    parts=[export_part(v,out,'body',pivot=(80,160,26),**opts)]
    wheel=build_spinning_wheel(0,radius=radius,width=18,style='sport',axis='y')
    z,y,x=np.indices(wheel.occ.shape)
    d=np.hypot(z-radius,y-radius-1)
    angle=np.arctan2(z-radius,y-radius-1)
    face=(x==0)|(x==17)
    wheel.rgb[face]=ink('1a1622')
    wheel.rgb[face&(d<17)]=ink('36344b')
    spokes=np.cos(angle*(10 if gt else 5))>(.50 if gt else .26)
    wheel.rgb[face&(d<15)&spokes]=ink('efb44f') if gt else chrome
    wheel.rgb[face&(d>=15)&(d<17)]=ink('fcdc84') if gt else ivory
    wheel.rgb[face&(d>=12)&(d<14)&~spokes]=night
    wheel.rgb[face&(d>=17)&(d<18)]=ink('5a4861')
    wheel.rgb[face&(d>6)&(d<15)&(np.cos(angle*(10 if gt else 5))>.94)]=ivory
    wheel.rgb[face&(d<5)]=ink('70616a')
    wheel.rgb[face&(d<3)]=night
    half=65 if gt else 68
    for y0 in axes:
        for x0 in (80-half,80+half-17):
            parts.append(export_part(wheel,out,f'w{x0}_{y0}',origin=(x0,y0-radius-1,0),
                                     pivot=(x0+8.5,y0,radius),**opts))
    write_rig_manifest(out,parts,(161,321,103))

if __name__=='__main__':
    make(False)
    make(True)
