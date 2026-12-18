shader_type canvas_item;
// 全屏调色：暖调分离（亮部偏暖、暗部偏冷）+ 暗角 + 极轻色散 + 胶片颗粒。
// 目的是让 3D 出片带一点 HD2D 的手绘/胶片感，而不是纯引擎默认直出。

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform float vignette : hint_range(0.0, 1.5) = 0.55;
uniform float grain : hint_range(0.0, 0.2) = 0.035;
uniform float ca : hint_range(0.0, 0.01) = 0.0018;
uniform float saturation : hint_range(0.0, 2.0) = 1.05;
uniform float contrast : hint_range(0.5, 2.0) = 1.03;
uniform float lift : hint_range(-0.1, 0.1) = 0.008;
uniform vec3 warm : source_color = vec3(1.035, 0.995, 0.945);
uniform vec3 cool : source_color = vec3(0.975, 0.995, 1.035);

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 d = uv - vec2(0.5);
	float r2 = dot(d, d);
	vec2 off = d * ca * (0.4 + r2 * 6.0);

	vec3 col;
	col.r = texture(screen_tex, uv + off).r;
	col.g = texture(screen_tex, uv).g;
	col.b = texture(screen_tex, uv - off).b;

	float l = dot(col, vec3(0.299, 0.587, 0.114));
	col *= mix(cool, warm, smoothstep(0.18, 0.88, l));
	col = mix(vec3(l), col, saturation);
	col = (col - 0.5) * contrast + 0.5 + lift;

	float v = smoothstep(1.12, 0.28, length(d) * 1.32);
	col *= mix(1.0, v, vignette);

	float n = fract(sin(dot(uv * vec2(1271.3, 613.7) + TIME, vec2(12.9898, 78.233))) * 43758.5453);
	col += (n - 0.5) * grain;

	COLOR = vec4(max(col, vec3(0.0)), 1.0);
}
