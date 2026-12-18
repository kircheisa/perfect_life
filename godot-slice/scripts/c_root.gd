extends Node3D
## 方案 C：像素底图场景 + 像素行走图 + 拟真对话立绘。
##
## 场景：build/app 的教室四层 PNG（far/mid/floor/fore，480×270）作为 3D 贴片按深度分层摆放，
##   每层按 (CAM_D - z) / CAM_D 补偿尺寸，使四层在屏幕上逐像素对齐；贴图一律最近邻。
## 相机：固定距离 + 只变焦（fov 30 → 26）。推拉会把各层放大倍数改坏、露出底图外沿，
##   变焦则是整体等比放大，分层对齐不会被破坏。
## 光：暖色主光（带窗形 cookie）+ 冷补光，浅景深只虚化远景层与前景层。
## 角色：32×48 像素行走图（四向 6 走 + 4 待机），Sprite3D + 暖色外沿 + 贴地软影。
## 对话：底部深色对话条 + 340px 圆形柔边立绘（calm/smile/angry/sad），立绘在 CanvasLayer，
##   不吃场景景深。

const PX := 0.027                     # 1 像素 = 0.027 m（48px ≈ 1.30 m）
const FRAME_W := 480.0
const FRAME_H := 270.0
const CAM_D := 13.6                   # 相机到「地面层」的距离
const FOV_WIDE := 30.0                # 30° 时 480×270 正好铺满 960×540（像素整数 2×）
const FOV_CLOSE := 25.8
const LAYER_Z := {"floor": 0.0, "mid": -1.2, "far": -2.4, "fore": 1.2}
const ACTOR_Z := 1.35                 # 站在前景层之前：前景层里有几颗飘尘光点正好在角色身高这一带
const FEET_SCREEN_Y := 226.0          # 脚底落在底图像素行（floor 层可走区）

const FLT_FAR := 15.05                # mid 层 14.8 → 清楚；far 层 16.0 → 虚

const SHEET := "res://assets/chars/char-fangluo-walk6-idle4-320x192.png"
const EXPRS := ["calm", "smile", "angry", "sad"]
const SHOT_NAMES := ["01-wide", "02-walk", "03-dialogue-calm", "04-dialogue-smile",
	"05-dialogue-angry", "06-dialogue-sad"]

var cam: Camera3D
var actor: Sprite3D
var rim: Sprite3D
var shadow: Sprite3D
var holder: Node3D
var ui: CanvasLayer
var bar: PanelContainer
var halo: ColorRect
var portrait: TextureRect
var name_label: Label
var text_label: Label
var tag: Label

var mode := "live"
var out_dir := ""
var dbg_hide := ""
var only := -1
var t := 0.0
var expr := ""
var _frames := 0


func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var kv := a.split("=")
		if kv.size() < 2:
			continue
		match kv[0]:
			"--mode":
				mode = kv[1]
			"--out":
				out_dir = kv[1]
			"--hide":
				dbg_hide = kv[1]
			"--only":
				only = int(kv[1])
	if out_dir == "":
		out_dir = ProjectSettings.globalize_path("res://captures/c")
	DirAccess.make_dir_recursive_absolute(out_dir)
	print("[c] mode=%s out=%s" % [mode, out_dir])
	_build_environment()
	_build_stage()
	_build_actor()
	_build_camera()
	_build_ui()
	_at(0.0)
	if dbg_hide != "":
		for n in dbg_hide.split(","):
			var node := find_child(n, true, false)
			if node:
				node.visible = false
				print("[c] hide ", n, " ok")
			else:
				print("[c] hide ", n, " NOT FOUND")
	if mode == "shots":
		_run_shots()
	elif mode == "bench":
		_run_bench()


# ---------------------------------------------------------------- 环境
func _build_environment() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.055, 0.05, 0.045)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.80, 0.74, 0.66)
	env.ambient_light_energy = 0.30
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.98
	env.tonemap_white = 6.0
	# 轻微辉光：阈值 1.15，只有窗外那层（额外给了 emission）会泛光；
	# 地砖上的亮黄像素在 1.0 以下，不会糊成光斑。
	env.glow_enabled = true
	env.glow_intensity = 0.30
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.15
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.03
	env.adjustment_saturation = 1.03
	we.environment = env
	add_child(we)


