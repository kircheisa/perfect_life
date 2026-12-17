'use strict';

/* 第一章灰盒 · 数据层
   镜头按 2.5D 舞台式落地：每场一张固定背景 + 画面下部一条地面带，
   角色只在地面带内四向走动，按脚点 y 排序。所有图形都是占位绘制。 */

var PALETTE = {
  paper: '#F7F4EC',
  ink: '#2B2B2B',
  wall: '#E8DCC4',
  wallDark: '#D2C4A6',
  floor: '#CBBEA3',
  board: '#2F4F43',
  chalk: '#F4F1E6',
  wood: '#A98B60',
  woodDark: '#8B6F49',
  brick: '#B5543B',
  uniform: '#3F6FB5',
  scarf: '#C8322B',
  sunset: '#F2B35B',
  dusk: '#3B4A6B',
  system: '#8FA8B8',
  systemLight: '#D6DEE3'
};

var CHARS = {
  fangluo:   { name: '方洛',   body: '#3F6FB5', hair: '#2B2B2B', skin: '#F6DCC4', scarf: '#C8322B' },
  zhangwei:  { name: '张伟',   body: '#E58A3A', hair: '#2B2B2B', skin: '#F6DCC4', scarf: '#C8322B' },
  chuhanya:  { name: '楚涵雅', body: '#3F6FB5', hair: '#2B2B2B', skin: '#F8E3CD', scarf: '#C8322B', accent: '#E7A0B0' },
  suxiaoqing:{ name: '苏小晴', body: '#C68B59', hair: '#2B2B2B', skin: '#C68B59', scarf: '#C8322B' },
  laodaye:   { name: '老大爷', body: '#8FA8B8', hair: '#D6DEE3', skin: '#EBD3B8', scarf: '#C8322B' },
  baba:      { name: '爸爸',   body: '#5F6B7A', hair: '#2B2B2B', skin: '#F0D6BC', scarf: '#C8322B' },
  mama:      { name: '妈妈',   body: '#B5543B', hair: '#3A2B2B', skin: '#F0D6BC', scarf: '#C8322B' },
  wang:      { name: '王建国', body: '#6E6A5E', hair: '#3A3A3A', skin: '#EFD3B6', scarf: '#C8322B' },
  classmate: { name: '同学',   body: '#7A6A5A', hair: '#2B2B2B', skin: '#F0D6BC', scarf: '#C8322B' }
};

