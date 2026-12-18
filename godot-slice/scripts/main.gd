extends Node3D
## 纵向切片主控：搭教室 → 放方洛（A 低模 3D / B 2D 立牌）→ 跑一条 14 秒运镜时间线。
## 模式：shots（出 5 张静帧）/ movie（录 30fps）/ bench（测帧率）/ live（可走动预览）。

const SHOT_TIMES := [1.6, 5.6, 7.6, 11.2, 13.4]
const SHOT_NAMES := ["01-wide", "02-walk", "03-medium", "04-dialogue", "05-closeup"]
const T_END := 14.0

# ---- 时间线关键帧：相机位置 / 注视点 / 竖直视角 / 景深强度
const CAM_KEYS := [
	{"t": 0.0,  "pos": Vector3(2.95, 1.60, 2.55), "look": Vector3(-1.30, 0.98, -0.75), "fov": 52.0, "dof": 0.0},
	{"t": 3.2,  "pos": Vector3(2.95, 1.58, 2.78), "look": Vector3(-1.00, 0.96, -0.45), "fov": 50.0, "dof": 0.0},
	{"t": 6.4,  "pos": Vector3(1.10, 1.44, 1.72), "look": Vector3(-0.98, 1.04, -0.45), "fov": 44.0, "dof": 0.25},
	{"t": 8.8,  "pos": Vector3(0.22, 1.31, 1.02), "look": Vector3(-1.03, 1.09, -0.50), "fov": 38.0, "dof": 0.55},
	{"t": 11.4, "pos": Vector3(-0.18, 1.23, 0.56), "look": Vector3(-1.05, 1.11, -0.50), "fov": 34.0, "dof": 0.75},
	{"t": 14.0, "pos": Vector3(-0.58, 1.17, 0.08), "look": Vector3(-1.05, 1.12, -0.50), "fov": 30.0, "dof": 1.0},
]

# ---- 走位
const WALK_P0 := Vector3(0.90, 0.0, 0.65)
const WALK_P1 := Vector3(-1.05, 0.0, -0.50)
const WALK_T0 := 3.4
const WALK_T1 := 6.3
const WALK_SPEED := 1.05

var variant := "a"
var mode := "shots"
var out_dir := ""

var cam: Camera3D
var cam_attr: CameraAttributesPractical
var room: Node3D
var actor                    # char_lowpoly.gd 或 char_billboard.gd 的实例（动态挂脚本）
var is_lowpoly := false
var t := 0.0
var ui: CanvasLayer
var sub_name: Label
var sub_text: Label
var tag: Label
var grade_rect: ColorRect

var _frames := 0
var _acc_ms := 0.0
var _ms_list: Array[float] = []


func _ready() -> void:
	_parse_args()
	_build_environment()
	room = Node3D.new()
	room.set_script(load("res://scripts/classroom.gd"))
	add_child(room)
	room.build()
	_build_actor()
	_build_camera()
	_build_ui()
	_build_grade()

	var total_tris := _count_tris(self)
	print("[slice] 场景三角面合计 ", total_tris)
	if mode == "shots":
		_run_shots()
	elif mode == "portrait":
		_run_portrait()
	elif mode == "bench":
		_run_bench()
	else:
		_apply_time(0.0)


func _count_tris(n: Node) -> int:
	var acc := 0
	if n is MeshInstance3D and n.mesh != null:
		acc += int(n.mesh.get_faces().size() / 3)
	for c in n.get_children():
		acc += _count_tris(c)
	return acc


func _parse_args() -> void:
	for a in OS.get_cmdline_user_args():
		var kv := a.split("=")
		if kv.size() < 2:
			continue
		match kv[0]:
			"--variant":
				variant = kv[1]
			"--mode":
				mode = kv[1]
			"--out":
				out_dir = kv[1]
	if out_dir == "":
		out_dir = ProjectSettings.globalize_path("res://captures") + "/" + variant
	DirAccess.make_dir_recursive_absolute(out_dir)
	print("[slice] variant=%s mode=%s out=%s" % [variant, mode, out_dir])


