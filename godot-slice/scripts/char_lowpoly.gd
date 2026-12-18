extends Node3D
## 方案 A：低模 3D 方洛。
## 头/躯干/四肢为程序化低模 + 发片；皮肤走 PBR + 次表面散射，头发走各向异性 + alpha 发卡。
## 面部部件（眼/眉/嘴）是贴在变形球面上的球面贴片，随头一起形变。

const HEAD_R := 0.094

var _piv := {}          # 关节
var _walk_phase := 0.0
var head_shape_ref: Node3D
var face_faces := 0

func build() -> void:
	_materials_warmup()

	# ---- 躯干
	var hips := _joint("hips", self, Vector3(0, 0.58, 0))
	var torso := _joint("torso", hips, Vector3.ZERO)

	# ---- 躯干（上胸收成溜肩 + 腰身微收）
	var chest := CylinderMesh.new()
	chest.top_radius = 0.098
	chest.bottom_radius = 0.146
	chest.height = 0.155
	chest.radial_segments = 22
	_add(torso, chest, Vector3(0, 0.288, 0), Vector3.ZERO, Vector3(1, 1, 0.76), Mats.cloth("cloth_white.png"))

	var belly := CylinderMesh.new()
	belly.top_radius = 0.146
	belly.bottom_radius = 0.126
	belly.height = 0.235
	belly.radial_segments = 22
	_add(torso, belly, Vector3(0, 0.095, 0), Vector3.ZERO, Vector3(1, 1, 0.76), Mats.cloth("cloth_white.png"))

	# 领子（藏青）
	var collar := TorusMesh.new()
	collar.inner_radius = 0.044
	collar.outer_radius = 0.066
	collar.rings = 18
	collar.ring_segments = 8
	_add(torso, collar, Vector3(0, 0.368, 0), Vector3.ZERO, Vector3(1.0, 1.0, 0.88), Mats.cloth("cloth_navy.png"))

	# ---- 红领巾：小方结 + 前片三角
	var knot := BoxMesh.new()
	knot.size = Vector3(0.036, 0.030, 0.022)
	_add(torso, knot, Vector3(0, 0.348, 0.104), Vector3(deg_to_rad(6), 0, deg_to_rad(3)), Vector3.ONE,
		Mats.flat(Color(0.42, 0.045, 0.04), 0.7))
	var tri := Geo.scarf(0.115, 0.155, 8, 0.022)
	_add(torso, tri, Vector3(0, 0.338, 0.100), Vector3(deg_to_rad(-6), 0, 0), Vector3.ONE,
		Mats.flat(Color(0.46, 0.055, 0.05), 0.74))

	# ---- 脖子 + 头
	var neck := CylinderMesh.new()
	neck.top_radius = 0.036
	neck.bottom_radius = 0.044
	neck.height = 0.055
	_add(torso, neck, Vector3(0, 0.372, 0), Vector3.ZERO, Vector3.ONE, Mats.skin())

	var head_pivot := _joint("head", torso, Vector3(0, 0.378, 0))
	var head_shape := _joint("head_shape", head_pivot, Vector3(0, 0.132, 0))
	head_shape_ref = head_shape
	head_shape.scale = Vector3(1.02, 1.0, 1.0)

	var head_mesh := Geo.head(HEAD_R, 28, 40)
	var fmt := head_mesh.surface_get_format(0)
	var arr := head_mesh.surface_get_arrays(0)
	var uvs: PackedVector2Array = arr[Mesh.ARRAY_TEX_UV]
	print("[face] uv_fmt=", fmt, " uv_count=", uvs.size(), " uv[0]=", uvs[0] if uvs.size() > 0 else "none",
		" uv[mid]=", uvs[uvs.size() / 2] if uvs.size() > 0 else "none")
	print("[face] mat=", Mats.skin_face().albedo_texture)
	_add_shape(head_shape, head_mesh, Vector3.ZERO, Vector3.ZERO, Vector3.ONE, Mats.skin_face())

	# 耳朵
	var ear := SphereMesh.new()
	ear.radius = 0.026
	ear.height = 0.042
	_add_shape(head_shape, ear, Vector3(-0.104, -0.010, -0.012), Vector3(0, 0, deg_to_rad(-8)), Vector3(0.26, 1.0, 0.62), Mats.skin())
	_add_shape(head_shape, ear, Vector3(0.104, -0.010, -0.012), Vector3(0, 0, deg_to_rad(8)), Vector3(0.26, 1.0, 0.62), Mats.skin())

	# 鼻子
	var nose := SphereMesh.new()
	nose.radius = 0.010
	nose.height = 0.017
	var nose_dir := _on_face(0.0, -0.045)
	_add_shape(head_shape, nose, nose_dir, Vector3(deg_to_rad(12), 0, 0), Vector3(0.9, 1.0, 1.05), Mats.skin())

	# 眼睛（球面贴片）
	for s in [-1.0, 1.0]:
		var eye := _face_patch(0.300 * s, -0.020, 0.470, 0.255, 22)
		_add_shape(head_shape, eye, Vector3.ZERO, _face_rot(0.300 * s, -0.020), Vector3.ONE, Mats.decal("eye.png", 0.30))
	for s in [-1.0, 1.0]:
		_face_quad(0.056, 0.015, 0.300 * s, 0.075, Mats.decal("brow.png", 0.26))
	# 嘴：几何扁椭球，避免贴图 UV / 遮挡的不确定性
	var mouth := SphereMesh.new()
	mouth.radius = 0.017
	mouth.height = 0.034
	mouth.radial_segments = 18
	mouth.rings = 6
	var mouth_dir := _on_face(0.0, -0.185)
	var mm := _add(head_shape, mouth, mouth_dir, Vector3(deg_to_rad(6), 0, 0), Vector3(1.0, 0.20, 0.55),
		Mats.flat(Color(0.30, 0.11, 0.10), 0.55))
	mm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# ---- 头发：底壳 + 发卡
	var cap := Geo.hair_cap(HEAD_R * 1.055, 44, 12)
	_add_shape(head_shape, cap, Vector3.ZERO, Vector3.ZERO, Vector3.ONE, Mats.hair())

	# 刘海：短、分层、贴着额头
	var bang_cards := [
		{"az": -0.76, "el": 0.50, "w": 0.056, "h": 0.040, "tilt": -30.0, "tex": "hair_bang2.png", "roll": 18.0},
		{"az": -0.53, "el": 0.61, "w": 0.060, "h": 0.038, "tilt": -34.0, "tex": "hair_bang.png", "roll": 10.0},
		{"az": -0.29, "el": 0.655, "w": 0.056, "h": 0.044, "tilt": -36.0, "tex": "hair_bang2.png", "roll": -6.0},
		{"az": -0.05, "el": 0.675, "w": 0.058, "h": 0.048, "tilt": -38.0, "tex": "hair_bang.png", "roll": 4.0},
		{"az": 0.19, "el": 0.66, "w": 0.056, "h": 0.038, "tilt": -36.0, "tex": "hair_bang2.png", "roll": 10.0},
		{"az": 0.43, "el": 0.62, "w": 0.058, "h": 0.038, "tilt": -34.0, "tex": "hair_bang.png", "roll": -8.0},
		{"az": 0.67, "el": 0.515, "w": 0.054, "h": 0.040, "tilt": -30.0, "tex": "hair_bang2.png", "roll": -16.0},
	]
	for c in bang_cards:
		_hair_card(head_shape, c)

	# 发际线之上再压一层，打散发壳的硬边
	var crown_cards := [
		{"az": -0.62, "el": 0.80, "w": 0.058, "h": 0.050, "tilt": -56.0, "tex": "hair_bang.png", "roll": 14.0},
		{"az": -0.32, "el": 0.86, "w": 0.056, "h": 0.048, "tilt": -60.0, "tex": "hair_bang2.png", "roll": -8.0},
		{"az": 0.02, "el": 0.88, "w": 0.058, "h": 0.052, "tilt": -62.0, "tex": "hair_bang.png", "roll": 4.0},
		{"az": 0.36, "el": 0.84, "w": 0.056, "h": 0.048, "tilt": -58.0, "tex": "hair_bang2.png", "roll": 12.0},
		{"az": 0.66, "el": 0.78, "w": 0.054, "h": 0.046, "tilt": -54.0, "tex": "hair_bang.png", "roll": -12.0},
	]
	for c in crown_cards:
		_hair_card(head_shape, c)

	# 头顶碎翘（短发的小簇，让轮廓不呆板）
	var tuft_cards := [
		{"az": -0.55, "el": 1.05, "w": 0.050, "h": 0.040, "tilt": -74.0, "tex": "hair_side.png", "roll": 22.0},
		{"az": -0.12, "el": 1.15, "w": 0.054, "h": 0.044, "tilt": -80.0, "tex": "hair_side.png", "roll": -8.0},
		{"az": 0.34, "el": 1.10, "w": 0.050, "h": 0.040, "tilt": -78.0, "tex": "hair_side.png", "roll": 12.0},
		{"az": 0.95, "el": 0.95, "w": 0.048, "h": 0.038, "tilt": -70.0, "tex": "hair_side.png", "roll": -14.0},
		{"az": -1.05, "el": 0.98, "w": 0.048, "h": 0.038, "tilt": -70.0, "tex": "hair_side.png", "roll": 16.0},
	]
	for c in tuft_cards:
		_hair_card(head_shape, c)

	# 两鬓与后脑
	var side_cards := [
		{"az": -0.98, "el": 0.24, "w": 0.052, "h": 0.038, "tilt": -12.0, "tex": "hair_side.png", "roll": 20.0},
		{"az": 0.98, "el": 0.24, "w": 0.052, "h": 0.038, "tilt": -12.0, "tex": "hair_side.png", "roll": -20.0},
		{"az": -1.38, "el": 0.14, "w": 0.064, "h": 0.072, "tilt": -6.0, "tex": "hair_back.png", "roll": 10.0},
		{"az": 1.38, "el": 0.14, "w": 0.064, "h": 0.072, "tilt": -6.0, "tex": "hair_back.png", "roll": -10.0},
		{"az": 1.85, "el": 0.14, "w": 0.080, "h": 0.062, "tilt": 0.0, "tex": "hair_back.png", "roll": 6.0},
		{"az": 2.35, "el": 0.06, "w": 0.090, "h": 0.096, "tilt": 0.0, "tex": "hair_back.png", "roll": 3.0},
		{"az": 2.85, "el": 0.04, "w": 0.092, "h": 0.100, "tilt": 2.0, "tex": "hair_back.png", "roll": 0.0},
		{"az": 3.44, "el": 0.04, "w": 0.092, "h": 0.100, "tilt": 2.0, "tex": "hair_back.png", "roll": 0.0},
		{"az": 3.95, "el": 0.06, "w": 0.090, "h": 0.096, "tilt": 0.0, "tex": "hair_back.png", "roll": -3.0},
		{"az": 4.43, "el": 0.10, "w": 0.086, "h": 0.088, "tilt": 0.0, "tex": "hair_back.png", "roll": -6.0},
	]
	for c in side_cards:
		_hair_card(head_shape, c)

	# ---- 手臂
	for s in [-1.0, 1.0]:
		var side := "l" if s < 0.0 else "r"
		var sh := _joint("shoulder_" + side, torso, Vector3(0.120 * s, 0.316, 0))
		sh.rotation.z = deg_to_rad(-8.0 * s)
		var deltoid := SphereMesh.new()
		deltoid.radius = 0.047
		deltoid.height = 0.086
		_add(sh, deltoid, Vector3(0, -0.006, 0), Vector3.ZERO, Vector3(1.0, 1.12, 1.18), Mats.cloth("cloth_navy.png"))
		var sleeve := CylinderMesh.new()
		sleeve.top_radius = 0.047
		sleeve.bottom_radius = 0.054
		sleeve.height = 0.125
		sleeve.radial_segments = 16
		_add(sh, sleeve, Vector3(0, -0.062, 0), Vector3.ZERO, Vector3.ONE, Mats.cloth("cloth_navy.png"))
		var upper := CapsuleMesh.new()
		upper.radius = 0.036
		upper.height = 0.20
		upper.radial_segments = 14
		_add(sh, upper, Vector3(0, -0.135, 0), Vector3.ZERO, Vector3(1, 1, 0.95), Mats.skin())
		var elbow := _joint("elbow_" + side, sh, Vector3(0, -0.185, 0))
		var fore := CapsuleMesh.new()
		fore.radius = 0.031
		fore.height = 0.17
		fore.radial_segments = 14
		_add(elbow, fore, Vector3(0, -0.078, 0), Vector3.ZERO, Vector3.ONE, Mats.skin())
		var hand := SphereMesh.new()
		hand.radius = 0.037
		hand.height = 0.062
		_add(elbow, hand, Vector3(0, -0.172, 0.004), Vector3.ZERO, Vector3(0.9, 1.15, 0.62), Mats.skin())

	# ---- 短裤 + 腿
	var shorts := CylinderMesh.new()
	shorts.top_radius = 0.128
	shorts.bottom_radius = 0.132
	shorts.height = 0.20
	shorts.radial_segments = 20
	_add(hips, shorts, Vector3(0, -0.005, 0), Vector3.ZERO, Vector3(1, 1, 0.80), Mats.cloth("cloth_navy.png"))
	for s in [-1.0, 1.0]:
		var sl := CylinderMesh.new()
		sl.top_radius = 0.070
		sl.bottom_radius = 0.062
		sl.height = 0.10
		sl.radial_segments = 16
		_add(hips, sl, Vector3(0.062 * s, -0.135, 0), Vector3.ZERO, Vector3(1, 1, 0.85), Mats.cloth("cloth_navy.png"))

	for s in [-1.0, 1.0]:
		var side := "l" if s < 0.0 else "r"
		var hip := _joint("hip_" + side, hips, Vector3(0.062 * s, -0.02, 0))
		var thigh := CapsuleMesh.new()
		thigh.radius = 0.043
		thigh.height = 0.24
		thigh.radial_segments = 14
		_add(hip, thigh, Vector3(0, -0.115, 0), Vector3.ZERO, Vector3.ONE, Mats.skin())
		var knee := _joint("knee_" + side, hip, Vector3(0, -0.245, 0))
		var shin := CapsuleMesh.new()
		shin.radius = 0.036
		shin.height = 0.22
		shin.radial_segments = 14
		_add(knee, shin, Vector3(0, -0.10, 0), Vector3.ZERO, Vector3.ONE, Mats.skin())
		var sock := CylinderMesh.new()
		sock.top_radius = 0.038
		sock.bottom_radius = 0.040
		sock.height = 0.075
		sock.radial_segments = 14
		_add(knee, sock, Vector3(0, -0.205, 0), Vector3.ZERO, Vector3.ONE, Mats.flat(Color(0.93, 0.92, 0.90), 0.9))
		var shoe := BoxMesh.new()
		shoe.size = Vector3(0.082, 0.058, 0.150)
		_add(knee, shoe, Vector3(0, -0.263, 0.022), Vector3.ZERO, Vector3.ONE, Mats.flat(Color(0.085, 0.115, 0.235), 0.55, 0.05))
		var sole := BoxMesh.new()
		sole.size = Vector3(0.086, 0.018, 0.156)
		_add(knee, sole, Vector3(0, -0.288, 0.022), Vector3.ZERO, Vector3.ONE, Mats.flat(Color(0.90, 0.90, 0.88), 0.75))

	# 统计面数
	face_faces = 0
	for mi in _all_mesh_instances(self):
		face_faces += int(mi.mesh.get_faces().size() / 3)