/* floor：地面带（可走范围）。spawn：进场脚点。props：该场固定地标，脚点参与纵深排序。 */
var SCENES = {
  classroom: {
    name: '三年级一班教室',
    floor: { x0: 96, x1: 866, y0: 366, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'podium', label: '讲台', x: 486, y: 358, look: '讲台上半捆新书，最上面那本缺了一角。' },
      { id: 'board', label: '黑板', x: 486, y: 300, look: '黑板上写着：九月一日。值日生：楚涵雅。' },
      { id: 'window', label: '窗', x: 126, y: 330, look: '窗外是梧桐，蝉声一直没停。' }
    ]
  },
  home: {
    name: '家 · 客厅',
    floor: { x0: 84, x1: 878, y0: 376, y1: 496 },
    spawn: { x: 520, y: 478 },
    props: [
      { id: 'door', label: '门口', x: 150, y: 402, look: '楼道里的声控灯亮了一下。' },
      { id: 'table', label: '饭桌', x: 430, y: 404, look: '饭桌上有一盘苦瓜，还冒着热气。' },
      { id: 'desk', label: '书桌', x: 320, y: 406, look: '书桌。田字格作业本摊开着，铅笔还没削。' },
      { id: 'calendar', label: '挂历', x: 606, y: 320, look: '挂历上红圈圈着：9 月 29 日　月考。' }
    ]
  },
  street: {
    name: '街道 · 校门口',
    floor: { x0: 72, x1: 890, y0: 386, y1: 500 },
    spawn: { x: 320, y: 476 },
    props: [
      { id: 'counter', label: '小卖部', x: 520, y: 396, look: '玻璃柜台里插着一把棒棒糖。塑料桶上贴着一张小纸条。' },
      { id: 'lamp', label: '路灯', x: 150, y: 388, look: '路灯刚亮，蚊子在光里打转。' }
    ]
  },

  /* 第一章其余场景：优先用 ART_DIRECTION 16.10–16.12 的四层底图（js/sceneassets.js）；
     考场没有独立底图，art 回退到程序化教室。artVariant 指定时段着色。 */
  exam: {
    name: '二班教室 · 考场',
    art: 'classroom', artVariant: 'day',
    floor: { x0: 96, x1: 866, y0: 366, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'podium', label: '监考讲台', x: 486, y: 358, look: '赵永刚把卷子按考场号分成三摞。' },
      { id: 'chart', label: '考场表', x: 424, y: 352, look: '07、08、09 连号。你在 08。' },
      { id: 'backdoor', label: '后门阴影', x: 838, y: 350, look: '后门半开，光进不来。' }
    ]
  },
  corridor: {
    name: '教学楼 · 走廊',
    artVariant: 'day',
    floor: { x0: 90, x1: 872, y0: 372, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'window', label: '窗', x: 126, y: 330, look: '窗外是操场，跑道被晒得发白。' },
      { id: 'chart', label: '公告栏', x: 424, y: 352, look: '公告栏贴着月考考场安排。' },
      { id: 'backdoor', label: '后门', x: 838, y: 350, look: '后门通着楼梯间，风从那儿过。' }
    ]
  },
  library: {
    name: '县图书馆 · 阅览室',
    artVariant: 'evening',
    floor: { x0: 96, x1: 866, y0: 372, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'table', label: '长桌', x: 430, y: 404, look: '长桌上摊着奥数书和一摞草稿纸。' },
      { id: 'shelf', label: '书架', x: 700, y: 368, look: '书架最下层是漫画，借书卡还是手写的。' },
      { id: 'chart', label: '借书处', x: 220, y: 352, look: '借书处窗口贴着一张“保持安静”。' }
    ]
  },
  court: {
    name: '篮球场',
    artVariant: 'day',
    floor: { x0: 80, x1: 900, y0: 380, y1: 500 },
    spawn: { x: 300, y: 476 },
    props: [
      { id: 'hoop', label: '球架', x: 760, y: 488, look: '球架的铁圈有点歪，篮板上的白漆掉了角。' },
      { id: 'bench', label: '看台', x: 96, y: 464, look: '看台边放着半瓶汽水和一个瘪掉的球。' },
      { id: 'counter', label: '小摊', x: 500, y: 486, look: '看台边的小摊卖水和棒棒糖，五角一根。' }
    ]
  },
  palace: {
    name: '少年宫 · 中庭',
    artVariant: 'day',
    floor: { x0: 100, x1: 880, y0: 368, y1: 500 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'bench', label: '长椅', x: 496, y: 480, look: '中庭的长椅被晒得发烫。' },
      { id: 'podium', label: '紫藤架', x: 200, y: 472, look: '紫藤爬过半面墙，蝉声从叶子里漏下来。' },
      { id: 'backdoor', label: '侧门', x: 880, y: 480, look: '侧门通着吉他教室，里面有人在调弦。' }
    ]
  },
  clinic: {
    name: '街角诊所',
    artVariant: 'dusk',
    floor: { x0: 90, x1: 900, y0: 368, y1: 500 },
    spawn: { x: 300, y: 476 },
    props: [
      { id: 'bed', label: '诊所门', x: 460, y: 488, look: '门口三级台阶，路灯刚好照到第二级。' },
      { id: 'counter', label: '药柜窗', x: 672, y: 492, look: '药柜窗里摆着白药片和纱布。' },
      { id: 'lamp', label: '马路候诊', x: 200, y: 500, look: '马路对面有人探头往这边看。' }
    ]
  },
  playground: {
    name: '操场',
    artVariant: 'day',
    floor: { x0: 60, x1: 900, y0: 368, y1: 500 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'podium', label: '主席台', x: 300, y: 448, look: '主席台上挂着红横幅。' },
      { id: 'chart', label: '记分牌', x: 700, y: 472, look: '记分牌上还是上周的数字。' },
      { id: 'bench', label: '沙坑', x: 120, y: 476, look: '沙坑边插着一把旧木耙。' }
    ]
  },
  shop: {
    name: '小卖部 · 内景',
    artVariant: 'dusk',
    floor: { x0: 60, x1: 900, y0: 368, y1: 500 },
    spawn: { x: 300, y: 476 },
    props: [
      { id: 'shelf', label: '货架', x: 120, y: 480, look: '货架最下层是橡皮和玻璃弹珠。' },
      { id: 'counter', label: '玻璃柜台', x: 448, y: 496, look: '玻璃柜台里插着一把棒棒糖。' },
      { id: 'lamp', label: '小电视', x: 692, y: 492, look: '黑白小电视正放着广告。' }
    ]
  },
  river: {
    name: '河堤',
    artVariant: 'morning',
    floor: { x0: 60, x1: 900, y0: 368, y1: 500 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'window', label: '柳树', x: 120, y: 480, look: '柳枝垂到水面上。' },
      { id: 'bench', label: '栏杆', x: 480, y: 476, look: '堤顶栏杆被晒得发烫。' },
      { id: 'chart', label: '警示牌', x: 860, y: 480, look: '警示牌上写着：水深危险。' }
    ]
  },
  schoolroute: {
    name: '上学路',
    artVariant: 'morning',
    floor: { x0: 60, x1: 900, y0: 368, y1: 470 },
    spawn: { x: 300, y: 456 },
    props: [
      { id: 'chart', label: '早点摊', x: 760, y: 492, look: '蒸笼冒着白汽，豆沙包两角一个。' },
      { id: 'counter', label: '门禁亭', x: 532, y: 488, look: '门禁亭的窗户开着一半。' },
      { id: 'backdoor', label: '校门柱', x: 920, y: 484, look: '校门柱上贴着值日表。' }
    ]
  },
  contest: {
    name: '市赛赛场',
    artVariant: 'day',
    floor: { x0: 60, x1: 900, y0: 368, y1: 500 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'chart', label: '校牌', x: 120, y: 488, look: '台下一排校牌，字都很小。' },
      { id: 'table', label: '评委席', x: 480, y: 480, look: '评委席上摆着两支话筒。' },
      { id: 'counter', label: '话筒', x: 660, y: 488, look: '话筒的线拖到台边。' }
    ]
  },

  /* ---------------- 第二章场景（第 11–18 日 · design/CHAPTER2_DESIGN.md 2.6） ----------------
     底图沿用 ART_DIRECTION 四层 PNG（scene-home / street / court / corridor / contest），
     501 与深秋教室用程序化变体；坐标换算：设计稿 480×270 的脚点 ×2 即玩法 960×540。 */
  home2: {
    name: '家 · 客厅',
    art: 'home',
    floor: { x0: 84, x1: 878, y0: 376, y1: 496 },
    spawn: { x: 520, y: 478 },
    props: [
      { id: 'door', label: '门', x: 40, y: 464, look: '楼道里的声控灯亮了一下。' },
      { id: 'table', label: '饭桌', x: 260, y: 472, look: '茶几上摊着家访记录本和成绩单。' },
      { id: 'report', label: '成绩单', x: 306, y: 480, look: '英语那栏被红笔圈了一下。' },
      { id: 'notebook', label: '家访记录本', x: 246, y: 480, look: '记录本摊开着，钢笔搁在页边。' },
      { id: 'mug', label: '搪瓷缸', x: 338, y: 470, look: '搪瓷缸沿上磕掉了一小块瓷。' },
      { id: 'helmet', label: '头盔', x: 130, y: 470, look: '苏父的头盔，带子还扣着。' },
      { id: 'calendar', label: '挂历', x: 400, y: 452, look: '挂历翻到十月，八号那一格还空着。' },
      { id: 'tv', label: '电视', x: 700, y: 476, look: '电视上还在放国庆的节目。' }
    ]
  },
  court2: {
    name: '篮球场',
    art: 'court',
    artVariant: 'day',
    floor: { x0: 80, x1: 900, y0: 380, y1: 516 },
    spawn: { x: 300, y: 476 },
    props: [
      { id: 'hoop', label: '篮架', x: 760, y: 488, look: '篮架下垫着一张当天的报纸。' },
      { id: 'newspaper', label: '报纸', x: 742, y: 494, look: '报纸被瓜汁洇出一小块深色。' },
      { id: 'watermelon', label: '冰西瓜', x: 128, y: 484, look: '切开的瓜扣在报纸上，还冒着凉气。' },
      { id: 'melon', label: '西瓜', x: 176, y: 486, look: '一整只瓜，瓜皮上凝着水珠。' },
      { id: 'bench', label: '看台', x: 96, y: 464, look: '看台边放着半瓶汽水。' },
      { id: 'centerline', label: '中线', x: 480, y: 496, look: '中线被鞋底磨得发白。' }
    ]
  },
  corridor2: {
    name: '教学楼 · 走廊',
    art: 'corridor',
    artVariant: 'day',
    floor: { x0: 40, x1: 920, y0: 372, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'notice2', label: '宣传栏', x: 576, y: 340, ghost: true, look: '宣传栏右下角贴着一张名单，纸角被风掀起。' },
      { id: 'note', label: '纸条', x: 470, y: 470, look: '一张对折的纸条，边角有撕过的毛口。' },
      { id: 'window', label: '窗', x: 240, y: 440, look: '窗光落在墙裙上，浮尘一粒一粒地移。' },
      { id: 'gate', label: '传达室窗口', x: 742, y: 476, look: '传达室的窗口开着一半。' },
      { id: 'sign501', label: '校牌', x: 756, y: 408, ghost: true, look: '校牌上的字被雨洗得发白。' }
    ]
  },
  contest2: {
    name: '市赛赛场',
    art: 'contest',
    artVariant: 'day',
    floor: { x0: 60, x1: 900, y0: 368, y1: 500 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'chart', label: '台下校牌', x: 120, y: 488, look: '台下一排校牌，字都很小。' },
      { id: 'table', label: '评委席', x: 480, y: 480, look: '评委席上摆着两支话筒。' },
      { id: 'counter', label: '话筒', x: 660, y: 488, look: '话筒的线拖到台边。' },
      { id: 'number', label: '号码牌', x: 300, y: 486, look: '号码牌别在胸前，边角被手汗磨软了。' },
      { id: 'camera', label: '相机', x: 720, y: 492, look: '一台老式相机，背带缠了两圈。' }
    ]
  },
  classroom2: {
    name: '三年级一班教室',
    art: 'classroom2',
    artVariant: 'autumn',
    floor: { x0: 96, x1: 866, y0: 366, y1: 496 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'podium', label: '讲台', x: 104, y: 464, ghost: true, look: '讲台上摊着成绩单。' },
      { id: 'report', label: '成绩单', x: 116, y: 470, look: '名次栏用红笔填了第一。' },
      { id: 'board', label: '黑板', x: 486, y: 300, ghost: true, look: '黑板角写着：期中 距 2 天。' },
      { id: 'notice2', label: '公告栏', x: 800, y: 444, ghost: true, look: '公告栏贴着座位表和初选名单。' },
      { id: 'redlist', label: '红纸名单', x: 808, y: 368, drawY: 280, look: '初选名单上的四个名字，纸角被风掀起。' },
      { id: 'duty', label: '值日表', x: 700, y: 350, look: '值日表上乐天阳的名字被擦过又写回。' },
      { id: 'trash', label: '垃圾桶', x: 850, y: 470, look: '垃圾桶靠在后门边，桶沿有一圈灰。' },
      { id: 'seatmap', label: '座位表', x: 620, y: 352, look: '座位表还停在九月底的那一版。' }
    ]
  },
  room501: {
    name: '集训室 501',
    art: 'room501',
    artVariant: 'training',
    floor: { x0: 40, x1: 900, y0: 368, y1: 516 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'sign501', label: '门牌', x: 904, y: 428, ghost: true, look: '门牌掉了一角漆，数字 5 缺一笔。' },
      { id: 'podium', label: '讲台', x: 104, y: 464, ghost: true, look: '讲台上压着一叠题纸。' },
      { id: 'papers', label: '题纸', x: 116, y: 470, look: '一叠油印题纸，最上面那张写着「16 进 2」。' },
      { id: 'notice2', label: '公告栏', x: 600, y: 456, ghost: true, look: '公告栏贴着一张 16 进 2 的名单。' },
      { id: 'redlist', label: '红纸名单', x: 600, y: 368, drawY: 280, look: '红纸上的名字按笔画排，方洛在第三个。' },
      { id: 'desk', label: '课桌', x: 400, y: 488, ghost: true, look: '三人桌拼在一起，过道留得很宽。' }
    ]
  },

  /* ---------------- 第三章场景（第 19–27 日 · design/CHAPTER3_DESIGN.md 2.7） ----------------
     坐标口径：设计稿 480×270 的脚点与交互点 ×2 即玩法 960×540；
     底图沿用 ART_DIRECTION 四层 PNG（操场／河堤／上学路／走廊校门／家／深秋教室），
     医务室为本作唯一新底图，暂用程序化占位（scenes.js），PNG 到位后按替换点接回。 */
  classroom3: {
    name: '三年级一班教室',
    art: 'classroom2',
    artVariant: 'autumn',
    floor: { x0: 96, x1: 866, y0: 368, y1: 504 },
    spawn: { x: 300, y: 478 },
    props: [
      { id: 'podium', label: '讲台', x: 104, y: 464, ghost: true, look: '讲台上摊着运动会报名册。' },
      { id: 'signup', label: '报名册', x: 128, y: 470, look: '报名册用粉笔在黑板角记过一遍，字迹潦草。' },
      { id: 'notice2', label: '公告栏', x: 800, y: 444, ghost: true, look: '公告栏贴着运动会报名表。' },
      { id: 'backwindow', label: '后窗', x: 856, y: 412, look: '后窗外是操场，跑道被晒得发白。' },
      { id: 'seatmap', label: '座位表', x: 620, y: 352, ghost: true, look: '座位表是第十八日换座后的那一版。' }
    ]
  },
  classroom3e: {
    name: '三年级一班教室 · 空',
    art: 'classroom2',
    artVariant: 'autumn',
    floor: { x0: 96, x1: 866, y0: 368, y1: 504 },
    spawn: { x: 300, y: 478 },
    props: [
      { id: 'podium', label: '讲台', x: 104, y: 464, ghost: true, look: '课桌都搬去操场了，讲台还留在原处。' },
      { id: 'camp', label: '大本营道具', x: 300, y: 486, look: '两顶班牌靠在墙角，蓝白与红白。' },
      { id: 'notice2', label: '公告栏', x: 800, y: 444, ghost: true, look: '公告栏只剩一圈钉孔。' },
      { id: 'backdoor', label: '后门', x: 920, y: 430, ghost: true, look: '后门开着，走廊里有人来回跑。' }
    ]
  },
  gate3: {
    name: '走廊与校门',
    art: 'corridor',
    artVariant: 'morning',
    floor: { x0: 40, x1: 920, y0: 368, y1: 504 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'notice2', label: '宣传栏', x: 576, y: 340, ghost: true, look: '宣传栏右下角贴着运动会名单。' },
      { id: 'gate', label: '传达室窗口', x: 742, y: 476, look: '传达室窗口开着一半，里面摊着一本记录本。' },
      { id: 'sign501', label: '校牌', x: 748, y: 408, ghost: true, look: '校牌上的字被雨洗得发白。' },
      { id: 'gatepost', label: '砖柱', x: 804, y: 462, look: '砖柱上历届学生刻的字只剩横竖。' },
      { id: 'fenceparent', label: '栅栏外家长', x: 856, y: 470, look: '栅栏外的家长把水壶从缝里递进来。' }
    ]
  },
  field3: {
    name: '操场',
    art: 'playground',
    artVariant: 'day',
    floor: { x0: 60, x1: 900, y0: 368, y1: 512 },
    spawn: { x: 300, y: 478 },
    props: [
      { id: 'scoreboard', label: '记分牌', x: 700, y: 472, look: '记分牌上的粉笔字被擦过又写，留下灰影。' },
      { id: 'rostrum', label: '主席台', x: 300, y: 448, look: '主席台上挂着红横幅，保温杯放在台角。' },
      { id: 'bench', label: '沙坑', x: 120, y: 476, look: '沙坑边散着几颗碎石。' },
      { id: 'gate', label: '检录口', x: 860, y: 488, look: '检录口支着一张长桌，报名表压在桌角。' },
      { id: 'startline', label: '起跑线', x: 240, y: 500, look: '起跑线被鞋底磨得发白。' },
      { id: 'camp', label: '大本营', x: 192, y: 492, look: '一班的大本营，蓝白班牌靠在桌边。' },
      { id: 'rope', label: '拔河区', x: 208, y: 488, look: '粗麻绳上有一处补过的接头，用红布条缠着。' },
      { id: 'baton', label: '接力区', x: 776, y: 484, look: '接力区的白线被踩得很脏。' }
    ]
  },
  infirmary: {
    name: '医务室与门口长廊',
    art: 'infirmary',
    artVariant: 'morning',
    floor: { x0: 60, x1: 920, y0: 380, y1: 492 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'sickbed', label: '病床', x: 240, y: 472, look: '病床铺着白单，床沿有一道压痕。' },
      { id: 'cabinet', label: '药柜', x: 608, y: 448, ghost: true, look: '药柜上并排放着碘伏、酒精、双氧水。' },
      { id: 'tray', label: '搪瓷弯盘', x: 680, y: 476, look: '弯盘里泡着棉签，水面浮着一层。' },
      { id: 'backdoor', label: '门', x: 864, y: 464, ghost: true, look: '门半开着，长廊上的声音听得见。' },
      { id: 'bench3', label: '长椅', x: 896, y: 480, look: '长椅上有一道被坐得发亮的痕。' }
    ]
  },
  home3: {
    name: '家 · 客厅',
    art: 'home',
    floor: { x0: 84, x1: 878, y0: 376, y1: 504 },
    spawn: { x: 470, y: 480 },
    props: [
      { id: 'door', label: '门', x: 40, y: 464, look: '楼道里的声控灯亮了一下。' },
      { id: 'table', label: '饭桌', x: 260, y: 472, look: '饭桌上摊着胶卷相机的背带。' },
      { id: 'calendar', label: '挂历', x: 400, y: 452, look: '挂历翻到十一月，27 日被红笔圈上，期末那格还空着。' },
      { id: 'tv', label: '电视', x: 552, y: 476, look: '电视上在放天气预报。' },
      { id: 'desk', label: '书桌', x: 660, y: 480, look: '书桌抽屉最里面放着一颗棒棒糖。' },
      { id: 'camera', label: '相机', x: 420, y: 470, look: '胶卷相机的背带磨白了一段，被线缠过。' }
    ]
  },
  river3: {
    name: '河堤',
    art: 'river',
    artVariant: 'morning',
    floor: { x0: 60, x1: 900, y0: 368, y1: 512 },
    spawn: { x: 300, y: 478 },
    props: [
      { id: 'willow', label: '老柳树', x: 144, y: 476, look: '柳枝垂到水面上，雾还没散。' },
      { id: 'slope', label: '堤坡', x: 432, y: 488, look: '草被踩出一条窄道，露水打湿鞋尖。' },
      { id: 'railing', label: '水泥栏杆', x: 784, y: 464, look: '栏杆上有人用粉笔写了日期，被雨冲淡。' }
    ]
  },
  route3: {
    name: '上学路',
    art: 'schoolroute',
    artVariant: 'morning',
    floor: { x0: 60, x1: 900, y0: 368, y1: 486 },
    spawn: { x: 300, y: 466 },
    props: [
      { id: 'counter', label: '富景花园门禁', x: 176, y: 472, look: '保安室记录本翻开着，笔用绳拴着。' },
      { id: 'records', label: '记录本', x: 150, y: 470, look: '记录本上记着时间与名字。' },
      { id: 'willow', label: '林荫道', x: 432, y: 470, look: '树影落在路面上，一段一段。' },
      { id: 'stall', label: '早点摊', x: 624, y: 476, look: '蒸笼冒着白汽，摊主的眼镜被糊白。' },
      { id: 'backdoor', label: '校门', x: 904, y: 464, ghost: true, look: '校门在路尽头，值日生已经站好了。' }
    ]
  },

  /* ---------------- 第四章场景（第 28–31 日 · design/CHAPTER4_DESIGN.md 2.7） ----------------
     五屏全部由既有母图派生：winter 标记让 SceneAssets 走冬季变体（冷调 LUT＋窗雾/冰花＋
     雪覆盖层）；assets/scenes/scene-<prefix>-winter-layer-*.png 一旦出图即自动顶替，
     不改任何交互点坐标（资产替换点）。坐标口径仍是设计稿 480×270 的脚点 ×2。 */
  home4: {
    name: '家 · 客厅（冬）',
    art: 'home',
    winter: true,
    floor: { x0: 84, x1: 878, y0: 376, y1: 504 },
    spawn: { x: 470, y: 480 },
    props: [
      { id: 'door', label: '门', x: 40, y: 464, look: '门缝里灌进一线白光，楼道结了薄冰。' },
      { id: 'table', label: '饭桌', x: 260, y: 472, look: '饭桌上放着一只烤红薯，用报纸包着。' },
      { id: 'calendar', label: '挂历', x: 400, y: 452, look: '挂历翻到十二月，二十五日被红笔圈上，期末那格还空着。' },
      { id: 'tv', label: '电视', x: 552, y: 476, look: '电视上在放天气预报，说明天还有雪。' },
      { id: 'desk', label: '书桌', x: 660, y: 480, look: '书桌上摊着琴谱，边角卷了。' },
      { id: 'frostwindow', label: '窗', x: 500, y: 410, look: '窗玻璃上结了冰花，像谁用针在霜上刻过。' }
    ]
  },
  palace4: {
    name: '少年宫（冬）',
    art: 'palace',
    winter: true,
    floor: { x0: 100, x1: 880, y0: 368, y1: 504 },
    spawn: { x: 300, y: 478 },
    props: [
      { id: 'bench', label: '中庭长椅', x: 352, y: 480, look: '长椅上落着一层薄雪，没人坐过。' },
      { id: 'wisteria', label: '紫藤架', x: 192, y: 460, look: '紫藤叶落尽了，只剩架子。' },
      { id: 'pianostand', label: '琴架', x: 704, y: 476, look: '琴架上的谱子翻在最后一页。' },
      { id: 'radiator', label: '暖气片', x: 840, y: 464, look: '暖气片上有粉笔写的两个字，被烤得发黄。' }
    ]
  },
  classroom4: {
    name: '三年级一班教室（冬）',
    art: 'classroom2',
    winter: true,
    floor: { x0: 96, x1: 866, y0: 368, y1: 504 },
    spawn: { x: 300, y: 478 },
    props: [
      { id: 'podium', label: '讲台', x: 104, y: 464, ghost: true, look: '讲台边摞着奖状和寒假作业。' },
      { id: 'board', label: '后墙板报', x: 704, y: 412, ghost: true, look: '板报还停在上个月，一角翘起来了。' },
      { id: 'notice2', label: '公告栏', x: 800, y: 444, ghost: true, look: '公告栏空着，只剩几个钉孔。' },
      { id: 'backwindow', label: '后窗', x: 856, y: 412, look: '后窗玻璃蒙着雾，有人画过又擦过。' },
      { id: 'seatmap', label: '座位表', x: 620, y: 352, ghost: true, look: '座位表还是第十八日换座后的那一版。' }
    ]
  },
  field4: {
    name: '操场（雪）',
    art: 'playground',
    winter: true,
    floor: { x0: 60, x1: 900, y0: 368, y1: 512 },
    spawn: { x: 300, y: 478 },
    props: [
      { id: 'hoop', label: '篮架', x: 240, y: 464, look: '篮架上积着一层雪，篮圈底下挂着一条雪。' },
      { id: 'wall', label: '围墙', x: 860, y: 448, look: '围墙上留着几个白印，很快被新雪盖住。' },
      { id: 'bench', label: '沙坑', x: 120, y: 476, look: '沙坑被雪盖平了，看不出边。' },
      { id: 'scoreboard', label: '记分牌', x: 700, y: 472, look: '记分牌上的粉笔字被雪糊住了。' }
    ]
  },
  gate4: {
    name: '走廊与校门（雪）',
    art: 'corridor',
    winter: true,
    floor: { x0: 40, x1: 920, y0: 368, y1: 504 },
    spawn: { x: 300, y: 470 },
    props: [
      { id: 'notice2', label: '宣传栏', x: 576, y: 340, ghost: true, look: '宣传栏上还贴着运动会的旧名单。' },
      { id: 'gate', label: '传达室窗口', x: 742, y: 476, look: '传达室窗户上贴了一张纸：假期值班。' },
      { id: 'sign501', label: '校牌', x: 748, y: 408, ghost: true, look: '校牌上的字被雪水洗得更白了。' },
      { id: 'gatepost', label: '砖柱', x: 804, y: 462, look: '砖柱顶上落着一层雪。' },
      { id: 'fenceparent', label: '栅栏外家长', x: 856, y: 470, look: '栅栏外的家长踩着雪等，手里拎着袋子。' }
    ]
  }
};

