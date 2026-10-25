"""Re-render the saved Blender museum at 4096x2048. Run with Blender -b source-assets/museum-of-us-v2.blend --python scripts/render-museum-hd.py"""
import bpy,json,sys,math
from pathlib import Path
from mathutils import Vector
R=Path(__file__).resolve().parents[1];P=R/'public';S=bpy.context.scene
layout=json.loads((P/'gallery-layout.json').read_text())
def V(p):return (p[0],-p[2],p[1])
# Retain editable source and export matching runtime geometry.
S.render.engine='CYCLES';S.cycles.samples=8;S.cycles.use_denoising=True;S.render.threads_mode='FIXED';S.render.threads=8
bpy.ops.object.select_all(action='DESELECT')
for o in S.objects:
 if o.type in ['MESH','EMPTY','FONT'] and not o.name.startswith('Photo_') and o.name!='RenderOnlyScreen':o.select_set(True)
 for mod in o.modifiers:mod.show_viewport=False
bpy.ops.export_scene.gltf(filepath=str(P/'models/museum-v2.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_lights=False,export_cameras=False,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6)
for o in S.objects:
 for mod in o.modifiers:mod.show_viewport=True
bpy.ops.wm.save_as_mainfile(filepath=str(R/'source-assets/museum-of-us-v2.blend'))
# Open doors and reveal the screen only for visitor panoramas.
bpy.data.objects['DoorLeftPivot'].rotation_euler.z=-1.4;bpy.data.objects['DoorRightPivot'].rotation_euler.z=1.4
for name in ['CurtainLeft','CurtainRight']:bpy.data.objects[name].scale.y=.06
cam=bpy.data.objects.new('HD_Visitor',bpy.data.cameras.new('HD_Visitor'));S.collection.objects.link(cam);S.camera=cam;cam.data.type='PANO';cam.data.panorama_type='EQUIRECTANGULAR';S.render.resolution_x=4096;S.render.resolution_y=2048;S.render.resolution_percentage=100;S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=90
requested=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for id in (requested or ['hall','room0','theater','room1','room2','room3','future']):
 r=next(r for r in layout['rooms'] if r['id']==id);p=r['center'];cam.location=V(p);cam.rotation_euler=(Vector(V([p[0],p[1],p[2]-1]))-cam.location).to_track_quat('-Z','Y').to_euler();S.render.filepath=str(P/'panoramas'/f'{id}.jpg');bpy.ops.render.render(write_still=True);print('HD_READY',id,flush=True)
