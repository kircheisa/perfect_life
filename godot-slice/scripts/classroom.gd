extends Node3D
## 一间教室：程序化搭的六年一班（灰盒布局复用 LOCATIONS 的教室地标）。
## 含：木地板、上下双色墙、三扇西窗（窗框/玻璃/窗外景）、黑板与讲台、课桌椅、吊灯、黄昏逆光。
## 单位为米，Y 向上；黑板书在 -Z 端墙，窗户在 -X 侧墙（与美术参考同构图）。

const ROOM_X := 4.3      # 左右半宽
const ROOM_Z := 3.6      # 前后半深
const HEIGHT := 3.15
const SILL := 0.92
const HEAD_Y := 2.46

var sun: DirectionalLight3D
var lamps: Array[OmniLight3D] = []
var bounce: OmniLight3D
var rim: SpotLight3D


func build() -> void:
	_build_shell()
	_build_windows()
	_build_board()
	_build_desks()
	_build_furniture()
	_build_lights()
	_build_dust()


func _box(size: Vector3, pos: Vector3, rot: Vector3, mat: Material, shadow := true) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	var mi := MeshInstance3D.new()
	mi.mesh = b
	mi.position = pos
	mi.rotation = rot
	mi.material_override = mat
	if not shadow:
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return mi


func _plane(size: Vector2, pos: Vector3, rot: Vector3, mat: Material) -> MeshInstance3D:
	var p := PlaneMesh.new()
	p.size = size
	var mi := MeshInstance3D.new()
	mi.mesh = p
	mi.position = pos
	mi.rotation = rot
	mi.material_override = mat
	add_child(mi)
	return mi


func _build_shell() -> void:
	var floor_mat := Mats.wood("wood_floor.png", Vector3(4.2, 3.4, 1))
	_plane(Vector2(ROOM_X * 2, ROOM_Z * 2), Vector3(0, 0, 0), Vector3.ZERO, floor_mat)

	var ceil_mat := Mats.plaster_tinted("wall_plaster.png", Color(0.82, 0.80, 0.76), Vector3(3, 3, 3))
	_plane(Vector2(ROOM_X * 2, ROOM_Z * 2), Vector3(0, HEIGHT, 0), Vector3(PI, 0, 0), ceil_mat)

	var wall_up := Mats.plaster_tinted("wall_plaster.png", Color(1.0, 0.97, 0.91), Vector3(2, 1.2, 2))
	var wall_low := Mats.plaster_tinted("wall_lower.png", Color(0.95, 1.0, 0.94), Vector3(2, 1.0, 2))

	# 北墙（黑板端）
	_box(Vector3(ROOM_X * 2, HEIGHT, 0.16), Vector3(0, HEIGHT * 0.5, -ROOM_Z), Vector3.ZERO, wall_up)
	# 南墙（背对镜头）
	_box(Vector3(ROOM_X * 2, HEIGHT, 0.16), Vector3(0, HEIGHT * 0.5, ROOM_Z), Vector3.ZERO, wall_up)
	# 东墙（讲台右手，带门）
	_box(Vector3(0.16, HEIGHT, ROOM_Z * 2), Vector3(ROOM_X, HEIGHT * 0.5, 0), Vector3.ZERO, wall_up)

	# 西墙：三段开窗，窗下墙 + 窗上墙 + 窗间垛
	_box(Vector3(0.16, SILL, ROOM_Z * 2), Vector3(-ROOM_X, SILL * 0.5, 0), Vector3.ZERO, wall_low)
	_box(Vector3(0.16, HEIGHT - HEAD_Y, ROOM_Z * 2), Vector3(-ROOM_X, (HEIGHT + HEAD_Y) * 0.5, 0), Vector3.ZERO, wall_up)
	for z in [-2.55, -0.75, 0.75, 2.55]:
		_box(Vector3(0.16, HEAD_Y - SILL, 0.22), Vector3(-ROOM_X, (HEAD_Y + SILL) * 0.5, z), Vector3.ZERO, wall_up)
	# 窗台板
	_box(Vector3(0.26, 0.05, ROOM_Z * 2 - 0.4), Vector3(-ROOM_X + 0.06, SILL + 0.025, 0), Vector3.ZERO,
		Mats.wood("desk_wood.png", Vector3(1, 4, 1)))

	# 踢脚线
	_box(Vector3(ROOM_X * 2, 0.11, 0.03), Vector3(0, 0.055, -ROOM_Z + 0.09), Vector3.ZERO, Mats.flat(Color(0.16, 0.20, 0.18), 0.7))
	_box(Vector3(ROOM_X * 2, 0.11, 0.03), Vector3(0, 0.055, ROOM_Z - 0.09), Vector3.ZERO, Mats.flat(Color(0.16, 0.20, 0.18), 0.7))
	_box(Vector3(0.03, 0.11, ROOM_Z * 2), Vector3(ROOM_X - 0.09, 0.055, 0), Vector3.ZERO, Mats.flat(Color(0.16, 0.20, 0.18), 0.7))
	# 墙裙分界线
	_box(Vector3(0.02, 0.035, ROOM_Z * 2 - 0.02), Vector3(-ROOM_X + 0.09, SILL - 0.02, 0), Vector3.ZERO,
		Mats.flat(Color(0.30, 0.36, 0.30), 0.8), false)