/* 场景出口：I-03 的出口高亮。位置在 960×540 玩法坐标。 */
SCENES.classroom.exits = [{ x: 920, y: 440, label: '后门' }];
SCENES.home.exits = [{ x: 60, y: 460, label: '门口' }];
SCENES.street.exits = [{ x: 40, y: 470, label: '校门' }, { x: 920, y: 470, label: '河堤' }];
SCENES.corridor.exits = [{ x: 40, y: 450, label: '楼梯' }, { x: 920, y: 450, label: '教室' }];
SCENES.exam.exits = [{ x: 920, y: 440, label: '后门' }];
SCENES.court.exits = [{ x: 40, y: 470, label: '街道' }];
SCENES.library.exits = [{ x: 40, y: 470, label: '门厅' }];
SCENES.palace.exits = [{ x: 40, y: 470, label: '回廊' }];
SCENES.clinic.exits = [{ x: 40, y: 470, label: '街道' }];
SCENES.shop.exits = [{ x: 40, y: 470, label: '街道' }];

/* 第二章场景出口（脚点带边缘，I-03 出口高亮） */
SCENES.home2.exits = [{ x: 40, y: 460, label: '门' }];
SCENES.court2.exits = [{ x: 40, y: 470, label: '街道' }, { x: 920, y: 470, label: '小卖部' }];
SCENES.corridor2.exits = [{ x: 40, y: 450, label: '教室' }, { x: 920, y: 450, label: '校门' }];
SCENES.contest2.exits = [{ x: 40, y: 470, label: '上场' }, { x: 920, y: 490, label: '下场' }];
SCENES.classroom2.exits = [{ x: 40, y: 460, label: '走廊' }, { x: 920, y: 440, label: '后门' }];
SCENES.room501.exits = [{ x: 40, y: 460, label: '回走廊' }];

