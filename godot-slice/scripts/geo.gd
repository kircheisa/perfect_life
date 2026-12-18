class_name Geo
extends RefCounted
## 程序化低模几何：椭球头、发际线头套、球面贴片（眼睛/眉毛/嘴）、飘带、平板。
## 全部为 Forward+ 下可用的 ArrayMesh，低模口径（面数见报告）。


static func _emit(st: SurfaceTool, pts: Array, uvs: Array, idx: Array) -> void:
	for k in idx:
		st.set_uv(uvs[k])
		st.add_vertex(pts[k])


static func grid_mesh(rows_pts: Array, rows_uvs: Array, nx: int, ny: int, flip := false) -> ArrayMesh:
	## rows_pts/rows_uvs: 二维数组 [ny+1][nx+1]，这里拍平成一维
	var pts := []
	var uvs := []
	for row in rows_pts:
		for p in row:
			pts.append(p)
	for row in rows_uvs:
		for u in row:
			uvs.append(u)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(ny):
		for j in range(nx):
			var a := i * (nx + 1) + j
			var b := a + 1
			var c := a + (nx + 1)
			var d := c + 1
			if flip:
				_emit(st, pts, uvs, [a, c, b, b, c, d])
			else:
				_emit(st, pts, uvs, [a, b, c, b, d, c])
	st.generate_normals()
	return st.commit()


static func head_deform(n: Vector3, r: float) -> Vector3:
	## 头部形变：正面略平、下颌收窄、后脑略长、下巴前探。
	var x := n.x
	var y := n.y
	var z := n.z
	var low: float = max(0.0, -y)
	x *= 1.0 - 0.30 * pow(low, 1.6)
	z *= 1.0 - 0.08 * pow(low, 2.0)
	# 脸颊略鼓
	x *= 1.0 + 0.022 * (1.0 - abs(y))
	if z > 0.0:
		z *= 1.0 - 0.13 * z
	else:
		z *= 1.06
	var p := Vector3(x, y * 1.06, z) * r
	if y < 0.0 and z > 0.25:
		p.z += 0.008 * (-y)
	return p


static func head(r := 0.115, rings := 22, segs := 26) -> ArrayMesh:
	var pts := []
	var uvs := []
	for i in range(rings + 1):
		var theta: float = PI * float(i) / rings
		var row := []
		var rowuv := []
		for j in range(segs + 1):
			var phi: float = TAU * float(j) / segs
			var n := Vector3(sin(theta) * cos(phi), cos(theta), sin(theta) * sin(phi))
			row.append(head_deform(n, r))
			rowuv.append(Vector2(float(j) / segs, float(i) / rings))
		pts.append(row)
		uvs.append(rowuv)
	return grid_mesh(pts, uvs, segs, rings)


static func hair_cap(r := 0.118, segs := 34, rings := 9) -> ArrayMesh:
	## 头发底壳：正面发际线高（露额头），两侧下压到耳上，后脑向下延伸。
	var pts := []
	var uvs := []
	for i in range(rings + 1):
		var t := float(i) / rings
		var row_uv := []
		var row := []
		for j in range(segs + 1):
			var az: float = TAU * float(j) / segs
			var f: float = cos(az)  # 1=正前，-1=正后
			var el_max: float = lerp(deg_to_rad(-34.0), deg_to_rad(30.0), pow(clamp(f * 0.5 + 0.5, 0.0, 1.0), 1.15))
			var el: float = lerp(PI * 0.5, el_max, pow(t, 0.85))
			var dir := Vector3(sin(az) * cos(el), sin(el), cos(az) * cos(el))
			var p := dir * r
			p.y *= 1.02
			p.z *= 1.03
			row.append(p)
			row_uv.append(Vector2(float(j) / segs, t))
		pts.append(row)
		uvs.append(row_uv)
	return grid_mesh(pts, uvs, segs, rings)


static func patch(r: float, az_span: float, el_span: float, segs := 14) -> ArrayMesh:
	## 球面贴片：以 +Z 为中心的一小片球面，UV 0..1（v 向上），用于眼睛/眉毛/嘴。
	var pts := []
	var uvs := []
	for i in range(segs + 1):
		var v := float(i) / segs
		var el: float = lerp(-el_span * 0.5, el_span * 0.5, v)
		var row := []
		var rowuv := []
		for j in range(segs + 1):
			var u := float(j) / segs
			var az: float = lerp(-az_span * 0.5, az_span * 0.5, u)
			var dir := Vector3(sin(az) * cos(el), sin(el), cos(az) * cos(el))
			row.append(head_deform(dir, r))
			rowuv.append(Vector2(u, 1.0 - v))
		pts.append(row)
		uvs.append(rowuv)
	return grid_mesh(pts, uvs, segs, segs)


static func ribbon(w_top: float, w_bot: float, length: float, segs := 8, sway := 0.0) -> ArrayMesh:
	## 竖直下垂的飘带（红领巾两条尾巴），带一点前后弯。
	var pts := []
	var uvs := []
	for i in range(segs + 1):
		var t := float(i) / segs
		var w: float = lerp(w_top, w_bot, t)
		var y := -length * t
		var z := sin(t * 2.4) * sway
		pts.append([Vector3(-w * 0.5, y, z), Vector3(w * 0.5, y, z)])
		uvs.append([Vector2(0.0, t), Vector2(1.0, t)])
	return grid_mesh(pts, uvs, 1, segs)


static func scarf(w: float, length: float, segs := 6, curve := 0.02) -> ArrayMesh:
	## 红领巾前片：上宽下尖，微微贴胸弧。
	var pts := []
	var uvs := []
	for i in range(segs + 1):
		var t := float(i) / segs
		var ww: float = w * (1.0 - t) ** 1.15 + 0.004
		var y := -length * t
		var z := -curve * sin(t * PI * 0.8)
		pts.append([Vector3(-ww * 0.5, y, z), Vector3(ww * 0.5, y, z)])
		uvs.append([Vector2(0.0, t), Vector2(1.0, t)])
	return grid_mesh(pts, uvs, 1, segs)


static func quad_mesh(w: float, h: float) -> Mesh:
	var q := QuadMesh.new()
	q.size = Vector2(w, h)
	return q


static func count_faces(m: Mesh) -> int:
	return int(m.get_faces().size() / 3)
