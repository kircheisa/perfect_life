# 第一部发布前检查（1c91b20；修复后 96f0e26 复验）

- 结论：**PASS**（96f0e26 复验）。原检查在 1c91b20 上为 PASS_WITH_ISSUES；P2-1（长面板动作按钮热区）与 P3-1／P3-2（README、四张结束卡「未做」）已修复，P3-3（390×844 竖屏 1× 字号偏小）作为已知限制接受。修复与复跑见第 11 节。
- 验收对象：原检查为 `origin/main` **1c91b20** 的 `build/app/`；复验为 **96f0e26** 的 `build/app/`（首包 970,265 B raw）。
- 运行环境：Chrome **157.0.8103.38** headless；`python3 -m http.server 8080 --directory build/app`；视口 1920×1080／1366×768／844×390／390×844；键盘、鼠标、触屏三态；4× CPU 降速。
- 方法：从标题页「开始新游戏」起跑；驱动器只发送真实 `keydown`／`pointerdown`／`mousePressed/Released`／`Input.dispatchTouchEvent`，不注入存档、不跳日；关键分支用逐日快照复跑。

## 1. 新档四章连跑

| 项 | 实测 |
| --- | --- |
| 路线 | 第 1–10 日 → 第一章结束卡 → 第 11–18 日 → 第二章结束卡 → 第 19–27 日 → 第三章结束卡 → 第 28–31 日 → **第一部 · 结算卡** |
| 事件 | 1539 条（903 台词／126 选项／95 面板／51 场内交互／24 时机／4 时刻／31 日） |
| 异常 | 0 未捕获异常、0 `UI.fail` |
| 结果 | 月考 293 并列第一；期中 295 第一；市赛特等金奖·完美通关；决赛第一；接力追平；期末第一；赌约赢；回忆录 4/4；硬币 43.5、钢镚 2 元 |
| 判词 | **夏明翰最强小学生**；四项任务全部达成 |
| 结束卡 | 「合上」→「第一部 · 完」（重看结算卡／回到第二十八日开头／回到标题）→ 回到标题；按钮「继续（第一部结束）」，`Save.readEnd()` 存在，`latest=31` |

失败／低分路线另跑一条（不启用「原著」偏好）：数学零分、月考 rank「零分」、任务仅 2/4，仍跑完四章到结算卡，判词「平凡的完美人生」，0 异常；证明失败分支不会中断主流程。

证据：[release-full-flow.txt](evidence/release-full-flow.txt)；截图 [1920×1080](shots/RELEASE-canonical-settlement-chrome-1920x1080-keyboard.png)、[1366×768](shots/RELEASE-canonical-settlement-chrome-1366x768-keyboard.png)、[844×390](shots/RELEASE-canonical-settlement-chrome-844x390-keyboard.png)、[390×844](shots/RELEASE-canonical-settlement-chrome-390x844-keyboard.png)、[失败路线结算卡](shots/RELEASE-failure-settlement-chrome-1366x768-keyboard.png)。

## 2. 关键分支抽样

| 编号 | 分支 | 实测 |
| --- | --- | --- |
| CH2-D11 | 家访「我……不太想」 | `比赛应下=被劝后应下`；任务照常发布；硬币 4.6 |
| CH2-D11 | 成绩单「不看」 | `看过成绩单` 未设置；随后应下分支与主线一致 |
| CH2-D13 | 纸条「不传」 | `纸条=不传`；无「情报·数学邀请赛」「乐天阳梁子」 |
| CH3-D27 | 处置「交给老师」 | `处置=老师`；`推理=全对` |
| CH4-D29 | 泡泡糖「看戏」／冻疮「自嘲」／红薯「全给她」 | `看戏`／`自嘲`／`全给`；`抄写=完成` |
| CH4-D30 | 雪仗「去」 | `雪仗=去`、`雪仗结束=是`；期末第一、赌约赢 |
| CH4-D31 | 校门口「自己走」 | `尾声=独走`；出结算卡 |
| CH4-D31 | 校门口「等楚涵雅」 | `尾声=等她`；出结算卡 |