# ---------------------------------------------------------------- 像素分层
func _layer(lname: String, z: float) -> void:
	var dist: float = CAM_D - z
	var scale_k: float = dist / CAM_D
	var q := QuadMesh.new()
	q.size = Vector2(FRAME_W * PX * scale_k, FRAME_H * PX * scale_k)
	var mi := MeshInstance3D.new()
	mi.name = "Layer_" + lname
	mi.mesh = q
	mi.position = Vector3(0, 0, z)
	var m := StandardMaterial3D.new()
	m.albedo_texture = load("res://assets/c/scene-classroom-autumn-layer-%s.png" % lname)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	m.alpha_scissor_threshold = 0.02
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	m.roughness = 1.0
	if lname == "far":
		# 窗外景不参与实光，保持原画明度；额外给一点 emission 让它刚好过辉光阈值
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.emission_enabled = true
		m.emission_texture = m.albedo_texture
		m.emission_energy_multiplier = 0.42
	else:
		# 像素底图是「已经画好光」的：实光只做一层薄染色，emission 把原画明度托住
		m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL
		m.albedo_color = Color(0.86, 0.84, 0.80)
		m.emission_enabled = true
		m.emission_texture = m.albedo_texture
		m.emission_energy_multiplier = 0.58
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)


func _build_stage() -> void:
	for n in ["far", "mid", "floor", "fore"]:
		_layer(n, LAYER_Z[n])

	# 主光：从相机一侧斜上打下来，带窗框 cookie，让地面浮出一块窗形暖光。
	# （像素层是朝相机的平面，侧后方的光 N·L ≤ 0 完全打不上，这是 billboard 场景的物理限制。）
	var key := SpotLight3D.new()
	key.name = "Key"
	key.position = Vector3(-3.6, 4.0, 11.4)
	key.look_at_from_position(key.position, Vector3(0.6, -2.6, 0.0), Vector3.UP)
	key.spot_range = 30.0
	key.spot_angle = 52.0
	key.spot_angle_attenuation = 0.85
	key.light_color = Color(1.0, 0.72, 0.44)
	key.light_energy = 1.75
	key.light_specular = 0.0
	key.light_projector = load("res://assets/tex/sun_cookie.png")
	key.shadow_enabled = false
	add_child(key)

	# 冷补光：压住整体发黄，从右侧低角度进来
	var fill := OmniLight3D.new()
	fill.name = "Fill"
	fill.position = Vector3(3.6, 0.6, 7.2)
	fill.light_color = Color(0.68, 0.80, 1.0)
	fill.light_energy = 0.45
	fill.omni_range = 16.0
	fill.omni_attenuation = 1.2
	fill.shadow_enabled = false
	add_child(fill)


# ---------------------------------------------------------------- 角色
func _build_actor() -> void:
	var d: float = CAM_D - ACTOR_Z
	var visible_h: float = FRAME_H * PX * (d / CAM_D)
	var feet_y: float = (0.5 - FEET_SCREEN_Y / FRAME_H) * visible_h
	var px: float = PX * (d / CAM_D)

	holder = Node3D.new()
	holder.name = "Actor"
	holder.position = Vector3(-2.7, feet_y, ACTOR_Z)
	add_child(holder)

	# 贴地软影：像素场景没有可投影的水平地面（相机是正投影视角），用压扁的软椭圆代替
	shadow = Sprite3D.new()
	shadow.name = "Shadow"
	shadow.texture = load("res://assets/tex/blob_shadow.png")
	shadow.pixel_size = 0.0042
	shadow.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	shadow.shaded = false
	shadow.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	shadow.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
	shadow.modulate = Color(0.05, 0.03, 0.02, 0.46)
	shadow.no_depth_test = false
	shadow.position = Vector3(0.028, 0.006, -0.012)
	shadow.scale = Vector3(1.0, 0.34, 1.0)
	holder.add_child(shadow)

	# 暖色外沿：同图放大 7.5%，叠加混合，做「暖侧逆光」的轮廓光
	rim = Sprite3D.new()
	rim.name = "Rim"
	rim.texture = load(SHEET)
	rim.hframes = 10
	rim.vframes = 4
	rim.pixel_size = px * 1.075
	rim.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	rim.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	var rm := StandardMaterial3D.new()
	rm.albedo_texture = load(SHEET)
	rm.albedo_color = Color(1.0, 0.52, 0.22)
	rm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	rm.alpha_scissor_threshold = 0.15
	rm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	rm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	rim.material_override = rm
	rim.position = Vector3(0, 0.648, -0.008)
	holder.add_child(rim)

	actor = Sprite3D.new()
	actor.name = "Sprite"
	actor.texture = load(SHEET)
	actor.hframes = 10
	actor.vframes = 4
	actor.pixel_size = px
	actor.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	actor.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	actor.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	actor.shaded = false
	actor.double_sided = true
	actor.modulate = Color(1.0, 0.975, 0.935)
	actor.frame = 6
	actor.position = Vector3(0, 0.648, 0)
	holder.add_child(actor)


