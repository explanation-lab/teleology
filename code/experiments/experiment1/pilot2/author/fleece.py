"""Build a curved two-layer groom that survives ordinary glTF export."""
import math
import random
import bpy
from mathutils import Vector
from sculpt import vec, pivot, material


def grow_fleece(parent):
    rand = random.Random(318)
    verts, faces, tones, normals = [], [], [], []
    # Overlapping bands let the ruffle travel from the cheek to the rear outline.
    waves = [[], [], []]
    shades = [(0.038, .142, .051), (.072, .255, .073), (.105, .33, .080),
              (.16, .39, .10), (.225, .43, .105), (.28, .47, .125)]
    # Each tuft shares a direction, with finer guard hairs fanning across its tip.
    for i in range(3100):
        y = 1 - 2*(i + .5)/3100
        phi = i*2.39996323 + rand.uniform(-.025, .025)
        radius = math.sqrt(1-y*y)
        x, z = radius*math.sin(phi), radius*math.cos(phi)
        root = Vector((.65*x, .94+.65*y, .48*z))
        normal = Vector((x/.65, y/.65, z/.48)).normalized()
        across = Vector((math.cos(phi), 0, -math.sin(phi)))
        down = across.cross(normal).normalized()
        if down.y > 0: down.negate()
        curl = .4*math.sin(4*phi+5*y) + rand.uniform(-.24, .24)
        # Leave a short velvet mask around the eyes, cheeks and muzzle.
        mask = max(0, min(1, (z-.48)*4)) * max(0, min(1, (y+.22)*6))
        if mask > .975:
            continue
        length = rand.uniform(.105,.19)*(1-.91*mask)
        tint = rand.choice(shades)
        def angle_from(angle):
            return math.atan2(math.sin(phi-angle), math.cos(phi-angle))
        # Preserve the shorter, denser underfur in the original resting coat.
        undercoat = max(math.exp(-((angle_from(.98+.22*u)/.39)**2
                                    + ((root.y-.69-.50*u)/.17)**2)) for u in (0,.5,1))
        band_weights = []
        for angle in (.88,1.73,2.58):
            delta = angle_from(angle+.30*(root.y-.94))
            weight = math.exp(-((delta/.73)**2 + ((root.y-1.01)/.63)**4))
            band_weights.append(weight)
        for hair in range(4):
            base = root + across*rand.uniform(-.014,.014) + down*rand.uniform(-.013,.013) - normal*.005
            span = length*rand.uniform(.72,1.22)
            wave = curl+rand.uniform(-.22,.22)
            width = rand.uniform(.0038,.0075)*(1-.50*mask)
            inner = undercoat if hair == 0 else 0
            span *= 1-.42*inner
            width *= 1+.45*inner
            # Wrap each ribbon around the local surface rather than facing the camera.
            idx = len(verts)
            for j,t in enumerate((0,.16,.33,.51,.70,.86,1) if max(band_weights)>.014 else (0,.33,.70,1)):
                center = base + span*(normal*(.75*t-.40*t*t) + down*(.45*t+.58*t*t) + across*(wave*t*t))
                w = width*(1-t**1.55) if t<1 else width*.045
                for side in (-1,1):
                    verts.append(vec(center+across*w*side))
                    for offsets,weight in zip(waves,band_weights):
                        if hair and t and weight > .014:
                            # The tips catch the air. Roots stay attached and short
                            # fibres move less, leaving a visible bed beneath the locks.
                            arch = math.sin(math.pi*t)
                            bend = normal*(.54*t+.16*arch) + across*((.81+.22*wave)*t**1.4) - down*(.44*t)
                            flex = .23 if hair == 1 else 1
                            offsets.append((len(verts)-1, vec(span*bend*weight*flex)))
                    normals.append(vec((normal + down*(.14*t)).normalized()))
                    light = .74+.57*t
                    tones.append(tuple(c*light for c in tint)+(1,))
                if j:
                    k=idx+2*j
                    faces.append((k-2,k,k+1,k-1))
    mesh = bpy.data.meshes.new("Combed fleece strands")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for face in mesh.polygons: face.use_smooth = True
    mesh.normals_split_custom_set_from_vertices(normals)
    color = mesh.color_attributes.new(name="FibreTint", type='BYTE_COLOR', domain='POINT')
    color.data.foreach_set("color", [channel for tint in tones for channel in tint])
    ob = bpy.data.objects.new("Wug guard hairs",mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = pivot("WugCoat",parent=parent)
    ob.shape_key_add(name="Basis")
    for name,offsets in zip(("RuffLift","FlankLift","BackLift"),waves):
        key=ob.shape_key_add(name=name)
        for index,offset in offsets:
            key.data[index].co += offset
    mat = material("Brushed fleece","ffffff")
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shade = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    shade.layer_name = color.name
    mat.node_tree.links.new(shade.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = .9
    mesh.materials.append(mat)
