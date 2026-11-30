"""Build the editable Zorp meadow (Blender 4.5)."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import pivot, oval, beam, stroke, plate, material, export_scene, vec, rng, sin, cos, pi
blue = material("Lake blue", "369fdc")
light = material("Belly", "b9eddc")
fin = material("Wing blue", "67c8e8")
dark = material("Ink", "203842")
ear = material("Inner ear", "b1cfd5")
ivory = material("Ivory", "fff0bb")
amber = material("Amber", "f29937")
pink = material("Blush", "df9c8e")
white = material("Glint", "fff9e9")
root = pivot("Zorp")
body_skin = oval("Body", (0,.77,0), (.61,.73,.54), blue, root)
oval("Bib", (0,.67,.39), (.45,.51,.19), light, root)
head = pivot("Head", (0,1.35,.08), root)
head_skin = oval("Cheeks", (0,.05,0), (.71,.61,.59), blue, head)
for side in (-1,1):
    oval("Round ear", (side*.46,.55,-.07), (.193,.268,.135), blue, head, (2,0,-side*23))
    oval("Ear lining", (side*.47,.56,.045), (.116,.175,.047), ear, head, (2,0,-side*23))
    oval("Eye white", (side*.263,.113,.494), (.145,.17,.077), white, head, (0,side*19,0))
    oval("Eye", (side*.251,.113,.552), (.096,.124,.055), dark, head, (0,side*17,0))
    oval("Eye glint", (side*.251-.028,.164,.599), (.029,.032,.014), white, head)
    oval("Cheek spot", (side*.453,-.067,.432), (.092,.047,.023), pink, head, (0,side*38,side*8))
    oval("Paw", (side*.344,.149,.158), (.226,.155,.284), blue, root)
    for j in range(2):
        oval("Toe", (side*.344+(j-.5)*.082,.135,.404), (.038,.033,.035), light, root)
    arm = pivot("ArmL" if side < 0 else "ArmR", (side*.475,.99,.19), root)
    oval("Foreleg", (side*.052,-.18,.049), (.133,.255,.154), blue, arm, (-18,0,side*9))
    wing = pivot("WingL" if side < 0 else "WingR", (side*.42,1.16,-.17), root)
    for j in range(3):
        oval("Wing feather", (side*(.19+j*.109),.088+j*.10,-.13-j*.116),
             (.131,.35-j*.013,.089), fin if j != 1 else blue, wing, (-30,0,-side*42))
    oval("Wing ridge", (side*.205,.183,-.03), (.105,.29,.09), fin, wing, (-24,0,-side*47))
oval("Muzzle", (0,-.101,.526), (.255,.132,.074), light, head)
oval("Nose", (0,-.021,.596), (.068,.038,.032), dark, head)
stroke("Smile", [(-.113,-.119,.588),(-.057,-.144,.597),(0,-.149,.601),(.06,-.141,.597),(.108,-.112,.59)],.011,dark,head)
tail = pivot("Tail", (0,.59,-.36), root)
tail_base = oval("Tail base", (0,.085,-.34), (.242,.225,.47), blue, tail, (7,0,0))
tail_tip = oval("Tail tip", (0,.161,-.662), (.165,.159,.273), blue, tail, (18,0,0))
# Fit the footprint of each spine to the actual blue mesh in its moving pivot.
bpy.context.view_layer.update()

def fitted_spike(name, skins, anchor, angle, length, radius):
    outward = vec((0, cos(angle*pi/180), -sin(angle*pi/180)))
    across = vec((1, 0, 0))
    along = outward.cross(across)
    sweep = (outward*.55 + vec((0, .72, -.62))).normalized()
    transforms = [(skin, skin.matrix_local.copy(), skin.matrix_local.inverted()) for skin in skins]

    def surface(point):
        start = point + 2*outward
        hits = []
        for skin, transform, inverse in transforms:
            hit, local, _, _ = skin.ray_cast(inverse @ start, inverse.to_3x3() @ -outward)
            if hit:
                hits.append(transform @ local)
        if not hits:
            raise ValueError(f"{name} misses its skin at {point}")
        # The two overlapping tail ovals share a single outer surface.
        return max(hits, key=lambda p: outward.dot(p))

    center = surface(anchor)
    # The buried first ring and flared blue base keep the orange tip seated.
    profile = [(-.14, 1.15), (.008, 1.07), (.105, .81), (.25, .66), (.64, .31), (.91, .085)]
    sides = 24
    vertices, faces = [], []
    for ring, (height, width) in enumerate(profile):
        for i in range(sides):
            a = i*2*pi/sides
            footprint = center + radius*width*(.84*cos(a)*across + sin(a)*along)
            vertices.append(surface(footprint) + length*height*sweep)
            if ring:
                k = ring*sides+i
                n = ring*sides+(i+1)%sides
                faces.append((k-sides, n-sides, n, k))
    tip = len(vertices)
    vertices.append(center + length*sweep)
    for i in range(sides):
        faces.append((tip-sides+i, tip-sides+(i+1)%sides, tip))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(blue)
    mesh.materials.append(amber)
    for face in mesh.polygons:
        face.material_index = int(face.index >= 2*sides)
        face.use_smooth = True
    spike = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(spike)
    spike.parent = skins[0].parent

for angle, length, radius in [(2,.21,.108),(26,.265,.126),(51,.29,.132),(76,.28,.127),(101,.24,.114)]:
    fitted_spike("Crown spine", [head_skin], head_skin.location, angle, length, radius)
fitted_spike("Back spine", [body_skin], body_skin.location, 66, .24, .111)
for z, length, radius in [(-.28,.18,.083),(-.54,.155,.071),(-.78,.12,.056)]:
    fitted_spike("Tail spine", [tail_base,tail_tip], vec((0,.32,z)), 0, length, radius)

# A common glade. Trees at the margins frame all four actions.
setroot = pivot("Meadow")
bark = material("Cinnamon bark","95715a")
leaves = [material("Walnut green","428e50"),material("Sage green","83b148"),material("Moss green","337c55")]
grass = [material("Sedge","4f943e"),material("New grass","84ac49"),material("Grass tips","b7bf5a")]
rock = [material("River stone","a3ac96"),material("Warm slate","b5ad94")]
for x,z,h in [(-4.35,-1.6,3.6),(4.65,-2.4,3.9),(-3.53,-4.8,2.8),(3.7,-5.4,3.1),(-6.7,-6,4.1),(6.3,-5.5,4.1)]:
    beam("Trunk",(x,0,z),(x+.10,h*.77,z),h*.053,h*.027,bark,setroot)
    for side, level in [(-1,.49),(1,.64)]:
        beam("Bough",(x+.055,h*level,z),(x+side*.48,h*(level+.19),z),.073,.032,bark,setroot)
    for dx,dy,dz,s,shade in [(-.43,.02,.12,.62,0),(.36,.19,.1,.7,1),(-.04,.52,-.08,.83,1),(.32,.35,-.18,.65,0),(-.25,.33,.28,.6,1)]:
        oval("Leaf crown",(x+dx,h*.78+dy,z+dz),(s*.86,s,s*.83),leaves[shade],setroot)
for x,z,s in [(-3.24,1.12,.54),(-2.92,1.21,.26),(3.51,.37,.65),(3.01,.51,.27),(-3.81,-2,.52),(2.92,-2.71,.33)]:
    oval("Stone",(x,.14*s,z),(s,s*.45,s*.6),rng.choice(rock),setroot,(7,rng.randrange(180),8))
for i in range(132):
    x,z = rng.uniform(-5.8,5.8), rng.uniform(-5.8,2.32)
    if (x/2.72)**2 + ((z-.09)/1.93)**2 < 1:
        continue
    h=rng.uniform(.075,.22)
    for j in range(3):
        dx=(j-1)*.059
        beam("Sedge blade",(x+dx*.35,-.014,z),(x+dx,h*rng.uniform(.63,1.18),z+.032),.026,.002,grass[i%3],setroot,5)
for x,z,s in [(-3.9,.21,.68),(3.95,-.11,.79),(-4.15,-2.3,.69),(3.85,-3.4,.84)]:
    for j in range(5):
        oval("Broad leaf",(x+(j-2)*.135,s*.31,z+.08*cos(j)),(.12,s*.48,.105),leaves[j%3],setroot,(-24+j*8,0,(2-j)*22))

# Young stems and folded flower heads can be opened independently.
flowers = pivot("Flowers")
stem = material("Stem","638353")
leaf = material("Leaf","65a73c")
petal = material("Coral petals","f37260")
petal2 = material("Apricot petals","ffae3e")
gold = material("Golden centers","d39435")
for i,(x,z,h) in enumerate([(-.38,.13,.87),(.06,-.12,1.27),(.47,.13,1.02)]):
    plant = pivot("Stem"+str(i),(x,0,z),flowers)
    stroke("Curved stem",[(0,0,0),(-.032,h*.48,.02),(0,h,0)],.028,stem,plant)
    for side,fraction in [(-1,.39),(1,.58)]:
        oval("Leaf",(side*.102,h*fraction,.025),(.088,.177,.041),leaf,plant,(9,0,-side*58))
    blossom=pivot("Bloom"+str(i),(0,h,0),plant)
    for j in range(8):
        a=j*pi/4
        oval("Silk petal",(.15*sin(a),.15*cos(a),.033),(.095,.158,.047),
             petal if i != 1 else petal2,blossom,(0,0,-j*45))
    oval("Pollen center",(0,0,.079),(.113,.111,.067),gold,blossom)
    for j in range(7):
        a=j*2*pi/7
        oval("Pollen grain",(.064*cos(a),.064*sin(a),.134),(.014,.014,.012),ivory,blossom)

# An embroidery stand holds a real shirt; the animal works across its pocket.
stand=pivot("Sewing")
cloth=material("Paprika linen","cd735d")
binding=material("Linen binding","f4c397")
pocketmat=material("Pocket","e59673")
wood=material("Beech","b38b61")
thread=material("Cotton thread","fee4ad")
for s in (-1,1):
    beam("Stand leg",(s*.65,0,-.12),(s*.65,1.73,-.16),.052,.052,wood,stand)
    beam("Stand foot",(s*.65,.061,-.43),(s*.65,.061,.17),.067,.067,wood,stand)
beam("Stand crossbar",(-.7,1.72,-.16),(.7,1.72,-.16),.055,.055,wood,stand)
shape=[(-.34,.45),(.34,.45),(.34,1.13),(.49,.99),(.66,1.23),(.39,1.48),(.20,1.54),
       (.13,1.44),(0,1.40),(-.13,1.44),(-.20,1.54),(-.39,1.48),(-.34,1.13)]
plate("Linen shirt",shape,.07,cloth,stand)
sleeve=pivot("Sleeve",(-.365,1.31,0),stand)
plate("Loose sleeve",[(.04,-.18),(-.125,-.32),(-.295,-.08),(-.025,.17),(.02,.13)],.067,cloth,sleeve)
stroke("Sleeve edge",[(-.255,-.101,.043),(-.133,-.274,.043)],.02,binding,sleeve)
for s in (-1,1):
    stroke("Hanging loop",[(s*.32,1.47,0),(s*.32,1.72,-.12),(s*.32,1.65,-.20)],.019,binding,stand)
    if s == 1: stroke("Cuff binding",[(s*.51,1.027,.043),(s*.63,1.22,.043)],.02,binding,stand)
stroke("Shirt collar",[(-.20,1.53,.044),(-.13,1.44,.05),(0,1.40,.05),(.13,1.44,.05),(.20,1.53,.044)],.021,binding,stand)
stroke("Shirt hem",[(-.32,.51,.042),(0,.50,.042),(.32,.51,.042)],.013,binding,stand)
patch=plate("Chest pocket",[(-.28,.93),(-.16,.86),(-.04,.93),(-.04,1.10),(-.28,1.10)],.026,pocketmat,stand)
patch.location=vec((0,0,.055))
for j in range(6):
    stitch=pivot("Stitch"+str(j),(-.343-j*.0074,1.15+j*.055,.048),stand)
    beam("Cotton stitch",(0,0,0),(.012,.027,0),.011,.011,thread,stitch)
needle=pivot("Needle")
beam("Tapestry needle",(0,0,0),(.12,.07,0),.014,.006,material("Needle","9cb6b1"),needle)
stroke("Thread loop",[(.015,.009,0),(-.12,.07,.065),(-.17,-.065,.05),(-.25,-.12,.02)],.012,thread,needle)
# Reference layout for opening the editable file.
flowers.location=vec((1.75,0,-.25))
stand.location=vec((-2.0,0,-.25))
needle.location=vec((-2.23,1.09,0))

export_scene("Zorp meadow","meadow")