func _materials_warmup() -> void:
	# 提前构建共享材质，避免逐节点重复创建（材质实例数在报告里统计）
	Mats.skin()
	Mats.hair()
	Mats.cloth("cloth_white.png")
	Mats.cloth("cloth_navy.png")


func _joint(name: String, parent: Node3D, pos: Vector3) -> Node3D:
	var n := Node3D.new()
	n.name = name
	n.position = pos
	parent.add_child(n)
	_piv[name] = n
	return n


func _add(parent: Node3D, mesh: Mesh, pos: Vector3, rot: Vector3, scl: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = pos
	mi.rotation = rot
	mi.scale = scl
	mi.material_override = mat
	parent.add_child(mi)
	return mi


func _add_shape(parent: Node3D, mesh: Mesh, pos: Vector3, rot: Vector3, scl: Vector3, mat: Material) -> MeshInstance3D:
	var mi := _add(parent, mesh, pos, rot, scl, mat)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	return mi


func _on_face(az: float, el: float) -> Vector3:
	var dir := Vector3(sin(az) * cos(el), sin(el), cos(az) * cos(el))
	return Geo.head_deform(dir, HEAD_R * 0.995)


func _face_rot(az: float, el: float) -> Vector3:
	# Godot 默认欧拉顺序 YXZ：rotation.x 取 -el 才能把 +Z 朝上的纬度对齐
	return Vector3(-el, az, 0.0)


func _face_quad(w: float, h: float, az: float, el: float, mat: Material) -> void:
	## 把平板贴片摆到头部变形后的表面上（眉/嘴用；眼睛在未压缩的正面区，仍用球面贴片）
	var dir := Vector3(sin(az) * cos(el), sin(el), cos(az) * cos(el))
	var p := Geo.head_deform(dir, HEAD_R * 1.012)
	var q := QuadMesh.new()
	q.size = Vector2(w, h)
	var mi := MeshInstance3D.new()
	mi.mesh = q
	mi.material_override = mat
	mi.position = p
	mi.rotation = Vector3(-el, az, 0.0)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	head_shape_ref.add_child(mi)


func _face_patch(_az: float, el: float, az_span: float, el_span: float, segs: int) -> ArrayMesh:
	return Geo.patch(HEAD_R * 1.006, az_span, el_span, segs)


func _hair_card(parent: Node3D, c: Dictionary) -> void:
	var az: float = c["az"]
	var el: float = c["el"]
	var w: float = c["w"]
	var h: float = c["h"]
	var quad := QuadMesh.new()
	quad.size = Vector2(w, h)
	var mi := MeshInstance3D.new()
	mi.mesh = quad
	mi.material_override = Mats.hair_card(c["tex"])
	var anchor := Node3D.new()
	anchor.position = _on_face(az, el)
	anchor.rotation = Vector3(deg_to_rad(c["tilt"]), az, deg_to_rad(c["roll"]))
	anchor.add_child(mi)
	mi.position = Vector3(0, -h * 0.42, 0)
	parent.add_child(anchor)


func _all_mesh_instances(n: Node) -> Array:
	var out := []
	for c in n.get_children():
		if c is MeshInstance3D:
			out.append(c)
		out.append_array(_all_mesh_instances(c))
	return out


func set_pose_walk(phase: float, amount: float, t: float) -> void:
	var p: float = phase
	var a: float = clamp(amount, 0.0, 1.0)
	var sw: float = sin(p)
	var sw2: float = sin(p + PI)
	_piv["hip_l"].rotation.x = sw * 0.62 * a
	_piv["hip_r"].rotation.x = sw2 * 0.62 * a
	_piv["knee_l"].rotation.x = -max(0.0, sin(p + 1.1)) * 1.05 * a
	_piv["knee_r"].rotation.x = -max(0.0, sin(p + 1.1 + PI)) * 1.05 * a
	_piv["shoulder_l"].rotation.x = sw2 * 0.52 * a
	_piv["shoulder_r"].rotation.x = sw * 0.52 * a
	_piv["elbow_l"].rotation.x = -(0.30 + 0.30 * max(0.0, sw2)) * a - 0.10
	_piv["elbow_r"].rotation.x = -(0.30 + 0.30 * max(0.0, sw)) * a - 0.10
	_piv["shoulder_l"].rotation.z = deg_to_rad(7.0) * (1.0 - 0.3 * a)
	_piv["shoulder_r"].rotation.z = deg_to_rad(-7.0) * (1.0 - 0.3 * a)
	var bob: float = abs(cos(p)) * 0.016 * a
	_piv["hips"].position.y = 0.58 + bob
	_piv["hips"].rotation.y = sin(p) * 0.10 * a
	_piv["torso"].rotation.y = -sin(p) * 0.14 * a
	_piv["torso"].rotation.x = -0.05 * a
	_piv["head"].rotation.x = 0.02 * a + sin(t * 1.1) * 0.012


func set_pose_idle(t: float) -> void:
	var breathe: float = sin(t * 1.5) * 0.008
	_piv["hip_l"].rotation.x = 0.02
	_piv["hip_r"].rotation.x = -0.02
	_piv["knee_l"].rotation.x = -0.03
	_piv["knee_r"].rotation.x = -0.02
	_piv["shoulder_l"].rotation.x = -0.05 + sin(t * 1.5) * 0.02
	_piv["shoulder_r"].rotation.x = -0.05 + sin(t * 1.5 + 0.6) * 0.02
	_piv["elbow_l"].rotation.x = -0.16
	_piv["elbow_r"].rotation.x = -0.20
	_piv["hips"].position.y = 0.58 + breathe
	_piv["hips"].rotation.y = 0.0
	_piv["torso"].rotation.y = sin(t * 0.4) * 0.03
	_piv["torso"].rotation.x = 0.0
	_piv["head"].rotation.x = sin(t * 0.7) * 0.04
	_piv["head"].rotation.y = sin(t * 0.35) * 0.10


func set_head_look(yaw: float, pitch: float) -> void:
	_piv["head"].rotation.y = yaw
	_piv["head"].rotation.x = pitch
