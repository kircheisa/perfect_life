class_name Mats
extends RefCounted
## 材质工厂：皮肤（SSS 假次表面）、头发（各向异性 + alpha 卡）、布料、木器、粉笔板等。

const TEX := "res://assets/tex/"

static var _cache := {}


static func _load(name: String) -> Texture2D:
	var key := "tex:" + name
	if _cache.has(key):
		return _cache[key]
	var tex: Texture2D = load(TEX + name)
	_cache[key] = tex
	return tex


static func base(name: String) -> StandardMaterial3D:
	if _cache.has(name):
		return _cache[name]
	var m := StandardMaterial3D.new()
	_cache[name] = m
	return m


# ------------------------------------------------------------------ 人物
static func skin() -> StandardMaterial3D:
	var key := "skin"
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.615, 0.455, 0.385)
	m.roughness = 0.42
	m.metallic_specular = 0.42
	# 半写实关键：次表面散射让边缘透出暖血色
	m.subsurf_scatter_enabled = true
	m.subsurf_scatter_strength = 0.34
	m.subsurf_scatter_skin_mode = true
	m.subsurf_scatter_transmittance_color = Color(0.92, 0.42, 0.35)
	m.subsurf_scatter_transmittance_depth = 0.032
	m.rim_enabled = true
	m.rim = 0.28
	m.rim_tint = 0.55
	_cache[key] = m
	return m


static func skin_face() -> StandardMaterial3D:
	## 头部专用：带颊色/眼窝/颌影的脸部贴图，其余皮肤部件用纯色 skin()
	var key := "skin_face"
	if _cache.has(key):
		return _cache[key]
	var m := skin()
	var m2: StandardMaterial3D = m.duplicate()
	m2.albedo_texture = _load("skin_face.png")
	m2.albedo_color = Color(1, 1, 1)
	_cache[key] = m2
	return m2


static func hair() -> StandardMaterial3D:
	var key := "hair"
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.062, 0.052, 0.049)
	m.roughness = 0.31
	m.metallic_specular = 0.55
	m.anisotropy_enabled = true
	m.anisotropy = 0.85
	m.rim_enabled = true
	m.rim = 0.45
	m.rim_tint = 0.5
	_cache[key] = m
	return m


static func hair_card(tex_name: String) -> StandardMaterial3D:
	var key := "haircard:" + tex_name
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_texture = _load(tex_name)
	m.albedo_color = Color(1, 1, 1)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	m.alpha_scissor_threshold = 0.42
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.roughness = 0.30
	m.metallic_specular = 0.6
	m.anisotropy_enabled = true
	m.anisotropy = 1.0
	m.rim_enabled = true
	m.rim = 0.55
	m.rim_tint = 0.5
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	_cache[key] = m
	return m


static func decal(tex_name: String, threshold := 0.22) -> StandardMaterial3D:
	## 脸部件贴片：alpha scissor，不写高光（避免出现卡片高光）
	var key := "decal:" + tex_name
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_texture = _load(tex_name)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	m.alpha_scissor_threshold = threshold
	m.roughness = 0.35
	m.metallic_specular = 0.3
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	_cache[key] = m
	return m


static func cloth(tex_name: String, tint := Color(1, 1, 1), rough := 0.85) -> StandardMaterial3D:
	var key := "cloth:%s:%s" % [tex_name, tint]
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_texture = _load(tex_name)
	m.albedo_color = tint
	m.roughness = rough
	m.metallic_specular = 0.22
	m.uv1_scale = Vector3(3, 3, 3)
	_cache[key] = m
	return m


static func flat(color: Color, rough := 0.7, metallic := 0.0) -> StandardMaterial3D:
	var key := "flat:%s:%.2f:%.2f" % [color, rough, metallic]
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	m.metallic = metallic
	_cache[key] = m
	return m


# ------------------------------------------------------------------ 场景
static func wood(name := "desk_wood.png", scale := Vector3(1, 1, 1)) -> StandardMaterial3D:
	var key := "wood:%s:%s" % [name, scale]
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_texture = _load(name)
	m.roughness = 0.62
	m.metallic_specular = 0.3
	m.uv1_scale = scale
	_cache[key] = m
	return m


static func plaster_tinted(tex_name: String, tint: Color, scale := Vector3(2, 2, 2)) -> StandardMaterial3D:
	var key := "plaster:%s:%s:%s" % [tex_name, tint, scale]
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_texture = _load(tex_name)
	m.albedo_color = tint
	m.roughness = 0.92
	m.uv1_scale = scale
	_cache[key] = m
	return m


static func blackboard() -> StandardMaterial3D:
	var key := "blackboard"
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.albedo_texture = _load("blackboard.png")
	m.roughness = 0.55
	m.metallic_specular = 0.16
	_cache[key] = m
	return m


static func window_view() -> StandardMaterial3D:
	var key := "window_view"
	if _cache.has(key):
		return _cache[key]
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_texture = _load("exterior.png")
	m.albedo_color = Color(1.06, 1.02, 0.98)
	# 窗外自发光，让窗口成为画面里最亮的区域（HD2D 的过曝窗）
	m.emission_enabled = true
	m.emission_texture = _load("exterior.png")
	m.emission_energy_multiplier = 1.35
	_cache[key] = m
	return m


static func glass() -> StandardMaterial3D:
	if _cache.has("glass"):
		return _cache["glass"]
	var m := StandardMaterial3D.new()
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = Color(0.85, 0.9, 0.95, 0.06)
	m.roughness = 0.06
	m.metallic_specular = 0.9
	m.rim_enabled = true
	m.rim = 0.6
	_cache["glass"] = m
	return m
