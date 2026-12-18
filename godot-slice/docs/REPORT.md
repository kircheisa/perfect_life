# Godot 纵向切片报告（一间教室 + 方洛）

> 目的：用户要求「改用 Godot 重做视觉」，先做一个**可对比的纵向切片**，判断能否接近半写实 3D HD2D 参考
> （`references/assets/ref-char-fang-luo.jpg`、`ref-classroom-dusk.jpg`）：柔光皮肤、细发丝、暖侧逆光、浅景深。
> 范围：只在本目录 `godot-slice/` 内新建，**未改动** `build/app/`、剧情、数值与存档。

## 0. 一句话结论

- **引擎侧**：Godot 4.5 在一间教室 + 一个角色的尺度上，把「黄昏暖侧逆光 + 实时阴影 + 浅景深 + 皮肤次表面 + 发丝卡」
  这套目标效果全部跑通了，且这些在现在的网页灰盒里是**做不出来**的（2D 画布没有实时 3D 光照与景深）。
- **资产侧**：A（程序化低模 3D）**没有**达到参考图的半写实度——差距在「角色资产」而不在引擎：没有雕刻/法线/贴图就没有皮纹与骨相。
  B（2D 立牌）用现成半写实胸像，近景观感立刻接近参考，但一动就散（没有转面、没有体光、没有投影）。
- **建议**：若要继续，**A+B 混合**最划算——3D 教室与灯光/景深（本切片已验证），角色用**现成 2D 立牌/胸像**，
  关键近景再叠一层「高质 2D + 3D 光」；全 3D 角色需要外包建模与绑定，是本项目当前资产管线里不存在的一环。
- **风险**：Web 导出只能用 Compatibility 渲染器，**景深/SSS/SSAO/体积雾全部不可用**（本切片的美感有一半来自这些），
  且 wasm 36.3 MB（gzip 8.8 MB），与「首包 ≤ 15 MB」的既有约束冲突。

## 1. Godot 安装方式与版本

| 项 | 值 |
| --- | --- |
| 版本 | **Godot 4.5.stable**（`Godot_v4.5-stable_linux.x86_64`，单文件 129.6 MB） |
| 来源 | `https://github.com/godotengine/godot/releases/download/4.5-stable/Godot_v4.5-stable_linux.x86_64.zip` |
| 安装方式 | 解压即用，无 root、无包管理器；`chmod +x` 后直接跑（本机放在 `/tmp/godot45/`，未入仓） |
| 导出模板 | 同一 release 的 `Godot_v4.5-stable_export_templates.tpz`（1.35 GB）解到 `~/.local/share/godot/export_templates/4.5.stable/` |
| 字体 | 系统只有 Noto CJK 的 `.ttc`，Godot 不收集合；用 fontTools 从 `NotoSansCJK-{Regular,Bold}.ttc` 抽出 SC 面并按本切片用字子集化（各 70 KB），许可证见 `assets/fonts/OFL.txt` |

沙箱本身没有 GPU、没有 DISPLAY、也没有 root，因此**额外做了两件事**（都在仓外，不污染工程）：

1. 显示：复用沙箱里的 Xvnc（`DISPLAY=:99`），Godot 以窗口模式离屏出图。
2. Vulkan：`/usr/lib/x86_64-linux-gnu/libvulkan.so.1.4.309` 有 loader 但**没有 ICD**；
   把 Debian 的 `mesa-vulkan-drivers_25.0.7-2+deb13u1_amd64.deb` 解包到 `/tmp/lavapipe`，
   用 `VK_ICD_FILENAMES=/tmp/lavapipe/usr/share/vulkan/icd.d/lvp_icd.json` 走 **lavapipe（CPU 光栅）**。
   不装这个也能跑（走 OpenGL Compatibility），但**没有景深/SSS/体积雾**，判断不了「能不能接近参考」。

复现命令（在 `godot-slice/` 下）：

