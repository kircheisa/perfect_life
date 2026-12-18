extends Node3D
## 方案 B：2D 立牌。
## 走路用现有 320×192 像素图集（10×4 格：6 走 + 4 待机，四向）做 Sprite3D，
## 对话近景用胸像羽化卡（MeshInstance + alpha hash）做 billboard。
## 两者都落在 3D 场景里，吃实时灯光与相机景深，是"最省事的迁移路线"的上限样本。

const SHEET := "res://assets/chars/char-fangluo-walk6-idle4-320x192.png"
const BUST := "res://assets/tex/bust_fangluo_cutout.png"

var sprite: Sprite3D
var card: MeshInstance3D
var mode := "sprite"

var _walk_t := 0.0
var _walk_phase := 0.0
var _dir_row := 0        # 0=down 1=up 2=right 3=left
var _moving := false


func build() -> void:
	sprite = Sprite3D.new()
	sprite.name = "PixelBoard"
	sprite.texture = load(SHEET)
	sprite.hframes = 10
	sprite.vframes = 4
	sprite.pixel_size = 0.0262          # 48px 高 ≈ 1.26 m
	sprite.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.shaded = true
	sprite.modulate = Color(0.82, 0.80, 0.78)
	sprite.double_sided = true
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sprite.position = Vector3(0, 0.63, 0)
	sprite.frame = 6
	add_child(sprite)

	card = MeshInstance3D.new()
	card.name = "BustCard"
	var q := QuadMesh.new()
	q.size = Vector2(0.62, 0.62)
	card.mesh = q
	var m := StandardMaterial3D.new()
	m.albedo_texture = load(BUST)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	m.alpha_scissor_threshold = 0.45
	m.roughness = 0.72
	m.metallic_specular = 0.25
	m.rim_enabled = true
	m.rim = 0.5
	m.rim_tint = 0.6
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	m.emission_enabled = true
	m.emission_texture = load(BUST)
	m.emission_energy_multiplier = 0.16
	card.material_override = m
	card.position = Vector3(0, 1.02, 0)
	card.visible = false
	add_child(card)


func set_mode(m: String) -> void:
	mode = m
	sprite.visible = m == "sprite"
	card.visible = m == "card"


func set_walk_state(moving: bool, dir_row: int) -> void:
	_moving = moving
	_dir_row = clamp(dir_row, 0, 3)


func advance(dt: float) -> void:
	if _moving:
		_walk_phase += dt * 11.0
		sprite.frame = _dir_row * 10 + int(floor(_walk_phase)) % 6
	else:
		_walk_t += dt
		sprite.frame = _dir_row * 10 + 6 + int(floor(_walk_t * 3.2)) % 4


func face_camera(cam: Camera3D, card_mode := true) -> void:
	# Sprite3D 自己 billboard；胸像卡在 CPU 上对齐相机（保持 Y 轴向上）
	if card_mode and card.visible:
		var t := cam.global_transform
		var basis := Basis(t.basis.x.normalized(), t.basis.y.normalized(), t.basis.z.normalized())
		basis.x = -basis.x
		basis.z = -basis.z
		card.global_transform = Transform3D(basis, card.global_position)