# ---------------------------------------------------------------- 相机
func _build_camera() -> void:
	cam = Camera3D.new()
	cam.name = "Cam"
	cam.fov = FOV_WIDE
	cam.near = 0.5
	cam.far = 60.0
	cam.position = Vector3(0, 0, CAM_D)
	var attr := CameraAttributesPractical.new()
	# 只虚化远景层：fore 层在角色之前，做前景虚化会把它的飘尘糊成贴在角色胸口的黄斑
	attr.dof_blur_far_enabled = true
	attr.dof_blur_far_distance = FLT_FAR
	attr.dof_blur_far_transition = 0.55
	attr.dof_blur_near_enabled = false
	attr.dof_blur_amount = 0.08
	cam.attributes = attr
	add_child(cam)
	cam.current = true
	cam.look_at(Vector3(0, 0, 0), Vector3.UP)


# ---------------------------------------------------------------- 对话界面
func _build_ui() -> void:
	ui = CanvasLayer.new()
	ui.layer = 95
	add_child(ui)

	var font_reg: FontFile = load("res://assets/fonts/NotoSansSC-Regular.otf")
	var font_bold: FontFile = load("res://assets/fonts/NotoSansSC-Bold.otf")

	tag = Label.new()
	tag.name = "Tag"
	tag.text = "方案 C · 像素场景 + 拟真立绘"
	tag.add_theme_font_override("font", font_bold)
	tag.add_theme_font_size_override("font_size", 15)
	tag.add_theme_color_override("font_color", Color(1, 1, 1, 0.72))
	tag.position = Vector2(24, 16)
	ui.add_child(tag)

	# 圆形柔边立绘的外圈暖光（先加：被对话条盖住下半圈）
	halo = ColorRect.new()
	halo.name = "Halo"
	halo.position = Vector2(300, 34)
	halo.size = Vector2(360, 360)
	halo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var hm := ShaderMaterial.new()
	hm.shader = load("res://shaders/portrait_halo.gdshader")
	halo.material = hm
	ui.add_child(halo)

	# 底部对话条
	bar = PanelContainer.new()
	bar.name = "Bar"
	bar.position = Vector2(56, 384)
	bar.size = Vector2(848, 134)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.043, 0.038, 0.036, 0.955)
	sb.border_color = Color(0.86, 0.68, 0.34, 0.42)
	sb.border_width_top = 1
	sb.border_width_bottom = 1
	sb.set_corner_radius_all(3)
	bar.add_theme_stylebox_override("panel", sb)
	ui.add_child(bar)

	var margin := MarginContainer.new()
	margin.name = "Body"
	margin.add_theme_constant_override("margin_left", 34)
	margin.add_theme_constant_override("margin_top", 15)
	margin.add_theme_constant_override("margin_right", 34)
	margin.add_theme_constant_override("margin_bottom", 12)
	bar.add_child(margin)

	var vb := VBoxContainer.new()
	vb.name = "VB"
	vb.add_theme_constant_override("separation", 9)
	margin.add_child(vb)

	name_label = Label.new()
	name_label.add_theme_font_override("font", font_bold)
	name_label.add_theme_font_size_override("font_size", 19)
	name_label.add_theme_color_override("font_color", Color(1.0, 0.845, 0.49))
	vb.add_child(name_label)

	text_label = Label.new()
	text_label.add_theme_font_override("font", font_reg)
	text_label.add_theme_font_size_override("font_size", 23)
	text_label.add_theme_color_override("font_color", Color(0.968, 0.950, 0.922))
	text_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vb.add_child(text_label)

	# 圆形柔边立绘（340px），下沿正好落在对话条上沿
	portrait = TextureRect.new()
	portrait.name = "Portrait"
	portrait.position = Vector2(310, 44)
	portrait.size = Vector2(340, 340)
	portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	portrait.stretch_mode = TextureRect.STRETCH_SCALE
	portrait.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var pm := ShaderMaterial.new()
	pm.shader = load("res://shaders/portrait_circle.gdshader")
	portrait.material = pm
	ui.add_child(portrait)


func _set_dialogue(visible_now: bool, e := "calm") -> void:
	bar.visible = visible_now
	portrait.visible = visible_now
	halo.visible = visible_now
	if not visible_now:
		expr = ""
		return
	expr = e
	name_label.text = "方洛"
	match e:
		"smile":
			text_label.text = "张伟，你拉链开了。"
		"angry":
			text_label.text = "……又是这句。行，我认。"
		"sad":
			text_label.text = "可是，我还是想坐靠窗的位子。"
		_:
			text_label.text = "靠窗的位子，还空着。"
	var pm: ShaderMaterial = portrait.material
	pm.set_shader_parameter("brightness", 1.0)
	portrait.texture = load("res://assets/c/bust-fangluo-%s.webp" % e)