# ------------------------------------------------------------------ 环境/后处理
func _build_environment() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()

	var sky := Sky.new()
	var skym := ProceduralSkyMaterial.new()
	skym.sky_top_color = Color(0.34, 0.42, 0.56)
	skym.sky_horizon_color = Color(0.96, 0.72, 0.52)
	skym.ground_horizon_color = Color(0.42, 0.35, 0.28)
	skym.ground_bottom_color = Color(0.16, 0.14, 0.12)
	skym.sun_angle_max = 18.0
	skym.sky_curve = 0.18
	sky.sky_material = skym
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 1.0
	env.ambient_light_energy = 1.05
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY

	env.background_mode = Environment.BG_SKY
	env.background_energy_multiplier = 0.5

	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.86
	env.tonemap_white = 6.0

	env.ssao_enabled = true
	env.ssao_radius = 0.55
	env.ssao_intensity = 1.5
	env.ssao_power = 1.6
	env.ssao_detail = 0.6

	env.glow_enabled = true
	env.glow_intensity = 0.55
	env.glow_bloom = 0.12
	env.glow_hdr_threshold = 0.95
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT
	env.glow_strength = 1.0

	env.fog_enabled = true
	env.fog_light_color = Color(0.92, 0.78, 0.62)
	env.fog_light_energy = 0.35
	env.fog_density = 0.012
	env.fog_sky_affect = 0.0

	env.volumetric_fog_enabled = true
	env.volumetric_fog_density = 0.006
	env.volumetric_fog_albedo = Color(1.0, 0.90, 0.78)
	env.volumetric_fog_emission = Color(0.04, 0.035, 0.03)
	env.volumetric_fog_length = 16.0
	env.volumetric_fog_anisotropy = 0.3

	env.adjustment_enabled = true
	env.adjustment_brightness = 1.0
	env.adjustment_contrast = 1.06
	env.adjustment_saturation = 1.06

	we.environment = env
	add_child(we)


func _build_grade() -> void:
	grade_rect = ColorRect.new()
	grade_rect.name = "Grade"
	grade_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	grade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/grade.gdshader")
	grade_rect.material = m
	var layer := CanvasLayer.new()
	layer.layer = 90
	layer.add_child(grade_rect)
	add_child(layer)


# ------------------------------------------------------------------ 人物
func _build_actor() -> void:
	actor = Node3D.new()
	actor.name = "FangLuo"
	add_child(actor)
	# 地面软投影：2D 立牌/低模都能"贴"在地上
	if ResourceLoader.exists("res://assets/tex/blob_shadow.png"):
		var sh := MeshInstance3D.new()
		var sq := QuadMesh.new()
		sq.size = Vector2(0.62, 0.62)
		sh.mesh = sq
		var sm := StandardMaterial3D.new()
		sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		sm.albedo_texture = load("res://assets/tex/blob_shadow.png")
		sm.albedo_color = Color(0.55, 0.45, 0.40, 0.75)
		sm.cull_mode = BaseMaterial3D.CULL_DISABLED
		sh.material_override = sm
		sh.rotation = Vector3(-PI * 0.5, 0, 0)
		sh.position = Vector3(0, 0.014, 0)
		sh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		actor.add_child(sh)
	if variant == "b":
		actor.set_script(load("res://scripts/char_billboard.gd"))
		actor.build()
		is_lowpoly = false
	else:
		actor.set_script(load("res://scripts/char_lowpoly.gd"))
		actor.build()
		is_lowpoly = true
		print("[slice] A 角色三角面数 ", actor.face_faces)


# ------------------------------------------------------------------ 相机
func _build_camera() -> void:
	cam = Camera3D.new()
	cam.name = "Cam"
	cam.fov = 50.0
	cam.near = 0.05
	cam.far = 60.0
	cam_attr = CameraAttributesPractical.new()
	cam_attr.dof_blur_amount = 0.10
	cam_attr.dof_blur_far_transition = 0.6
	cam_attr.dof_blur_near_transition = 0.4
	cam.attributes = cam_attr
	add_child(cam)
	cam.current = true


# ------------------------------------------------------------------ UI（字幕/标签）
func _build_ui() -> void:
	ui = CanvasLayer.new()
	ui.layer = 95
	add_child(ui)

	var font_reg: FontFile = load("res://assets/fonts/NotoSansSC-Regular.otf")
	var font_bold: FontFile = load("res://assets/fonts/NotoSansSC-Bold.otf")

	tag = Label.new()
	tag.text = "方案 A · 低模 3D" if variant != "b" else "方案 B · 2D 立牌"
	tag.add_theme_font_override("font", font_bold)
	tag.add_theme_font_size_override("font_size", 15)
	tag.add_theme_color_override("font_color", Color(1, 1, 1, 0.72))
	tag.position = Vector2(22, 18)
	tag.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(tag)

	var box := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.045, 0.04, 0.72)
	sb.border_color = Color(0.98, 0.86, 0.70, 0.30)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 22
	sb.content_margin_right = 22
	sb.content_margin_top = 12
	sb.content_margin_bottom = 14
	box.add_theme_stylebox_override("panel", sb)
	box.position = Vector2(150, 424)
	box.custom_minimum_size = Vector2(660, 0)
	box.size = Vector2(660, 0)
	ui.add_child(box)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 4)
	box.add_child(vb)

	sub_name = Label.new()
	sub_name.add_theme_font_override("font", font_bold)
	sub_name.add_theme_font_size_override("font_size", 17)
	sub_name.add_theme_color_override("font_color", Color(1.0, 0.80, 0.46))
	vb.add_child(sub_name)

	sub_text = Label.new()
	sub_text.add_theme_font_override("font", font_reg)
	sub_text.add_theme_font_size_override("font_size", 21)
	sub_text.add_theme_color_override("font_color", Color(0.97, 0.95, 0.90))
	sub_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vb.add_child(sub_text)