证据：[release-branches.txt](evidence/release-branches.txt)；截图 [独走结算卡](shots/RELEASE-branch-d31-alone-chrome-1366x768-keyboard.png)。

## 3. 四视口与键盘／鼠标／触屏

| 视口 | #app | 结算卡 | 说明 |
| --- | --- | --- | --- |
| 1920×1080 | 960×540 @ (480,270) | 完整 | 面板 18px |
| 1366×768 | 960×540 @ (203,114) | 完整 | 面板 18px |
| 844×390 | 480×270 @ (182,60) | 完整 | 1×；面板 9px |
| 390×844 | 390×270 @ (0,287) | 完整 | 1×；正文 8px，偏小 |

- 键盘：四章连跑全程键盘，0 异常。
- 鼠标：第 31 日全部对白／选项／面板用真实 `mousePressed/Released`，到结算卡，0 异常。截图 [1366](shots/RELEASE-mouse-settlement-chrome-1366x768-keyboard.png)、[1920](shots/RELEASE-mouse-settlement-chrome-1920x1080-keyboard.png)。
- 触屏：390×844 从第 31 日触屏到结算卡；`body.touch=true`、`#hintkey` 为 `display:none`，0 异常。截图 [390×844](shots/RELEASE-touch-settlement-chrome-390x844-touch.png)、[844×390](shots/RELEASE-touch-settlement-chrome-844x390-touch.png)、[触屏选项](shots/RELEASE-touch-choice一左一右-chrome-390x844-touch.png)、[触屏日末面板](shots/RELEASE-touch-辅导手册-chrome-390x844-touch.png)。

**P2-1 长面板底部动作按钮的点击热区被裁**：D30「辅导手册」日末面板（每天出现）在 1366×768 与 390×844 上，`.panel-box` 内容比 `max-height:94%` 多出约 1–9px，`#panel-actions` 最后一个按钮被裁，按钮几何中心落在 `#panel` 遮罩上：

```
1366×768：panel-box 底边 639.79；按钮中心 y=640.70；elementFromPoint=#panel；点中心无效，点上缘+3px 可关
390×844 ：panel-box 底边 549.89；按钮中心 y=550.17；elementFromPoint=#panel；点中心无效，点上缘+3px 可关
```

对白、选项、结算卡不受影响；无数据丢失。建议把 `#panel-actions` 移出滚动区或设为 `position: sticky; bottom:0`（含不透明底色），并在 1× 下保证按钮至少 44×44px。详见 [release-runtime.txt](evidence/release-runtime.txt)。

## 4. 存档续接与回溯

| 路径 | 实测 |
| --- | --- |
| 标题「继续」·第 18 日 | 按钮「继续（第18日 · 日初存档）」；跑到「十月 · 月结」；`latest=18`、`days=1..18`、`end=false`、硬币 31.4 |
| 「回到某一天」·第 11 日 | 选「第11日 · 10 月 8 日」；`latest=11`、`days=1..11`，第 12–18 日快照删除，`end` 删除；meta 的 moments／verdicts 保留 |
| 实际 reload | 第 11 日停到「任务发布」后 `location.reload()`；按钮「继续（第11日 · 日初存档）」；回到第 11 日，硬币 4.6 |
| 结束卡「继续」 | 按钮「继续（第一部结束）」；重开结算卡；「合上」→「第一部 · 完」三个动作→「回到标题」；标题恢复，`Save.readEnd()` 仍在 |
| v1 旧档迁移 | `{day:5, coin:7.5, change:12, 契约:双人, moment1}` → `Game.migration()={from:'v1',day:5}`；标题提示；`v2 latest=5 days=[5]`；快照数值保留；按钮「继续（第5日 · 日初存档）」 |

证据：[release-save.txt](evidence/release-save.txt)；截图 [旧档迁移提示](shots/RELEASE-legacy-title.png)。