func _build_windows() -> void:
	var frame_mat := Mats.flat(Color(0.42, 0.36, 0.29), 0.6)
	# 三个窗洞与西墙垛口严格对齐：垛在 ±2.55 / ±0.75，洞宽 1.6 / 1.3 / 1.6
	var bays := [Vector2(-2.44, -0.86), Vector2(-0.64, 0.64), Vector2(0.86, 2.44)]

	for b in bays:
		var zc: float = (b.x + b.y) * 0.5
		var w: float = b.y - b.x
		# 外框
		_box(Vector3(0.10, HEAD_Y - SILL, 0.07), Vector3(-ROOM_X + 0.02, (HEAD_Y + SILL) * 0.5, b.x + 0.035), Vector3.ZERO, frame_mat)
		_box(Vector3(0.10, HEAD_Y - SILL, 0.07), Vector3(-ROOM_X + 0.02, (HEAD_Y + SILL) * 0.5, b.y - 0.035), Vector3.ZERO, frame_mat)
		_box(Vector3(0.10, 0.07, w), Vector3(-ROOM_X + 0.02, SILL + 0.035, zc), Vector3.ZERO, frame_mat)
		_box(Vector3(0.10, 0.07, w), Vector3(-ROOM_X + 0.02, HEAD_Y - 0.035, zc), Vector3.ZERO, frame_mat)
		# 中竖梃 + 两道横档
		_box(Vector3(0.08, HEAD_Y - SILL, 0.05), Vector3(-ROOM_X + 0.02, (HEAD_Y + SILL) * 0.5, zc), Vector3.ZERO, frame_mat)
		for yy in [1.42, 1.94]:
			_box(Vector3(0.08, 0.05, w), Vector3(-ROOM_X + 0.02, yy, zc), Vector3.ZERO, frame_mat)
		for dz in [-w * 0.5, w * 0.5]:
			_box(Vector3(0.08, HEAD_Y - SILL, 0.045), Vector3(-ROOM_X + 0.02, (HEAD_Y + SILL) * 0.5, zc + dz * 0.98), Vector3.ZERO, frame_mat)
		# 玻璃
		var g := MeshInstance3D.new()
		var q := QuadMesh.new()
		q.size = Vector2(w - 0.12, HEAD_Y - SILL - 0.12)
		g.mesh = q
		g.material_override = Mats.glass()
		g.position = Vector3(-ROOM_X + 0.02, (HEAD_Y + SILL) * 0.5, zc)
		g.rotation = Vector3(0, deg_to_rad(90), 0)
		g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(g)

	# 窗外景：一块自发光大平面，靠 DOF 糊成背景（对齐美术参考里的过曝窗）
	var ext := MeshInstance3D.new()
	var eq := QuadMesh.new()
	eq.size = Vector2(9.0, 5.2)
	ext.mesh = eq
	ext.material_override = Mats.window_view()
	ext.position = Vector3(-6.4, 1.75, 0)
	ext.rotation = Vector3(0, deg_to_rad(90), 0)
	ext.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ext)