# ------------------------------------------------------------------ 时间线
func _cam_at(time: float) -> Dictionary:
	var keys := CAM_KEYS
	if time <= keys[0]["t"]:
		return keys[0]
	for i in range(keys.size() - 1):
		var k0: Dictionary = keys[i]
		var k1: Dictionary = keys[i + 1]
		if time <= k1["t"]:
			var u: float = (time - k0["t"]) / max(0.001, k1["t"] - k0["t"])
			u = u * u * (3.0 - 2.0 * u)  # smoothstep，出片更稳
			return {
				"pos": (k0["pos"] as Vector3).lerp(k1["pos"], u),
				"look": (k0["look"] as Vector3).lerp(k1["look"], u),
				"fov": lerp(k0["fov"], k1["fov"], u),
				"dof": lerp(k0["dof"], k1["dof"], u),
			}
	return keys[keys.size() - 1]


func _apply_time(time: float) -> void:
	t = time
	var k := _cam_at(time)
	cam.position = k["pos"]
	cam.fov = k["fov"]
	var look: Vector3 = k["look"]
	if not look.is_equal_approx(cam.position):
		cam.look_at(look, Vector3.UP)

	# 走位：3.4 s 起步，6.3 s 停，之后转身面向镜头
	var pos := WALK_P0
	var yaw := -2.60
	var walking := false
	if time <= WALK_T0:
		pos = WALK_P0
		yaw = deg_to_rad(-150.0)
	elif time <= WALK_T1:
		var u: float = (time - WALK_T0) / (WALK_T1 - WALK_T0)
		pos = WALK_P0.lerp(WALK_P1, u)
		walking = true
		yaw = atan2(WALK_P1.x - WALK_P0.x, WALK_P1.z - WALK_P0.z)
	else:
		pos = WALK_P1
		var u2: float = clamp((time - WALK_T1) / 0.9, 0.0, 1.0)
		var k02 := atan2(WALK_P1.x - WALK_P0.x, WALK_P1.z - WALK_P0.z)
		var k12 := deg_to_rad(38.0)
		var d := wrapf(k12 - k02, -PI, PI)
		yaw = k02 + d * (u2 * u2 * (3.0 - 2.0 * u2))

	actor.position = pos
	actor.rotation.y = yaw

	if is_lowpoly:
		if walking:
			actor.set_pose_walk(time * 7.4, 1.0, time)
		else:
			actor.set_pose_idle(time)
		if time > WALK_T1 + 0.9:
			# 说话时轻微点头 + 视线
			actor.set_head_look(sin(time * 0.8) * 0.06, -0.02 + sin(time * 1.7) * 0.02)
	else:
		actor.set_walk_state(walking, 1 if walking else 0)
		actor.advance(0.016)
		actor.set_mode("sprite")
		if time > 10.6:
			actor.set_mode("card")
		if time > 3.0:
			actor.face_camera(cam)

	# 景深：对焦在头部
	var focus: float = cam.global_position.distance_to(Vector3(pos.x, 1.13, pos.z))
	var dof: float = k["dof"]
	cam_attr.dof_blur_far_enabled = dof > 0.02
	cam_attr.dof_blur_near_enabled = dof > 0.02
	cam_attr.dof_blur_amount = 0.06 + 0.14 * dof
	cam_attr.dof_blur_far_distance = focus + 0.35 + 0.4 * (1.0 - dof)
	cam_attr.dof_blur_far_transition = 0.9
	cam_attr.dof_blur_near_distance = focus - 0.35
	cam_attr.dof_blur_near_transition = 0.6

	_update_subtitle(time)


func _update_subtitle(time: float) -> void:
	# 台词取自 design/STORY.md 第一日「教室 · 张伟你拉链开了」节拍
	var show := time > 7.4
	if not show:
		sub_name.text = ""
		sub_text.text = ""
		(sub_name.get_parent().get_parent() as Control).visible = false
		return
	(sub_name.get_parent().get_parent() as Control).visible = true
	if time < 10.9:
		sub_name.text = "张伟"
		sub_text.text = "方洛，你拉链开了。"
	else:
		sub_name.text = "方洛"
		sub_text.text = "……又是这句。行，我认。"