## 5. 程序化音频

- `audio.js` 517 行；9 个原创主题、6 种环境、8 种音效；三层总线 `music/ambience/sfx → master`。
- 外部音频文件 0；源码无 `.mp3/.ogg/.wav`／`new Audio`／`<audio>`；页面 135 个资源全同源，无音频请求。
- 真实鼠标手势点击 HUD「音」：`ctx=running`、`theme=title`、`amb=room`，默认增益 0.8／0.55／0.35／0.7。
- 面板：四档滑杆 42／21 生效并持久化；静音 master=0、按钮变「取消静音」；再点恢复；sfx `ding/coin/page/bell` 无异常。
- 说明：headless 中不受信任的 `element.click()` 可能让 AudioContext 保持 `suspended`（自动播放策略），真实手势为 `running`，不是游戏缺陷。

证据：[release-audio.txt](evidence/release-audio.txt)。

## 6. 性能与体积

| 项 | 实测 |
| --- | --- |
| 4× CPU 帧率 | 第 31 日 `gate4` 冬季雪景，3 秒 **60.2 fps**，0 异常 |
| 冷启动 | DCL 86ms／load 175ms／SceneAssets ready 223ms／导航→可交互 224ms |
| 首包 | **969,728 B** raw（161 文件，约 0.93 MiB），远低于 15 MB |
| 资源 | 135 请求全同源；无 CDN、无外部网络 |

证据：[release-performance.txt](evidence/release-performance.txt)。

## 7. 合规

- 真实品牌／歌曲／动画／人物／学校／赛事：**0 命中**。
- 外部链接／广告 SDK／内购／充值：**0**；运行时资源仅 `http://127.0.0.1:8080`。
- 内容红线：角色八九岁；无恋爱／成人暗示／脏话／血腥；围堵与碰撞按原著分支收束。
- 书名号作品名只有《秋天的雨》《爸爸的背影》，均只出现标题，无歌词／原文段落。
- 观察：标题页「广告加载中 00:59:59」是系统看广告的叙事梗（纯文本、无请求）；若发行审核口径严格，可在上架版改为「系统连接中」。

证据：[release-compliance.txt](evidence/release-compliance.txt)。

## 8. README 与实际实现

README 主体已同步到四章；两处硬性滞后：

1. **第 3 行**「第一、二章灰盒代码已在 `build/app/`」→ 应为「第一至四章」（同文件第 20、37 行已写四章，前后矛盾）。
2. **第 34 行**「新增场景复用现有三张底图」→ 实际走廊／图书馆／篮球场／少年宫／诊所各有独立四层底图（20 张 PNG），考场复用教室布局。

口径待补：第 18 行「13 个场景」实为 9 底图＋4 变体，实现有 16 组四层底图／29 个加载 id；第 28 行「11 名主角色」现为 24 个角色 key；第 32 行只提第 15／18 节，第三、四章已按 20／21 节；第 20 行「程序绘制」实为 PNG 图集＋程序化兜底。

另有 **四张章节结束卡的「未做」清单全部滞后**（玩家可见）：

- `chapter1.js:2048` 仍写「未做：第二章至第四章、正式美术与音频…」，但点「继续」即进入第二章。
- `chapter2.js:1391` 仍写「未做：第四章…音频；回忆录仍不显示」。
- `chapter3.js:2035` 仍写「未做：音频、回忆录界面」。
- `chapter4.js:1022` 仍写「未做：…冬季胸像与音频」，与同句「冬季五屏…已接正式资产」自相矛盾。

完整逐条对照见 [release-readme.txt](evidence/release-readme.txt)。本轮按「只做验收与文档」未改 README／`build/app`。

## 9. 未解决项与建议