func _build_board() -> void:
	var z := -ROOM_Z + 0.09
	# 黑板
	var bd := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(4.3, 1.34)
	bd.mesh = q
	bd.material_override = Mats.blackboard()
	bd.position = Vector3(-0.55, 1.78, z + 0.01)
	add_child(bd)
	# 木框
	var fm := Mats.flat(Color(0.46, 0.33, 0.20), 0.55)
	_box(Vector3(4.46, 0.075, 0.06), Vector3(-0.55, 2.49, z + 0.02), Vector3.ZERO, fm)
	_box(Vector3(4.46, 0.075, 0.06), Vector3(-0.55, 1.07, z + 0.02), Vector3.ZERO, fm)
	_box(Vector3(0.075, 1.48, 0.06), Vector3(-2.74, 1.78, z + 0.02), Vector3.ZERO, fm)
	_box(Vector3(0.075, 1.48, 0.06), Vector3(1.64, 1.78, z + 0.02), Vector3.ZERO, fm)
	# 粉笔槽
	_box(Vector3(4.4, 0.05, 0.12), Vector3(-0.55, 1.03, z + 0.06), Vector3.ZERO, fm)
	# 黑板报（右上角贴一张白纸）
	_box(Vector3(0.34, 0.46, 0.012), Vector3(1.28, 2.10, z + 0.02), Vector3.ZERO,
		Mats.flat(Color(0.90, 0.88, 0.82), 0.85), false)

	# 讲台
	var wood := Mats.wood("desk_wood.png", Vector3(1.2, 1.2, 1.2))
	_box(Vector3(0.62, 0.98, 1.42), Vector3(-1.95, 0.49, -2.72), Vector3.ZERO, wood)
	_box(Vector3(0.70, 0.06, 1.50), Vector3(-1.95, 1.01, -2.72), Vector3.ZERO, Mats.flat(Color(0.40, 0.28, 0.18), 0.5))
	# 讲台上的一摞作业本
	for i in range(6):
		_box(Vector3(0.30, 0.028, 0.22), Vector3(-1.95 + 0.02 * sin(i), 1.06 + i * 0.030, -2.72 + 0.01 * i),
			Vector3(0, deg_to_rad(9.0 * sin(i * 2.1)), 0), Mats.flat(Color(0.86, 0.83, 0.72), 0.9))
	# 粉笔盒
	_box(Vector3(0.16, 0.05, 0.10), Vector3(-1.60, 1.06, -2.45), Vector3.ZERO, Mats.flat(Color(0.55, 0.62, 0.55), 0.8))


func _desk(x: float, z: float, rot_y: float) -> void:
	var wood := Mats.wood("desk_wood.png", Vector3(0.5, 0.5, 1))
	var dark := Mats.flat(Color(0.36, 0.26, 0.17), 0.6)
	var root := Node3D.new()
	root.position = Vector3(x, 0, z)
	root.rotation.y = rot_y
	add_child(root)

	var top := BoxMesh.new()
	top.size = Vector3(1.14, 0.045, 0.44)
	var mi := MeshInstance3D.new()
	mi.mesh = top
	mi.position = Vector3(0, 0.735, 0)
	mi.material_override = wood
	root.add_child(mi)

	# 桌斗（前侧围板）
	var front := BoxMesh.new()
	front.size = Vector3(1.10, 0.16, 0.03)
	var m2 := MeshInstance3D.new()
	m2.mesh = front
	m2.position = Vector3(0, 0.645, -0.20)
	m2.material_override = wood
	root.add_child(m2)
	# 侧板
	for sx in [-1.0, 1.0]:
		var side := BoxMesh.new()
		side.size = Vector3(0.03, 0.17, 0.42)
		var m3 := MeshInstance3D.new()
		m3.mesh = side
		m3.position = Vector3(0.545 * sx, 0.645, 0)
		m3.material_override = wood
		root.add_child(m3)
	# 铁腿
	for sx in [-1.0, 1.0]:
		for sz in [-1.0, 1.0]:
			var leg := BoxMesh.new()
			leg.size = Vector3(0.03, 0.71, 0.03)
			var m4 := MeshInstance3D.new()
			m4.mesh = leg
			m4.position = Vector3(0.50 * sx, 0.355, 0.16 * sz)
			m4.material_override = dark
			root.add_child(m4)

	# 椅子
	var chair := Node3D.new()
	chair.position = Vector3(0, 0, 0.40)
	root.add_child(chair)
	var seat := BoxMesh.new()
	seat.size = Vector3(0.36, 0.035, 0.34)
	var s1 := MeshInstance3D.new()
	s1.mesh = seat
	s1.position = Vector3(0, 0.42, 0)
	s1.material_override = Mats.wood("desk_wood.png", Vector3(0.4, 0.4, 1))
	chair.add_child(s1)
	var back := BoxMesh.new()
	back.size = Vector3(0.36, 0.30, 0.03)
	var s2 := MeshInstance3D.new()
	s2.mesh = back
	s2.position = Vector3(0, 0.60, 0.17)
	s2.rotation.x = deg_to_rad(-7)
	s2.material_override = Mats.wood("desk_wood.png", Vector3(0.4, 0.4, 1))
	chair.add_child(s2)
	for sx in [-1.0, 1.0]:
		for sz in [-1.0, 1.0]:
			var leg := BoxMesh.new()
			leg.size = Vector3(0.026, 0.42, 0.026)
			var s3 := MeshInstance3D.new()
			s3.mesh = leg
			s3.position = Vector3(0.15 * sx, 0.21, 0.14 * sz)
			s3.material_override = dark
			chair.add_child(s3)


