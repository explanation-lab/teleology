"""Build the four remaining animals, retaining the Pilot 1 palettes and silhouettes."""
from pathlib import Path
import sys
import bpy
from math import sqrt
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import pivot, oval, beam, stroke, plate, material, export_scene, vec, rng, sin, cos, pi

from fleece import grow_fleece

ink=material("Black walnut","253d42"); cream=material("Cream","fff3d6")
white=material("Pearl","fffdf4"); blush=material("Coral cheeks","f0a698")
def paint(name,hexcode): return material(name,hexcode)
def turned(name,rings,mat,parent,loc=(0,0,0)):
    vertices=[]; faces=[]; sides=32
    for y,rx,rz in rings:
        for i in range(sides):
            a=i*2*pi/sides
            vertices.append(vec((rx*sin(a),y,rz*cos(a))))
    for j in range(len(rings)-1):
        for i in range(sides):
            n=(i+1)%sides
            faces.append((j*sides+i,j*sides+n,(j+1)*sides+n,(j+1)*sides+i))
    faces.extend([tuple(reversed(range(sides))),tuple(range((len(rings)-1)*sides,len(rings)*sides))])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
    ob.parent=parent;ob.location=vec(loc);mesh.materials.append(mat)
    for poly in mesh.polygons:poly.use_smooth=True
    return ob