# ------------------------------------------------------------------ 出图 / 录像 / 测帧
func _run_portrait() -> void:
	## 调试用：把人物摆到教室中央，固定机位拍正/3-4/侧/背，检查模型与材质。
	actor.position = Vector3(-0.2, 0, 0.6)
	ui.visible = false
	await get_tree().process_frame
	for ang in [0, 35, 90, 180, -35]:
		actor.rotation.y = deg_to_rad(ang)
		var d := 1.15
		cam.position = actor.position + Vector3(0.0, 1.10, d)
		cam.fov = 32.0
		cam.look_at(actor.position + Vector3(0, 1.02, 0), Vector3.UP)
		cam_attr.dof_blur_far_enabled = true
		cam_attr.dof_blur_near_enabled = true
		cam_attr.dof_blur_amount = 0.10
		cam_attr.dof_blur_far_distance = 1.1
		cam_attr.dof_blur_far_transition = 0.5
		cam_attr.dof_blur_near_distance = 0.8
		cam_attr.dof_blur_near_transition = 0.4
		if is_lowpoly:
			actor.set_pose_idle(1.0)
		for k in range(4):
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		var img := get_viewport().get_texture().get_image()
		var path: String = out_dir + "/portrait-%+d.png" % ang
		img.save_png(path)
		print("[portrait] ", path)
	# 面部特写（调试脸部件摆放）
	actor.rotation.y = 0.0
	cam.position = actor.position + Vector3(0.0, 1.125, 0.40)
	cam.fov = 30.0
	cam.look_at(actor.position + Vector3(0, 1.115, 0), Vector3.UP)
	for k in range(4):
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(out_dir + "/portrait-face.png")
	get_tree().quit()


func _run_shots() -> void:
	await get_tree().process_frame
	var i := 0
	for tt in SHOT_TIMES:
		_apply_time(tt)
		# 让粒子/体积雾稳定一会儿
		for k in range(3):
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		var img := get_viewport().get_texture().get_image()
		var path: String = out_dir + "/" + SHOT_NAMES[i] + ".png"
		img.save_png(path)
		print("[slice] shot ", path, " ", img.get_size())
		i += 1
	get_tree().quit()


func _run_bench() -> void:
	await get_tree().process_frame
	var frames := 240
	var t0 := Time.get_ticks_usec()
	for i in range(frames):
		_apply_time(fmod(float(i) / 30.0, T_END))
		await get_tree().process_frame
	var ms := (Time.get_ticks_usec() - t0) / 1000.0 / frames
	print("[bench] variant=%s driver=%s fps=%.2f frame_ms=%.2f" % [
		variant, RenderingServer.get_current_rendering_driver_name(), 1000.0 / ms, ms])
	get_tree().quit()


func _process(delta: float) -> void:
	if mode == "shots" or mode == "bench" or mode == "portrait":
		return
	_frames += 1
	_acc_ms += delta * 1000.0
	_ms_list.append(delta * 1000.0)
	if _frames == 120:
		_ms_list.sort()
		var p95: float = _ms_list[int(_ms_list.size() * 0.95)]
		print("[fps] frames=%d avg=%.1fms (%.1f fps) p95=%.1fms driver=%s" % [
			_frames, _acc_ms / _frames, 1000.0 / (_acc_ms / _frames), p95,
			RenderingServer.get_current_rendering_driver_name()])
	if mode == "live":
		# 可走动预览：WASD 移动，鼠标不动
		var dir := Vector3.ZERO
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
			dir.z -= 1
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
			dir.z += 1
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
			dir.x -= 1
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
			dir.x += 1
		if dir.length() > 0.1:
			dir = dir.normalized()
			actor.position += dir * delta * 1.1
			actor.position.x = clamp(actor.position.x, -3.9, 3.9)
			actor.position.z = clamp(actor.position.z, -3.1, 3.1)
			actor.rotation.y = atan2(dir.x, dir.z)
			if is_lowpoly:
				actor.set_pose_walk(Time.get_ticks_msec() * 0.0075, 1.0, Time.get_ticks_msec() * 0.001)
			else:
				actor.set_walk_state(true, 0)
				actor.advance(delta)
		else:
			if is_lowpoly:
				actor.set_pose_idle(Time.get_ticks_msec() * 0.001)
			else:
				actor.set_walk_state(false, 0)
				actor.advance(delta)
		# 相机跟随，保持教室构图
		var target: Vector3 = actor.position + Vector3(0, 1.0, 0)
		var want: Vector3 = target + Vector3(1.85, 0.42, 1.95)
		cam.position = cam.position.lerp(want, 1.0 - pow(0.02, delta))
		cam.look_at(target, Vector3.UP)
		cam.fov = 46.0
		return
	_apply_time(t + delta)