func _build_desks() -> void:
	var cols := [-3.05, -1.95, 0.55, 1.65]
	var rows := [-1.15, 0.25, 1.65, 2.75]
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	for i in range(cols.size()):
		for j in range(rows.size()):
			if i == 1 and j == 3:
				continue  # 留出空位，人物从这里走过
			var x: float = cols[i] + rng.randf_range(-0.03, 0.03)
			var z: float = rows[j] + rng.randf_range(-0.04, 0.04)
			_desk(x, z, deg_to_rad(rng.randf_range(-2.2, 2.2)))


func _build_furniture() -> void:
	# 后墙的书包挂钩 / 卫生角（简化）
	var wood := Mats.wood("desk_wood.png", Vector3(1, 1, 1))
	_box(Vector3(0.9, 1.05, 0.42), Vector3(3.35, 0.52, 2.85), Vector3.ZERO, wood)   # 小柜
	_box(Vector3(0.94, 0.05, 0.46), Vector3(3.35, 1.07, 2.85), Vector3.ZERO, Mats.flat(Color(0.40, 0.28, 0.18), 0.5))
	# 门
	_box(Vector3(0.06, 2.05, 0.92), Vector3(ROOM_X - 0.06, 1.025, -2.55), Vector3.ZERO,
		Mats.flat(Color(0.62, 0.45, 0.28), 0.55))
	_box(Vector3(0.03, 0.95, 0.62), Vector3(ROOM_X - 0.10, 1.55, -2.55), Vector3.ZERO,
		Mats.glass(), false)
	# 南墙的「学习园地」
	_box(Vector3(1.9, 1.0, 0.02), Vector3(-1.2, 1.75, ROOM_Z - 0.10), Vector3.ZERO,
		Mats.flat(Color(0.76, 0.42, 0.30), 0.85), false)
	# 吊灯外壳
	var shell := Mats.flat(Color(0.66, 0.68, 0.66), 0.45, 0.35)
	for z in [-1.6, 0.9]:
		for x in [-2.2, 2.2]:
			_box(Vector3(1.15, 0.09, 0.24), Vector3(x, HEIGHT - 0.14, z), Vector3.ZERO, shell)
			var em := MeshInstance3D.new()
			var q := QuadMesh.new()
			q.size = Vector2(1.05, 0.17)
			em.mesh = q
			em.rotation = Vector3(PI * 0.5, 0, 0)
			em.position = Vector3(x, HEIGHT - 0.19, z)
			var m := StandardMaterial3D.new()
			m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			m.albedo_color = Color(1.0, 0.96, 0.88) * 1.6
			em.material_override = m
			em.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			add_child(em)