/* 第三章场景出口（脚点带边缘，I-03 出口高亮） */
SCENES.classroom3.exits = [{ x: 40, y: 460, label: '走廊' }, { x: 920, y: 440, label: '后门' }];
SCENES.classroom3e.exits = [{ x: 40, y: 460, label: '走廊' }, { x: 920, y: 440, label: '后门' }];
SCENES.gate3.exits = [{ x: 40, y: 450, label: '教室' }, { x: 920, y: 450, label: '校门' }];
SCENES.field3.exits = [{ x: 60, y: 470, label: '医务室' }, { x: 920, y: 470, label: '检录口' }];
SCENES.infirmary.exits = [{ x: 900, y: 452, label: '长廊' }];
SCENES.home3.exits = [{ x: 40, y: 460, label: '门' }];
SCENES.river3.exits = [{ x: 40, y: 470, label: '滨河路' }, { x: 920, y: 470, label: '堤尾' }];
SCENES.route3.exits = [{ x: 60, y: 460, label: '小区' }, { x: 920, y: 460, label: '校门' }];

/* 第四章场景出口 */
SCENES.home4.exits = [{ x: 40, y: 460, label: '门' }];
SCENES.palace4.exits = [{ x: 60, y: 470, label: '中庭' }, { x: 920, y: 470, label: '琴房' }];
SCENES.classroom4.exits = [{ x: 40, y: 460, label: '走廊' }, { x: 920, y: 440, label: '后门' }];
SCENES.field4.exits = [{ x: 60, y: 470, label: '教学楼' }, { x: 920, y: 470, label: '检录口' }];
SCENES.gate4.exits = [{ x: 40, y: 450, label: '教室' }, { x: 920, y: 450, label: '校门' }];

