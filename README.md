# AKINA 86　秋名山下山计时赛

双击同目录的 **index.html**，用 Chrome 或 Edge 打开。全部素材都在这个文件里，离线可玩，复制给别人时只需要这一个文件。推荐横屏、全屏、耳机。

![游戏标题画面](checks/title.png)

## 怎么跑

从山顶发车，经过湖面高架、榛名隧道和连续急弯，冲过 3 公里终点。17 个弯道，每公里有一处分段或终点标记。这条路线为游戏原创，弯道顺序和地形没有按真实公路测绘。使用自动换挡和辅助回正，车头会跟随道路大致方向，你需要对抗过弯惯性，保持在车道内。

| 按键 | 用途 |
| --- | --- |
| Enter | 开始比赛、继续或在结算后再跑一趟 |
| W / ↑　S / ↓ | 加速、刹车 |
| A / ←　D / → | 左右转向，可以短点修正 |
| 空格 | 行驶中拉手刹，配合转向进行漂移 |
| Esc / P | 暂停、继续，或从鉴赏及结算页回到主菜单 |
| R | 从发车倒数重新开始这一趟 |
| G | 主菜单进入车库，左右键或拖动画面旋转车辆 |
| F　M　B | 全屏、总静音、独立切换比赛配乐 |

触屏可以点画面底部的方向和踏板按钮。暂停页可降低镜头晃动，也可以单独关闭配乐。切出窗口会自动暂停。

**第一趟建议**　倒计时期间按住油门，先看上方的转弯提示，再看路旁连续的箭头。金色代表普通弯，红色提示急弯。入弯前稍微松油或轻踩刹车。高速按住方向很容易撞向内侧，连续短点比较容易保持路线。

**漂移**　车速超过约 47 km/h 时，顺弯打方向并按空格。在有效弯道内累计超过 0.44 秒，松开空格时没有踩刹车、也不在碰撞惩罚中，就能得到一小段加速。漂移太久会掉速。擦到护栏会损失约 32% 的当前速度，并清空漂移蓄力。

**计时**　用时低于 1 分 19 秒得金牌，低于 1 分 32 秒得银牌，其余完赛得铜牌。成绩与最佳路线存在当前浏览器的 localStorage 中。重跑时，最佳路线比你领先 3 至 78 米会显示半透明的车和青色小箭头。关闭本地存储、隐私浏览、换浏览器或移动 HTML 到别处，可能无法沿用原纪录。

## 怎么做出来的

### 车身和轮胎

[Daniel White 的 sprite-stacking](https://github.com/danielwh2/sprite-stacking/tree/4293acec55c96c79c74c641f3bde5e8e6d07bf4c) 提供了体素建模、切片导出、装配和浏览器渲染。原始项目放在 vendor/sprite-stacking，许可为 MIT。打包时把原许可一并写进 index.html。

![同一发车位置的车尾对比](checks/rear-comparison.png)

- **四视图和纹理映射**　[Image 2.6 原图](design/trueno-gpt-image-2.6-flare-20261217T082744Z-92191edb-1.png) 提供俯视、侧面、车头和车尾四个方向。生成图各视角比例略有差异，tools/car.py 用前后轴、窗框和保险杠做对齐基准。NumPy 计算每处车身对应的图片坐标，Pillow 读取原图并输出切片。更换四视图需要重新标定这些位置。
- **体素（Voxel）** 是有长宽高的像素。车模在 161 × 321 × 97 的网格内构建，沿高度逐层收窄车顶，让后窗沿着掀背的斜面向下延伸。闭合的跳灯与机盖齐平，尾灯、尾翼和排气口有各自的立体轮廓。
- **精灵堆叠（Sprite Stacking）** 按高度把车身切成 92 层水平截面，横向拼成一张 PNG。四个轮子分别导出，每个 43 层。assets/rig.json 记录这五个部件的尺寸、位置和旋转中心。前轮可以转向，车身可以侧倾和制动点头。[查看 12 个车库角度](checks/turntable.png)
- **透视投影和深度缓冲（Z-buffer）**　浏览器用上游的 decodeStripVolume 解码切片，composeHierarchy 计算各部件姿态。src/02-fast.js 将外表面体素投影到屏幕，深度缓冲为每个像素保留最近的表面。比赛使用约 10° 的俯角，近处车尾较宽，远处车顶自然收窄。车库用更平缓的透视方便观察比例。
- **贴花和粒子效果**　车牌、车门字样、刹车灯和加速蓝焰跟随车身位置和角度。两个后轮与路面的接触位置各自生成胎印和烟雾，烟雾离开轮胎后保留部分车速并逐渐散开。[查看直行、刹车、左右漂移、加速和隧道效果](checks/feedback.png)

### 道路、速度和反馈

- **Canvas 2D 与伪 3D 透视**　src/03-road.js 沿道路累计曲率，得到前方不同距离的横向偏移，再按距离的倒数缩放车道宽度。每一行采样沥青纹理，形成近宽远窄的透视。路边物体按从远到近的顺序绘制。场景内部分辨率为 800 × 450，最近邻放大保留像素边缘。
- **程序化美术与视差**　tools/art.py、tools/road.py 用 Python、Pillow 和 NumPy 生成天空、山城、反光、路面、樱树与杉树。固定随机种子让相同的构图可以重建。远处城市缓慢移动，近处护栏快速掠过，产生空间感。
- **固定时间步**　src/04-race.js 每秒分 120 步计算速度、惯性、转向和抓地变化。浏览器按实际刷新率绘画。漂移时横向反应变慢，车身偏转变大，轮胎留下烟雾和胎印。这是街机操控，车速和车身运动为表现效果调校。
- **HUD 与声音**　HTML 和 CSS 绘制计时、方向提示、挡位、转速条与速度表。Web Audio API 根据挡位和转速合成引擎谐波，用滤波噪声做风声和胎噪。src/06-music.js 用 148 BPM 的节奏安排鼓、低音、和弦与旋律。
- **残影**　每 0.1 秒记录一次距离、横向位置和偏航角。回放时在相邻采样之间插值，既能平滑显示，也比录视频占用更少空间。

## 修改和验证

已经附上素材。只改 src 文件时，在项目根目录用 Python 3 运行以下命令就能重新打包。

```powershell
python tools/build.py
```

若要重绘素材，请保留 design 目录中的原始四视图。车辆生成脚本会读取 Windows 的 Yu Gothic 字体。使用项目附带的原仓库与下列命令。

```powershell
python -m pip install pillow numpy
python tools/car.py
python tools/art.py
python tools/road.py
python vendor/sprite-stacking/skills/sprite-stacking/scripts/articulate.py assets/rig.json --check --preview checks/rig.png
python tools/build.py
```

使用 Playwright 与本机 Chrome 检查界面和按键。vehicle.py 每 2° 检查一次车库渲染边界和轮廓面积变化，生成多角度图和动态效果图。look.py 截取主菜单、车库和赛道画面。play.py 在独立的浏览器环境中模拟转向与漂移，完整跑一趟，刷新并确认最佳纪录。edge.py 覆盖碰撞、暂停、配乐、静音、全屏与残影场景。touch.py 用浏览器模拟横屏触控。测试不会修改玩家平时使用的浏览器存档。

```powershell
python -m pip install playwright pillow
python tools/test.py checks/vehicle.py
python tools/test.py checks/look.py
python tools/test.py checks/play.py
python tools/test.py checks/edge.py
python tools/test.py checks/touch.py
```