| 编号 | 级别 | 内容 | 建议 |
| --- | --- | --- | --- |
| P2-1 | P2 | 长面板底部动作按钮热区被裁（1366／390 复现；点中心无效、点上缘可关） | `#panel-actions` 移出滚动区或 sticky；1× 下按钮 ≥44×44px |
| P3-1 | P3 | README 第 3、34 行硬性滞后＋四处口径不完整 | 发布前改文案；第 3 行改「第一至四章」，第 34 行改为独立底图 |
| P3-2 | P3 | 四张章节结束卡「未做」清单滞后 | 改为「本作范围」或只保留真实未做项 |
| P3-3 | P3 | 390×844 竖屏 1×，正文 8px／按钮 24×15px 偏小 | 横屏为主口径内可接受；若要上手机商店，建议竖屏改用 2× 或可缩放 UI |

没有 P0／P1；主线可发布为 `playable-prototype`／内部试玩。对外公开发布前建议先修 P2-1，并顺手清 P3 文案。

> 后续：P2-1、P3-1、P3-2 已在 **96f0e26** 修复并复验通过，P3-3 作为已知限制接受；复验结果见第 11 节。

## 10. 证据索引

- 流程：[release-full-flow.txt](evidence/release-full-flow.txt)
- 分支：[release-branches.txt](evidence/release-branches.txt)
- 存档：[release-save.txt](evidence/release-save.txt)
- 视口／输入／热区：[release-runtime.txt](evidence/release-runtime.txt)
- 音频：[release-audio.txt](evidence/release-audio.txt)
- 性能／体积：[release-performance.txt](evidence/release-performance.txt)
- 合规：[release-compliance.txt](evidence/release-compliance.txt)
- README／结束卡文案：[release-readme.txt](evidence/release-readme.txt)
- 截图：`qa/shots/RELEASE-*.png`（17 张，覆盖四视口结算卡、失败路线、触屏选项／面板、鼠标／键盘结算卡、旧档提示、独走分支）

## 11. 修复与复验（96f0e26）

| 项 | 修复 | 复验 |
| --- | --- | --- |
| P2-1 长面板按钮热区 | `.panel-box` 改 flex 纵向 + `overflow:hidden`；`#panel-body` 单独滚动；`#panel-actions` 留在滚动区外 | 1366×768 按钮中心 (1045,583.99)、390×844 中心 (363.19,521.92)，`elementFromPoint` 均命中 BUTTON 并可关闭；1920×1080／844×390 同样通过；40 行超长面板正文滚动而动作区固定；短面板与 390×844 触屏点按正常 |
| P3-1 README | 第 3／18／20／28／32／34 行改为四章、9 底图 + 4 变体、PNG 图集、24 角色 key、第 20／21／22 节、独立四层底图；新增已知限制行 | `grep` 旧表述 0 命中 |
| P3-2 结束卡「未做」 | 四张卡统一为「系统小卖部轮换商品、第二部、触屏竖屏字号」并按章标注已接入范围 | 连跑实读四张卡文案，与「已接入」段落不再矛盾 |
| 新发现：第二章结束卡连弹 | `chapter2.js` day18 末尾不再调用 `chapterEnd()`，统一由 `main.js` 调用一次 | 四章连跑结束卡序列各一张，0 异常 |
| P3-3 390×844 字号 | 不修，作为已知限制接受（横屏为主口径） | 不裁切、中心可点 |

复跑：四章快速连跑 3870 步、127 抉择、95 面板、494 限时、83 交互点、16 次时刻演出，0 未捕获异常、0 console.error；
四张结束卡各一次，`latest=31`、31 份日快照、结束卡快照存在。
证据：[release-runtime-fix.txt](evidence/release-runtime-fix.txt)、[release-readme-fix.txt](evidence/release-readme-fix.txt)、[release-rerun-flow.txt](evidence/release-rerun-flow.txt)；
截图：`qa/shots/RELEASE-panel-1366x768.png`、`qa/shots/RELEASE-panel-390x844.png`、`qa/shots/RELEASE-rerun-settlement-chrome-1366x768-keyboard.png`、`qa/shots/RELEASE-rerun-ch2-endcard-chrome-1366x768-keyboard.png`。