```bash
export DISPLAY=:99
export VK_ICD_FILENAMES=/tmp/lavapipe/usr/share/vulkan/icd.d/lvp_icd.json
export LD_LIBRARY_PATH=/tmp/lavapipe/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
G=/tmp/godot45/Godot_v4.5-stable_linux.x86_64

$G --headless --path . --import                 # 首次导入贴图
$G --path . --rendering-driver vulkan -- --variant=a --mode=shots     # 方案 A 的 5 张 960×540 静帧
$G --path . --rendering-driver vulkan -- --variant=b --mode=shots     # 方案 B
$G --path . --rendering-driver vulkan --fixed-fps 30 --write-movie /tmp/a.avi --quit-after 420 -- --variant=a --mode=movie
$G --path . --rendering-driver vulkan -- --variant=a --mode=bench     # 帧率
$G --path . --rendering-driver vulkan -- --variant=a --mode=live      # 可走动预览（WASD）
$G --headless --path . --export-release "Web" web/index.html
```

`--mode=portrait` 是调试用的角色四视图 + 面部特写（本轮调脸就用它，参数已留在脚本里）。

## 2. 工程结构

```
godot-slice/
  project.godot            960×540、Forward+、MSAA 2×、电影 30fps
  main.tscn / scripts/main.gd       主控：搭场景 → 放角色 → 跑 14 秒运镜时间线 → 出图/录像/测帧/预览
  scripts/classroom.gd              教室：地板/双色墙/三扇西窗+窗外景/黑板讲台/16 套课桌椅/吊灯/尘土/灯光
  scripts/char_lowpoly.gd           方案 A：程序化低模方洛（44,164 三角面）
  scripts/char_billboard.gd         方案 B：Sprite3D 像素行走图 + 胸像羽化卡
  scripts/geo.gd                    造形工具：椭球头（形变）、发际线发壳、球面贴片、飘带、三角巾
  scripts/mats.gd                   材质：皮肤（SSS）、头发（各向异性+发卡）、布料、木器、窗外过曝景
  shaders/grade.gdshader            全屏调色：暖冷分离 + 暗角 + 极轻色散 + 颗粒
  assets/tex/                       全部程序化生成（tools/gen_textures.py，固定种子，可复算）
  assets/fonts/                     子集化的思源黑体 SC（OFL）
  assets/chars/ assets/busts/       从 build/app 复制（只读引用，未改动原文件）
  tools/gen_textures.py             贴图生成器（含从胸像采样肤色）
  captures/                         产出：a/ b/ compare/ video/ web/
```

## 3. 两版角色怎么做的

**A. 低模 3D（程序化，无外部模型）**
- 头：UV 球做形变（正面略平、下颌收窄、后脑略长），皮肤走 `StandardMaterial3D` 的**次表面散射 + rim**；
  脸用一张 2048×1024 的球面 UV 贴图（颊色、眼窝、颌影、鼻下阴影、嘴），眼睛是贴在头面上的**球面贴片**，眉毛是贴面片。
- 头发：发际线形状的**发壳**（按方位角变化的纬度截断）+ 24 张 alpha 发卡（刘海 7 / 头顶碎翘 5 / 两鬓与后脑 12），
  各向异性 + rim，48 色以内的深棕。
- 身体：圆柱/胶囊/球拼的校服（白 polo + 藏青袖与领）、红领巾、藏青短裤、白袜深蓝鞋；走路是正弦驱动的关节动画（7 个关节）。
- 总计 **44,164 三角面**，24 张发卡，1 张 2048 脸贴图，1 张 1024×512 皮肤色。**没有一个雕刻资产**。

**B. 2D 立牌（最省事路线）**
- 行走：直接用现成 `char-fangluo-walk6-idle4-320x192.png`（10×4 格：四向 × 6 走 + 4 待机）做 `Sprite3D`，
  `alpha_cut=discard` + `shaded`，所以它**吃实时灯光**、能被景深按深度虚化，但**没有转面**（永远正对镜头）。