/* 称呼阶段（P0-1 A，2026-12-17 已拍板）：阶段整数 0–3 是唯一状态；
   ±1 表示升/降一档，升档单次不越过事件目标档位，第一章封顶 2。
   在意度只读：按 CHARACTERS 的阈值映射，不再独立累计。 */
var REL_START = { chu: 0, qing: 0, wen: 1, zhang: 0, zhou: 0 };
var REL_THRESH = {
  chu: [15, 30, 45, 60],
  qing: [10, 25, 40, 60],
  wen: [10, 20, 40, 55]
  /* 周薇：T-CH2-03 已定不设在意度阈值，界面只显示阶段名 */
};
var REL_META = {
  chu:   { name: '楚涵雅', stages: ['略感嫌弃', '同桌而已', '认可', '在意'] },
  qing:  { name: '苏小晴', stages: ['新来的', '糖友', '同盟', '一辈子的好朋友'] },
  wen:   { name: '温书瑶', stages: ['同学', '拉链之恩', '我们的秘密', '同桌'] },
  zhang: { name: '张伟',   stages: ['新来的', '方洛', '洛哥', '洛哥'] },
  zhou:  { name: '周薇',   stages: ['同班同学', '敢搭话的人', '一起上台的人', '会主动开口的人'] }
};