func _build_lights() -> void:
	# 主光：西窗落日，低角度、暖色、带窗框 gobo
	sun = DirectionalLight3D.new()
	sun.name = "Sun"
	var dir := Vector3(0.86, -0.36, -0.36).normalized()
	sun.transform = Transform3D(Basis.looking_at(dir, Vector3.UP), Vector3(0, 2.2, 0))
	sun.light_color = Color(1.0, 0.703, 0.435)
	sun.light_energy = 5.0
	sun.light_angular_distance = 0.5
	sun.shadow_enabled = true
	sun.shadow_bias = 0.04
	sun.shadow_blur = 1.6
	sun.light_volumetric_fog_energy = 1.2
	sun.directional_shadow_max_distance = 26.0
	add_child(sun)

	# 侧逆光：从身后补一道暖色轮廓光（HD2D 的硬边暖光）
	rim = SpotLight3D.new()
	rim.name = "Rim"
	rim.position = Vector3(0.55, 2.05, 2.55)
	rim.look_at_from_position(rim.position, Vector3(-0.75, 1.1, 0.55), Vector3.UP)
	rim.spot_range = 6.0
	rim.spot_angle = 42.0
	rim.spot_angle_attenuation = 1.4
	rim.light_color = Color(1.0, 0.72, 0.50)
	rim.light_energy = 6.0
	rim.light_specular = 1.0
	rim.shadow_enabled = false
	add_child(rim)

	# 人物补光：从背后偏左打的轮廓光（半写实角色的暖边）
	var key2 := SpotLight3D.new()
	key2.name = "CharRim"
	key2.position = Vector3(-2.35, 1.95, -1.35)
	key2.look_at_from_position(key2.position, Vector3(-0.95, 1.05, -0.30), Vector3.UP)
	key2.spot_range = 5.5
	key2.spot_angle = 26.0
	key2.spot_angle_attenuation = 1.8
	key2.light_color = Color(1.0, 0.74, 0.50)
	key2.light_energy = 2.2
	key2.shadow_enabled = false
	add_child(key2)

	# 天光／室内弹光
	bounce = OmniLight3D.new()
	bounce.name = "Bounce"
	bounce.position = Vector3(-0.2, 1.05, 1.1)
	bounce.light_color = Color(1.0, 0.80, 0.63)
	bounce.light_energy = 0.42
	bounce.omni_range = 7.5
	bounce.omni_attenuation = 1.4
	bounce.shadow_enabled = false
	add_child(bounce)

	# 吊灯（冷白，压住暖光避免整体发黄）
	for z in [-1.6, 0.9]:
		for x in [-2.2, 2.2]:
			var l := OmniLight3D.new()
			l.position = Vector3(x, HEIGHT - 0.28, z)
			l.light_color = Color(0.86, 0.92, 1.0)
			l.light_energy = 0.55
			l.omni_range = 4.6
			l.omni_attenuation = 1.6
			l.shadow_enabled = false
			add_child(l)
			lamps.append(l)


func _build_dust() -> void:
	var p := GPUParticles3D.new()
	p.amount = 90
	p.lifetime = 9.0
	p.preprocess = 4.0
	p.position = Vector3(-1.4, 1.5, 0.4)
	p.visibility_aabb = AABB(Vector3(-6, -3, -6), Vector3(12, 8, 12))
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(2.6, 1.2, 2.6)
	pm.direction = Vector3(1, 0.2, 0)
	pm.spread = 180.0
	pm.initial_velocity_min = 0.01
	pm.initial_velocity_max = 0.06
	pm.gravity = Vector3(0, -0.006, 0)
	pm.scale_min = 0.4
	pm.scale_max = 1.3
	pm.color = Color(1.0, 0.88, 0.72, 0.75)
	p.process_material = pm
	var quad := QuadMesh.new()
	quad.size = Vector2(0.012, 0.012)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.albedo_color = Color(1.0, 0.9, 0.75, 0.55)
	var sphere := SphereMesh.new()
	sphere.radius = 0.006
	sphere.height = 0.012
	sphere.radial_segments = 6
	sphere.rings = 3
	p.draw_pass_1 = sphere
	p.material_override = m
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(p)