- 近景：`busts5/bust-fangluo-calm.webp` 做椭圆羽化卡（alpha scissor），摆在 3D 空间里接光照与景深。
- 两版都加了地面软投影（blob shadow），否则立牌会「飘」。

## 4. 产出

| 内容 | 路径 |
| --- | --- |
| A 版 5 张 960×540 | `captures/a/01-wide.jpg` … `05-closeup.jpg`（全景 / 走位 / 中景 / 对话 / 特写） |
| B 版 5 张 960×540 | `captures/b/01-wide.jpg` … `05-closeup.jpg` |
| A 版视频 14s 30fps | `captures/video/slice-a-lowpoly.mp4` |
| B 版视频 14s 30fps | `captures/video/slice-b-billboard.mp4` |
| 三屏并排（网页版 / A / B） | `captures/compare/compare-wide.jpg`、`compare-closeup.jpg` |
| 网页版原图裁切（对比用） | `captures/compare/web-current-{classroom,dialogue}.jpg`（取自 `qa/shots/`，非新拍的） |
| Web 导出受挫证据 | `captures/web/webgl2-missing-in-sandbox.png` |

视频内容是同一条时间线：全景缓推 → 人物从过道走到黑板前（走过窗光）→ 停住转身 → 中景对话（字幕走上）→ 推到特写（浅景深）。
两版共用同一条运镜与台词，只有角色表现不同，便于对照。

## 5. 渲染后端与帧率

沙箱**没有 GPU**，下面全部是 **CPU 光栅**（lavapipe / llvmpipe）。这不是玩家侧的性能，只能用来**相对比较 A/B 与两套渲染器**。

| 渲染器 | 方案 | 960×540 平均帧率 | 单帧 | 说明 |
| --- | --- | --- | --- | --- |
| Vulkan / Forward+ | A 低模 | **3.05 fps** | 327.6 ms | 有 SSAO、SSR 关闭、体积雾、SSS、DOF、4K 阴影 |
| Vulkan / Forward+ | B 立牌 | **3.92 fps** | 255.3 ms | 少 44k 三角面与 SSS |
| OpenGL / Compatibility | A 低模 | 2.94 fps | 340.6 ms | 无 SSAO/SSS/DOF/体积雾（引擎直接跳过），画面明显「平」 |
| OpenGL / Compatibility | B 立牌 | 6.88 fps | 145.5 ms | 立牌在弱渲染器下反而更稳 |
| Movie Maker（Vulkan） | A / B | 280 / 220 ms/帧 | — | 录制时按固定 30fps 计时，所以视频仍是流畅 30fps |

- 场景负载：全场景 **47,486 三角面**（其中角色 44,164），约 260 个 MeshInstance，1 个方向光（4K 阴影）+ 2 个聚光 + 5 个点光，
  体积雾 96×96×64、SSAO、Glow、DOF 全开。
- **没有显卡的机器上做不了真机帧率结论**：集成显卡 960×540 跑这套参数的价值，需要在有 GPU 的机器上用 `--mode=bench` 复测一次。

## 6. 包体

| 项 | 大小 |
| --- | --- |
| `godot-slice/assets/`（贴图 + 字体 + 复制的图集） | 4.2 MB（最大单体：木地板 836 KB、脸蛋贴图 452 KB） |
| Web 导出 `index.pck` | 3.02 MB |
| Web 导出 `index.wasm`（Godot 4.5 引擎） | 36.3 MB |
| Web 导出 `index.js` + 图标等 | 0.32 MB |
| **Web 原始合计** | **≈ 40.4 MB** |
| **gzip 后合计** | **≈ 11.9 MB**（wasm 8.83 + pck 2.98 + js 0.10） |
| 桌面可执行（导出 Linux/Windows 时） | 引擎本体另算，pck 同上 3 MB 级 |