# ---------------------------------------------------------------- 时间线
func _at(time: float) -> void:
	t = time

	# 变焦：全景 → 中景 → 对话缓推（只改 fov，不动相机位置，分层对齐不破）
	var fov := FOV_WIDE
	var u := 0.0
	if time < 3.5:
		u = clamp(time / 3.5, 0.0, 1.0) * 0.35
	elif time < 7.5:
		u = 0.35 + clamp((time - 3.5) / 4.0, 0.0, 1.0) * 0.35
	else:
		u = 0.70 + clamp((time - 7.5) / 9.0, 0.0, 1.0) * 0.30
	fov = lerp(FOV_WIDE, FOV_CLOSE, u)
	cam.fov = fov

	# 角色走位：3.3s 起步，7.4s 停（向右横穿教室，最后停在画面中央、
	# 正好被圆形立绘挡住，对话时不至于从对话框后面露出半个头）
	var walk_t0 := 3.3
	var walk_t1 := 7.4
	var p0 := Vector3(-3.5, 0, 0)
	var p1 := Vector3(0.05, 0, 0)
	var walking := false
	var pos: Vector3 = p0
	var base_y: float = holder.position.y
	if time <= walk_t0:
		pos = p0
	elif time <= walk_t1:
		pos = p0.lerp(p1, (time - walk_t0) / (walk_t1 - walk_t0))
		walking = true
	else:
		pos = p1
	holder.position = Vector3(pos.x, base_y, ACTOR_Z)
	# 进入对话后角色整组隐藏：像素小人只有 96px 高，站在对话框后面只会露出半个头，
	# 而对话的主体本来就是圆形立绘，索性切掉（视频里表现为一次干净的切换）。
	holder.visible = time < 8.55

	# 第 0 行面向镜头（待机），第 2 行向右（行走）；0–5 走，6–9 待机
	if walking:
		actor.frame = int(floor((time - walk_t0) * 11.0)) % 6 + 2 * 10
		rim.frame = actor.frame
		# 走路时影子随步频轻微起伏
		shadow.modulate.a = 0.42 + 0.06 * sin((time - walk_t0) * 11.0 * PI)
	else:
		actor.frame = 6 + int(floor(time * 2.6)) % 4
		rim.frame = actor.frame
		shadow.modulate.a = 0.46

	# 对话：8.5s 开始，四种表情轮换
	if time < 8.5:
		_set_dialogue(false)
	elif time < 11.5:
		_set_dialogue(true, "calm")
	elif time < 14.0:
		_set_dialogue(true, "smile")
	elif time < 16.5:
		_set_dialogue(true, "angry")
	else:
		_set_dialogue(true, "sad")


# ---------------------------------------------------------------- 出图 / 录像 / 测帧
func _run_shots() -> void:
	await get_tree().process_frame
	var shots := [
		{"name": SHOT_NAMES[0], "t": 0.8},
		{"name": SHOT_NAMES[1], "t": 5.6},
		{"name": SHOT_NAMES[2], "t": 9.6},
		{"name": SHOT_NAMES[3], "t": 12.6},
		{"name": SHOT_NAMES[4], "t": 15.2},
		{"name": SHOT_NAMES[5], "t": 17.4},
	]
	for s in shots:
		if only >= 0 and shots.find(s) != only:
			continue
		_at(s["t"])
		for k in range(4):
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		var img := get_viewport().get_texture().get_image()
		var path: String = out_dir + "/" + str(s["name"]) + ".png"
		img.save_png(path)
		print("[c] shot ", path, " ", img.get_size())
	get_tree().quit()


func _run_bench() -> void:
	await get_tree().process_frame
	var frames := 150
	var t0 := Time.get_ticks_usec()
	for i in range(frames):
		_at(fmod(float(i) / 30.0, 18.0))
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var ms := (Time.get_ticks_usec() - t0) / 1000.0 / frames
	print("[c-bench] driver=%s fps=%.2f frame_ms=%.2f" % [
		RenderingServer.get_current_rendering_driver_name(), 1000.0 / ms, ms])
	get_tree().quit()


func _process(delta: float) -> void:
	if mode == "shots" or mode == "bench":
		return
	_frames += 1
	if _frames == 120:
		print("[c-fps] fps≈%.2f driver=%s" % [
			1000.0 / max(0.001, delta * 1000.0), RenderingServer.get_current_rendering_driver_name()])
	t += delta
	if t > 18.0:
		t = 0.0
	_at(t)