/* 称呼章内上限（T-CH2-01／T-CH2-03 已定）：第一章全部 2；
   第二章 楚/张/周 2（周阶段 3 留给第三章大本营让座）、苏/温 3；第三章起全部 3。
   乐天阳、陈子昂不设阶段，只记「欠你一次」／「服气」标记。 */
function relCap(name, chapter) {
  if ((chapter || 1) >= 3) return 3;
  if ((chapter || 1) === 2) return (name === 'chu' || name === 'zhang' || name === 'zhou') ? 2 : 3;
  return 2;
}

/* 第一章日历（REQUIREMENTS 附录 A 推定表）与相邻故事日之间的过场上课日数 */
var CHAPTER_DAYS = {
  1:  { date: '9 月 1 日',  week: '三', skip: 0 },
  2:  { date: '9 月 2 日',  week: '四', skip: 0 },
  3:  { date: '9 月 5 日',  week: '日', skip: 1 },
  4:  { date: '9 月 6 日',  week: '一', skip: 0 },
  5:  { date: '9 月 10 日', week: '五', skip: 3 },
  6:  { date: '9 月 11 日', week: '六', skip: 0 },
  7:  { date: '9 月 13 日', week: '一', skip: 0 },
  8:  { date: '9 月 18 日', week: '六', skip: 4 },
  9:  { date: '9 月 29 日', week: '三', skip: 7 },
  10: { date: '9 月 30 日', week: '四', skip: 0 }
};