结论：**Web 端「首包 ≤ 15 MB」只有在服务器开 gzip/brotli 时勉强成立**，而且这还是「一间教室 + 一个角色」的量；
四章内容（9 张底图 + 更多角色 + 音频）会继续涨。这是迁移前必须拍板的一条。

## 7. 与当前网页版的并排差异

并排图：`captures/compare/compare-wide.jpg`、`compare-closeup.jpg`（左＝现在的 `build/app`，中＝A，右＝B）。

| 维度 | 现在的网页版（`build/app`） | A 低模 3D | B 2D 立牌 |
| --- | --- | --- | --- |
| 空间 | 2D 画布分层 + 2.5D 走位，透视靠画的 | 真 3D 房间，透视/遮挡/走位天然正确 | 真 3D 房间 + 一张永远正对镜头的片 |
| 光 | 画进像素里的「假光」，全局一个方向 | **实时方向光 + 窗形投影 + 暖侧逆光 + 吊灯冷补** | 立牌受同一套实时光，但只有一张法线朝镜头，逆光读不出体积 |
| 影 | 只有脚下接触阴影 | 真实时阴影（窗框在地板上的斑驳、桌椅投影） | 立牌不投影，需自己贴 blob |
| 皮肤 | 胸像是画好的半写实图，缩到 64×64 | SSS 让边缘透血色，但**没有皮纹/法线**，近看是塑料+卡通 | 直接用现成半写实胸像，**近景最像参考** |
| 头发 | 3 阶像素 + 高光 | 24 张 alpha 发卡，有丝感，但**发型是程序摆的**，剪影呆 | 胸像自带细发丝（印刷级），动起来是死的 |
| 景深 | 无 | **有**（`dof_blur_near/far`，随镜头拉近加强），是「像不像参考」的最大来源 | 有，但立牌本身是一张图，虚化只在卡片边缘起作用 |
| 面部可动 | 换帧 | 可转头、点头、说话时轻微动作 | 只能换帧/换图 |
| 可维护性 | 改剧情=改 JS 数据，改画=改 PNG | 改人物=改 GDScript 或换模型；美术进不来 | 换一张图即可，美术友好 |
| 与既有资产 | 是资产的原生格式 | 现有像素图/胸像都「用不上」，要么重做要么当贴片 | 现有资产 100% 复用 |

**结论性观察**（这是本次切片最有价值的一条）：
参考图的「高级感」里，**光照/景深/色彩占一半以上，角色资产占另一半**。切片证明了**前半部分用 Godot 可以做**，
也证明了**后半部分不会因为换引擎而自动变好**——A 版的脸是程序生成的，红线摆在那儿：没有雕刻与贴图，就只有卡通感。

## 8. 迁移四章的工作量与风险

**要重做的东西（按条目计，不是按人天）**

| 块 | 现在有什么 | Godot 里要什么 |
| --- | --- | --- |
| 角色 3D | 11 名角色 × 10 套动作（32×48 像素） | 若走 A：11 个模型 + 绑定 + 每角色 10 套动作；若走 B：0 个模型，只需图集导入 |
| 场景 | 9 张底图 + 4 个布局变体 | 每张底图对应一个 3D 场景（桌椅/黑板/窗/讲台可做可复用的程序化家具件） |
| 对话系统 | `build/app/js/` 里的剧情数据 + 打字机 + 分支 | 同等一套（Godot 里要重写：数据加载、逐字、分支、存档） |
| 存档 | localStorage | `user://` 本地存档（模型要重新定，见 REQUIREMENTS 的 P0） |
| UI | 像素风 DOM 面板 | 重做一遍（Control + 主题），字号/框体规范可沿用 ART_DIRECTION 第 8、15.3 节 |
| 音频 | 尚无 | 同上 |
| 验收 | `qa/` 191 张截图 + verification.json | 全部要重拍、重写自动化 |

**风险（按严重度）**

