shader_type canvas_item;
// 圆形柔边立绘：把 256×256 方形胸像裁成圆形，边缘做柔和过渡，并加一层暖色描边。
// 直接采 TextureRect 自己的 TEXTURE，避免「没贴图就不发绘制指令」导致立绘不显示。
uniform float zoom = 1.04;              // 略微放大，避免圆边切到脸
uniform float feather = 0.055;          // 柔边宽度（0–0.2）
uniform vec3 tint = vec3(1.02, 1.0, 0.96);
uniform float brightness = 1.0;
uniform vec3 rim_color : source_color = vec3(1.0, 0.78, 0.46);
uniform float rim_width = 0.035;
uniform float rim_strength = 0.55;

void fragment() {
	vec2 uv = (UV - 0.5) / zoom + 0.5;
	vec3 c = texture(TEXTURE, uv).rgb * tint * brightness;

	float r = length(UV - 0.5) * 2.0;
	float a = 1.0 - smoothstep(1.0 - feather, 1.0, r);

	// 贴边的一圈暖光，让圆形边界不发死
	float band = smoothstep(1.0 - feather - rim_width, 1.0 - feather * 0.45, r)
			* (1.0 - smoothstep(1.0 - feather * 0.2, 1.0, r));
	c = mix(c, rim_color, band * rim_strength);
	a = max(a, band * rim_strength * 0.9);

	COLOR = vec4(c, a);
}