def blicket_tail(torso):
    # Two nested skins follow the same curved centerline from the rump to the tip.
    root = (-.23,.54,-.24)
    tail = pivot("BlicketTail", root, torso)
    controls = [vec(p) for p in [root,(-.50,.34,-.84),(-.99,.38,-.81),(-1.04,.87,-.65)]]
    skin = paint("Rose tail", "f56ea8")
    skin.node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value = .34
    inside = paint("Rose tail interior", "e94c94")
    rings, sides = 48, 24
    for name, mat, radius_scale, end in [("Tail skin",skin,1,1),("Tail interior",inside,.55,.964)]:
        vertices, faces, lengths = [], [], []
        for ring in range(rings+1):
            u = ring/rings
            t = end*u
            a,b,c,d = controls
            center = (1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t*t*c + t**3*d
            axis = ((1-t)**2*(b-a) + 2*(1-t)*t*(c-b) + t*t*(d-c)).normalized()
            across = axis.cross(vec((0,0,1))).normalized()
            along = axis.cross(across)
            radius = (.153-.059*t)*radius_scale*sqrt(max(0,1-(max(0,u-.84)/.16)**2))
            # One vertex closes the rounded tip without a flat end cap.
            count = 1 if ring==rings else sides
            for j in range(count):
                angle = 2*pi*j/sides
                vertices.append(center - controls[0] + radius*(cos(angle)*across+sin(angle)*along))
                lengths.append(u)
            if ring:
                for j in range(sides):
                    i=(ring-1)*sides+j; n=(ring-1)*sides+(j+1)%sides
                    faces.append((i,n,ring*sides) if ring==rings else (i,n,n+sides,i+sides))
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
        uv=mesh.uv_layers.new(name="Length along tail")
        for loop in mesh.loops:
            uv.data[loop.index].uv=(lengths[loop.vertex_index],.5)
        obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
        obj.parent=tail;mesh.materials.append(mat)
        for face in mesh.polygons:face.use_smooth=True

def face(root, width, height, depth, y, muzzle):
    for side in (-1,1):
        x=side*width
        oval("Ivory eye",(x,y,depth),(.12,.151,.077),cream,root,(0,side*16,0))
        oval("Eye",(x,y+.003,depth+.060),(.077,.103,.051),ink,root,(0,side*16,0))
        oval("Eye shine",(x-.018,y+.045,depth+.103),(.022,.025,.013),white,root)
        oval("Cheek",(side*width*1.55,y-.15,depth-.025),(.082,.040,.031),blush,root,(0,side*28,0))
    oval("Muzzle",(0,y-.17,depth+.025),(.175,.096,.07),muzzle,root)
    stroke("Smile",[(-.081,y-.166,depth+.095),(0,y-.194,depth+.103),(.081,y-.166,depth+.095)],.013,ink,root)
def limb(slug,root,pos,size,mat,rot=(0,0,0)):
    arm=pivot(slug,pos,root)
    oval("Pad",(0,-size[1]*.58,size[2]*.13),size,mat,arm,rot)
    return arm

# Dax is a low, orange, paddle-footed swimmer with a domed tiled shell.
dax=pivot("Dax",(-3.6,0,0))
orange=paint("Apricot","f39942"); rust=paint("Terra cotta","b95b2c")
honey=paint("Shell rim","eda451"); brown=paint("Chestnut","85402d")
oval("Dax body",(0,.61,-.05),(.70,.49,.83),orange,dax)
oval("Shell rim",(0,.76,-.19),(.76,.235,.81),honey,dax)
oval("Dome",(0,.85,-.22),(.715,.43,.77),brown,dax)
for i in range(7):
    ang=2*pi*i/7
    oval("Shell scute",(.45*cos(ang),1.106,-.22+.46*sin(ang)),(.167,.055,.179),rust,dax,(17*sin(ang),0,-17*cos(ang)))
oval("Crown scute",(0,1.255,-.22),(.239,.046,.231),honey,dax)
dhead=pivot("DaxHead",(0,.61,.56),dax)
oval("Dax head",(0,.14,.10),(.49,.39,.40),orange,dhead)
face(dhead,.185,.15,.438,.21,cream)
for side in (-1,1):
    for j,z in enumerate([.31,-.48]):
        limb("DaxFin"+str(j)+("L" if side<0 else "R"),dax,(side*.54,.40,z),(.27,.128,.27),rust,(0,-side*28,side*13))
oval("Dax tail",(0,.49,-.88),(.17,.14,.32),orange,dax,(18,0,0))
# Wug is green, with long ears, soft overlapping fur locks and buzzing wings.
wug=pivot("Wug",(-1.2,0,0))
green=paint("Fern","75ad51"); moss=paint("Moss","407753"); lime=paint("Fleece","b4cf79")
oval("Wug fleece",(0,.94,0),(.65,.65,.48),green,wug)
grow_fleece(wug)
for side in (-1,1):
    oval("Wug ear",(side*.28,1.61,-.035),(.116,.33,.098),moss,wug,(0,0,-side*12))
    oval("Ear center",(side*.28,1.64,.035),(.066,.21,.034),lime,wug,(0,0,-side*12))
    leg=limb("WugLeg"+str(side),wug,(side*.27,.39,.04),(.098,.19,.12),moss)
    oval("Wug shoe",(side*.01,-.285,.07),(.145,.095,.19),moss,leg)
    wing=pivot("WugWing"+("L" if side<0 else "R"),(side*.39,1.1,-.22),wug)
    for j in range(2):
        oval("Gauze wing",(side*(.17+j*.09),.14+j*.09,-.12-j*.10),(.12,.34,.065),paint("Mint wing","b8e0d2"),wing,(-18,0,-side*43))
    limb("WugArm"+str(side),wug,(side*.50,.86,.20),(.105,.176,.107),moss)
face(wug,.222,.16,.397,1.10,lime)
# Blicket has the rounded triangular outline of the original purple animal.
blicket=pivot("Blicket",(1.25,0,0))
lav=paint("Lilac","a675dc"); plum=paint("Plum","704ba2"); lilac=paint("Thistle","e3cdee")
torso=pivot("BlicketTorso",parent=blicket)
turned("Tapered mantle",[(.31,.31,.24),(.34,.51,.33),(.40,.66,.42),(.54,.71,.47),(.68,.67,.48),(.94,.56,.44),(1.18,.43,.37),(1.44,.30,.28),(1.66,.18,.18),(1.78,.106,.106),(1.82,.034,.036)],lav,torso)
oval("Blicket breast",(0,.68,.345),(.42,.23,.077),lilac,torso)
for side in (-1,1):
    limb("BlicketArm"+str(side),torso,(side*.55,.76,.10),(.132,.21,.138),plum)
    foot=pivot("BlicketFoot"+("L" if side<0 else "R"),(side*.40,.18,.14),blicket)
    oval("Blicket foot",(0,0,0),(.222,.154,.243),plum,foot)
    for j in range(3):
        oval("Violet warning spot",(side*(.46-j*.058),.79+j*.132,.363),(.046,.068,.025),plum,torso)
face(torso,.175,.16,.392,1.07,lilac)
blicket_tail(torso)
# Fep's round striped coat and rounded ears carry over from the item bank.
fep=pivot("Fep",(3.6,0,0))
rose=paint("Wild raspberry","ec7199"); berry=paint("Berry","a83e68"); sugar=paint("Petal","f7ccd5")
oval("Fep coat",(0,.89,0),(.66,.67,.56),rose,fep)
for side in (-1,1):
    oval("Fep ear",(side*.40,1.48,-.04),(.143,.179,.126),berry,fep,(0,0,-side*19))
    oval("Ear lining",(side*.40,1.48,.058),(.086,.105,.03),sugar,fep,(0,0,-side*19))
    oval("Fep foot",(side*.30,.16,.10),(.192,.148,.21),berry,fep)
    limb("FepArm"+str(side),fep,(side*.51,.79,.13),(.135,.196,.147),rose)
for j,y in enumerate([.59,.73]):
    r=sqrt(1-((y-.89)/.67)**2)
    pts=[(.66*r*sin(t),y,.56*r*cos(t)+.005) for t in [-1.36,-.90,-.45,0,.45,.9,1.36]]
    stroke("Fep stripe",pts,.025,berry,fep)
face(fep,.213,.16,.493,1.06,sugar)
export_scene("Willow Valley animals","animals")