1. **Web 端体验腰斩（高）**：Web 导出只能 Compatibility，`DOF / SSS / SSAO / 体积雾 / Glow 高光`都不可用。
   本切片的美感有一半来自 Forward+，迁到 Web 后**观感会明显下降**——而本项目目标平台就是浏览器。
   可选对策：把「景深」改成屏幕后处理近似（自写全屏高斯 + 深度）、把「体积光」烘焙成片、把 SSS 换成预烘的脸部贴图。
2. **首包超限（高）**：wasm 36.3 MB（gzip 8.8 MB）+ pck 3 MB，已经吃掉 15 MB 预算的大半，四章内容还会涨。
3. **角色资产缺口（高）**：全 3D 需要建模/绑定/贴图/动作，这条管线本项目还没有；现有像素与胸像都不能直接变成 3D。
   若坚持全 3D，等于新增一条外包线，并且要重做 11 名角色。
4. **玩法系统重写（中）**：对话/分支/存档/UI/音效都要在 Godot 里重写一遍，剧情数据可以复用（纯数据），代码不能。
5. **性能与低端机（中）**：本机只有 CPU 光栅，**无法给真机结论**；ART_DIRECTION 14.8 明确要求低端设备可玩，
   而 Forward+ 的中高档特性在集显上要逐项砍。需要一次真机（集显/中端手机）复测。
6. **美术流程（中）**：现在改画=改 PNG；Godot 里改场景=改工程，策划/美术无法独立改，需要额外工具或导出流程。
7. **字体与中文（低）**：已解决（子集化 + OFL 入仓），但四章全文会撑大字体子集，需按需扩容。

**如果拍板「混合」的最小落地顺序**
1. 先把「教室 + 走位」做成 3D 场景件（本切片已给出可复用的 `classroom.gd`/`geo.gd` 与灯光参数）；
2. 角色先用 B（现成图集），把「近景用高质 2D 卡 + 3D 光 + 景深」做成对话标准表现；
3. 再逐章判断哪些角色值得升级成 3D（主角近景优先），并同步做 Web 端的景深近似后处理。

## 9. 没做到的 / 已知缺口（如实）

- **面部仍是程序化产物**：A 版的脸只有「球面 + 贴片 + 一张 2048 UV 贴图」，没有骨相与皮纹；
  中途遇到的两个坑记在这里以免重踩：①球面贴片在下颌区（负纬度）会陷进头里，改「平板贴片 + 显式坐标」或烘进 UV 贴图；
  ②角色特写时下巴被主光打过曝，会**把嘴吃掉**（浅色反照率 + ACES 高光裁切），必须先压曝光再对脸。
- **Web 版没做浏览器实测**：导出成功、`python3 -m http.server 8080` 下三个资源都 200，
  但沙箱里的 Chrome 起不来渲染进程（headless 被杀）、桌面 Chrome 无 WebGL2（见 `captures/web/webgl2-missing-in-sandbox.png`）。
  因此**「Web 版能跑」这件事我没有画面证据**，只有「导出产物正确生成并可用 HTTP 访问」这一条。
- **帧率不代表真机**：全部是 CPU 光栅数据（见第 5 节）。
- **没有做**：音频、字幕之外的 UI、存档、完美时刻、四章内容、真机性能、移动端触控。
- 走位/镜头是写死的 14 秒时间线（`scripts/main.gd` 的 `CAM_KEYS`/`WALK_*`），不是可交互跑图；
  `--mode=live` 只给了一个 WASD 走动的粗预览。

## 10. 版本与产物核对

- Godot `4.5.stable`，Vulkan(Forward+) 与 OpenGL(Compatibility) 都实跑过；截图 960×540；视频 960×540 / 30fps / 14.0s。
- 截图与视频**全部由引擎实时渲染**（`get_viewport().get_texture()` 与 Movie Maker），没有用任何外部图冒充。
- 对比图左侧取自仓库既有 `qa/shots/`（网页版真实截图），未修改原文件。
