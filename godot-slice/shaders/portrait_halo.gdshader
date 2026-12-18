shader_type canvas_item;
// 立绘外圈暖色柔光：只在圆外形成一圈很淡的辉光，让立绘从背景里浮起来。
uniform vec4 glow_color : source_color = vec4(1.0, 0.70, 0.40, 1.0);
uniform float inner = 0.86;             // 光环内径（与立绘圆半径对齐）
uniform float outer = 1.0;
uniform float strength = 0.42;

void fragment() {
	float r = length(UV - 0.5) * 2.0;
	float ring = smoothstep(inner - 0.10, inner + 0.02, r)
			* (1.0 - smoothstep(outer - 0.12, outer, r));
	float core = (1.0 - smoothstep(0.0, inner, r)) * 0.16;   // 圆心淡提亮
	float a = (ring * strength + core) * glow_color.a;
	COLOR = vec4(glow_color.rgb, a);
}