/* 第二章日历（design/CHAPTER2_DESIGN.md 1.2；skip 为距上一次上课日的过场上课日数） */
var CHAPTER2_DAYS = {
  11: { date: '10 月 8 日',  week: '五', skip: 0 },
  12: { date: '10 月 9 日',  week: '六', skip: 0 },
  13: { date: '10 月 11 日', week: '一', skip: 0 },
  14: { date: '10 月 18 日', week: '二', skip: 4 },
  15: { date: '10 月 22 日', week: '五', skip: 3 },
  16: { date: '10 月 24 日', week: '日', skip: 0 },
  17: { date: '10 月 27 日', week: '三', skip: 2 },
  18: { date: '10 月 29 日', week: '五', skip: 1 }
};

/* 第三章日历（design/CHAPTER3_DESIGN.md 1.2；skip 为距上一次上课日的过场上课日数）。
   第 26、27 日是同一个运动会日：按故事日各建一个键，日期相同（2.2）。 */
var CHAPTER3_DAYS = {
  19: { date: '11 月 1 日',  week: '一', skip: 0 },
  20: { date: '11 月 2 日',  week: '二', skip: 0 },
  21: { date: '11 月 6 日',  week: '六', skip: 3 },
  22: { date: '11 月 8 日',  week: '一', skip: 0 },
  23: { date: '11 月 16 日', week: '二', skip: 5 },
  24: { date: '11 月 17 日', week: '三', skip: 0 },
  25: { date: '11 月 26 日', week: '五', skip: 6 },
  26: { date: '11 月 27 日', week: '六', skip: 0 },
  27: { date: '11 月 27 日', week: '六', skip: 0 }
};

