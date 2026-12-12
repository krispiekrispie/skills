"""Headless Blender 3D scene template (free, local). Edit the CONFIG block, keep the rest.
Run via:  node studio.mjs clip blender <project> blender_scene.py [--format 9:16] [--quality draft|final]
Or:       blender -b --factory-startup -P blender_scene.py -- --out out.mp4 --format 9:16 --quality draft
Works on Blender 4.0 - 5.x. Linux/CI without GPU: Cycles CPU (default). macOS Apple Silicon: pass --engine eevee (fast, Metal).
"""
import argparse, math, sys
import bpy

# ------------------------------ CONFIG (edit me) ------------------------------
DURATION_S = 4.0
FPS = 30
BG = "#1B1040"            # world colour
GROUND = "#3B2A7A"
HERO = "#FB923C"          # hero body colour
ACCENT = "#22D3EE"        # props colour
CAMERA_ORBIT_DEG = 40     # total camera sweep over the clip
OUTLINE = True            # cartoon outlines (Freestyle)
# -------------------------------------------------------------------------------

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--format", default="9:16", choices=["9:16", "16:9", "1:1"])
ap.add_argument("--quality", default="draft", choices=["draft", "final"])
ap.add_argument("--engine", default="cycles", choices=["cycles", "eevee", "workbench"])
ap.add_argument("--frames", type=int, default=0, help="render only the first N frames (quick check)")
ap.add_argument("--scale", type=int, default=0, help="resolution %% override (default 50 draft / 100 final)")
a = ap.parse_args(argv)

def rgb(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4  # sRGB -> linear
    return (f(c[0]), f(c[1]), f(c[2]), 1.0)

def mat(name, hexcol, rough=0.45, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(hexcol); b.inputs["Roughness"].default_value = rough
    if emit:
        for k in ("Emission Color", "Emission"):
            if k in b.inputs: b.inputs[k].default_value = rgb(hexcol); break
        if "Emission Strength" in b.inputs: b.inputs["Emission Strength"].default_value = emit
    return m

def sphere(name, loc, scale, material, seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    bpy.ops.object.shade_smooth(); o.data.materials.append(material); return o

# reset scene
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, int(DURATION_S * FPS)

# world
sc.world = bpy.data.worlds.new("W"); sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[0].default_value = rgb(BG)
sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.7

# ground
bpy.ops.mesh.primitive_circle_add(vertices=64, radius=6, fill_type="NGON", location=(0, 0, 0))
g = bpy.context.active_object; g.data.materials.append(mat("ground", GROUND, 0.8))

# hero (blob character)
body_m, white, ink = mat("hero", HERO, 0.4), mat("white", "#FFFFFF", 0.3), mat("ink", "#1F1A2E", 0.4)
hero = sphere("hero", (0, 0, 1.1), (1, 0.95, 1.1), body_m)
def child(o, loc):  # children live in the hero's LOCAL space (hero radius = 1, front = -Y)
    o.parent = hero; o.location = loc; return o
for s in (-1, 1):
    child(sphere(f"eye{s}", (0, 0, 0), (0.2, 0.12, 0.24), white, 24), (0.36 * s, -0.9, 0.36))
    child(sphere(f"pupil{s}", (0, 0, 0), (0.09, 0.06, 0.12), ink, 16), (0.36 * s, -0.99, 0.36))
    sphere(f"foot{s}", (0.42 * s, -0.1, 0.12), (0.34, 0.4, 0.16), body_m, 24)
child(sphere("mouth", (0, 0, 0), (0.22, 0.1, 0.1), ink, 16), (0, -0.97, -0.18))
# props orbiting (accent)
props = []
acc = mat("accent", ACCENT, 0.3, emit=0.2)
for i in range(3):
    props.append(sphere(f"p{i}", (2.6 * math.cos(i * 2.094), 2.6 * math.sin(i * 2.094), 1.2), (0.32, 0.32, 0.32), acc, 24))

# animation: hero bounce + squash, props orbit
n = sc.frame_end
for f in range(1, n + 1, 2):
    t = (f - 1) / FPS
    j = abs(math.sin(t * 2 * math.pi * 0.9))
    hero.location.z = 1.1 + j * 1.1; hero.scale = (1 + (1 - j) * 0.06, 0.95 + (1 - j) * 0.06, 1.1 - (1 - j) * 0.12)
    hero.keyframe_insert("location", frame=f); hero.keyframe_insert("scale", frame=f)
    for i, p in enumerate(props):
        ang = i * 2.094 + t * 1.4
        p.location = (2.6 * math.cos(ang), 2.6 * math.sin(ang), 1.2 + 0.3 * math.sin(t * 3 + i))
        p.keyframe_insert("location", frame=f)

# camera on an orbiting empty
bpy.ops.object.empty_add(location=(0, 0, 1.2)); rig = bpy.context.active_object
bpy.ops.object.camera_add(location=(0, -7.5, 2.4)); cam = bpy.context.active_object; cam.parent = rig
c = cam.constraints.new("TRACK_TO"); c.target = rig; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
rig.rotation_euler = (0, 0, math.radians(-CAMERA_ORBIT_DEG / 2)); rig.keyframe_insert("rotation_euler", frame=1)
rig.rotation_euler = (0, 0, math.radians(CAMERA_ORBIT_DEG / 2)); rig.keyframe_insert("rotation_euler", frame=n)
sc.camera = cam
cam.data.lens = 38 if a.format != "9:16" else 30

# lights
bpy.ops.object.light_add(type="SUN", location=(4, -4, 8)); sun = bpy.context.active_object; sun.data.energy = 3.2; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
bpy.ops.object.light_add(type="AREA", location=(-4, -3, 4)); fill = bpy.context.active_object; fill.data.energy = 250; fill.data.color = (0.5, 0.7, 1.0)

# render settings
W, H = {"9:16": (1080, 1920), "16:9": (1920, 1080), "1:1": (1080, 1080)}[a.format]
r = sc.render
r.resolution_x, r.resolution_y = W, H
r.resolution_percentage = a.scale or (100 if a.quality == "final" else 50)
if a.frames: sc.frame_end = min(sc.frame_end, a.frames)
if a.engine == "cycles":
    r.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 96 if a.quality == "final" else 20
    sc.cycles.use_denoising = bool(getattr(bpy.app.build_options, "openimagedenoise", False))  # some distro builds lack OIDN
elif a.engine == "eevee":
    names = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    r.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in names else "BLENDER_EEVEE"
else:
    r.engine = "BLENDER_WORKBENCH"
if OUTLINE:
    r.use_freestyle = True
    fs = sc.view_layers[0].freestyle_settings
    ls = fs.linesets[0] if fs.linesets else fs.linesets.new("L")
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new("S")
    ls.linestyle.thickness = 2.0 if a.quality == "final" else 1.2
r.image_settings.file_format = "FFMPEG"
r.ffmpeg.format = "MPEG4"; r.ffmpeg.codec = "H264"; r.ffmpeg.constant_rate_factor = "HIGH"; r.ffmpeg.audio_codec = "NONE"
r.filepath = a.out
bpy.ops.render.render(animation=True)
print("BLENDER_CLIP_DONE", a.out)
