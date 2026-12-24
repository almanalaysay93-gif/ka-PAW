import bpy as b, math
s=b.context.scene
b.ops.object.camera_add(location=(0,-7,1.53),rotation=(math.pi/2,0,0))
s.camera=b.context.object
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=3.5
s.render.engine='BLENDER_WORKBENCH'
s.display.shading.color_type='MATERIAL'
s.render.resolution_x=s.render.resolution_y=360
s.render.resolution_percentage=100
s.render.filepath=b.path.abspath('//preview.png')
b.ops.render.render(write_still=True)