/* 第四章日历（design/CHAPTER4_DESIGN.md 1.2；skip 为距上一次上课日的过场上课日数）。
   第 28 日是周六无课，第 31 日散学典礼当天不计上课日。 */
var CHAPTER4_DAYS = {
  28: { date: '12 月 25 日', week: '六', skip: 0 },
  29: { date: '12 月 27 日', week: '一', skip: 0 },
  30: { date: '1 月 18 日',  week: '二', skip: 0 },
  31: { date: '1 月 21 日',  week: '五', skip: 0 }
};

/* 第一至四章共用取日接口：main.js 的续玩与「回到某一天」都走这里 */
function dayDef(d) {
  return CHAPTER_DAYS[d] || CHAPTER2_DAYS[d] || CHAPTER3_DAYS[d] || CHAPTER4_DAYS[d] || null;
}

function makeState() {
  return {
    day: 1,
    chapter: 1,
    date: '9 月 1 日',
    weekday: '三',
    flags: {},
    rel: { chu: 0, qing: 0, zhang: 0, wen: 1, zhou: 0 },
    wallet: { coin: 0, change: 5 },
    items: {},
    changes: [],
    exp: 0,
    moments: {},
    monthGoal: null,
    km: 0,
    piano: 0,
    todayCheckin: false,
    lastRoutine: null,
    routine: {},
    exam: { math: 0, english: 0, chinese: 0, total: 0, rank: null, zero: false },
    midterm: { total: 0, rank: null, done: false },
    tasks: {},
    task: { done: null },
    settled: {},
    chapterDone: false
  };
}

var State = {
  s: makeState(),

  reset: function () {
    this.s = makeState();
    this.sync();
  },

  snapshot: function () {
    return JSON.parse(JSON.stringify(this.s));
  },

  restore: function (snap) {
    this.s = JSON.parse(JSON.stringify(snap));
    this.s.tasks = this.s.tasks || {};
    this.s.midterm = this.s.midterm || { total: 0, rank: null, done: false };
    /* 旧存档（v2 早期）的 rel 存的是分值；>3 时按阈值折回阶段整数。 */
    var rel = this.s.rel || {};
    Object.keys(rel).forEach(function (k) {
      if (rel[k] > 3 && REL_THRESH[k]) {
        var st = 0;
        for (var i = 0; i < REL_THRESH[k].length; i++) {
          if (rel[k] >= REL_THRESH[k][i]) st = i + 1;
        }
        rel[k] = Math.min(st, 2);
      } else {
        rel[k] = Math.max(0, Math.min(3, rel[k] || 0));
      }
    });
    if ((rel.wen || 0) === 0) rel.wen = 1;
    if (rel.zhou === undefined) rel.zhou = 0;
    this.s.rel = rel;
    this.sync();
  },

  flag: function (k, v) {
    this.s.flags[k] = (v === undefined) ? true : v;
  },

  get: function (k) {
    return this.s.flags[k];
  },

  /* d 为 STORY 的「±1」；target 是该事件标注的目标档位（可省略）。
     升档：min(当前+1, max(当前, target), 章内上限)；降档：max(当前−1, 0)。 */
  rel: function (name, d, target) {
    var cur = Math.max(0, Math.min(3, this.s.rel[name] || 0));
    if (d > 0) {
      var goal = (target === undefined || target === null) ? cur + 1 : Math.max(cur, target);
      var cap = relCap(name, this.s.chapter);
      /* 张伟在契约成立前不越过阶段 1，契约成立时直接到「洛哥」阶段 2。 */
      if (name === 'zhang' && !this.get('契约')) cap = Math.min(cap, 1);
      cur = Math.min(cur + 1, goal, cap);
    } else if (d < 0) {
      cur = Math.max(cur - 1, 0);
    }
    this.s.rel[name] = cur;
    return cur;
  },

  /* 在意度只读：阶段 → CHARACTERS 的阈值。张伟、周薇不显示数值。 */
  score: function (name) {
    var t = REL_THRESH[name];
    if (!t) return null;
    return t[this.stage(name)];
  },

  stage: function (name) {
    var st = Math.max(0, Math.min(3, this.s.rel[name] || 0));
    return Math.min(st, relCap(name, this.s.chapter));
  },

  relText: function (name) {
    var m = REL_META[name];
    return m ? m.stages[this.stage(name)] : String(this.stage(name));
  },

  relLog: function (name) {
    var m = REL_META[name];
    if (!m) return '';
    if (this.score(name) === null) return m.name + '：' + this.relText(name);
    return m.name + '：在意度 ' + this.score(name) + '（' + this.relText(name) + '）';
  },

  moment: function (key, title) {
    if (this.s.moments[key]) return false;
    this.s.moments[key] = title || key;
    return true;
  },

  coin: function (n) {
    this.s.wallet.coin = Math.round((this.s.wallet.coin + n) * 10) / 10;
    this.sync();
  },

  change: function (n) {
    this.s.wallet.change += n;
    this.sync();
  },

  item: function (name, n) {
    var num = this.s.items[name] || 0;
    this.s.items[name] = Math.max(0, num + (n === undefined ? 1 : n));
    this.sync();
  },

  log: function (text) {
    this.s.changes.push(text);
  },

  sync: function () {
    if (window.UI && UI.sync) UI.sync();
  }
};
