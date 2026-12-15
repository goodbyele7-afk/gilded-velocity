# Gilded Velocity · 镀光疾行

一件用 Three.js 与手写 GLSL 制作的 WebGL 数字雕塑：一只**液态金属鹈鹕**，骑着一辆**切面钻石自行车**。整个模型由代码程序化构建，没有导入外部 3D 模型或贴图。

## 打开与运行

在 `D:/DEEPSEEK/pelican-ride/` 下：

```bash
# 安装依赖（本机使用项目内缓存）
npm --cache ./.npm-cache install

# 开发预览：http://127.0.0.1:4173/
npm --cache ./.npm-cache run dev

# 生产构建到 dist/，并进行本地预览：http://127.0.0.1:4174/
npm --cache ./.npm-cache run build
npm --cache ./.npm-cache run preview
```

`dist/` 是可直接部署的纯静态网站（相对资源路径，不需要后端或框架服务）。需要浏览器支持 WebGL 2，建议使用较新的桌面版 Chrome / Edge。

## 操作方式

| 操作 | 效果 |
| --- | --- |
| 左键拖拽 | 自由旋转视图（带惯性） |
| 滚轮 | 拉近 / 拉远 |
| 轻点雕塑 | 一道流动高光掠过表面 |
| 流光掠影 / `S` | 开启或重播高光 |
| 自动旋转 / `R` | 启停 360° 转台（会累积旋转角度） |
| 主视角 `1` · 侧面剪影 `2` · 细节特写 `3` | 平滑切换预设镜头 |
| 三色圆点 | Rose aurora（香槟玫瑰金）、Glacier chrome（冷钛银）、Liquid solar（流光金） |
| 保存画面 | 从当前镜头和材质原生重渲染一张 1920×1080 PNG；先在弹窗中预览，再点「下载 PNG」；若浏览器拦截下载，可右键预览图「图片另存为」 |
| 创作手记 | 打开设计说明；支持 `Esc` 关闭并将焦点圈定在面板内 |

## 模型与材质

- **自行车**：两只车轮（14 根交叉辐条、轮圈、胎、气嘴、花鼓）、六面体钻石车架（上管、下管、座管、头管、后叉）、前叉、车把、握把、棕色皮革坐垫、刹车线与机械钟铃、齿盘 / 飞轮 / 链节 / 后拨 / 曲柄 / 踏板。
- **鹈鹕**：主体为连续放样的 S 形颈与水滴状胸腹，具有长喙、独立喉囊（曲面薄膜与金色罗纹）、双层眼睑感宝石眼、后掠冠羽、分层的飞羽 / 覆羽 / 肩羽、握把的双翼、金属大腿与小腿、三趾的金色蹼足。双脚落在踏板上，双翼包住握把。
- **自定义 GLSL**：`src/shaders/metal.*` 与 `src/shaders/diamond.*`。金属着色器自做环境采样、锐/柔高光、角度相关的薄膜干涉色、可重播的流光波段；钻石着色器以 IOR 2.42 做折射与 R/G/B 分通道色散，叠加菲涅耳、晶面闪点与边缘散射。
- **棚拍与氛围**：`src/studio.js` 用数学函数生成线性的锐 / 柔两张等距柱状 HDR 环境映射（无外部 HDRI）；`src/scene/stage.js` 含黑曜石转台、刻度、铭牌纹理与 GLSL 浮尘光点；`src/main.js` 的 GLSL 背景与环形光带塑造展厅。
- 直接使用 ACES Filmic 色调映射，无外部后期依赖。运行时不需要联网下载图片或字体；Instrument Serif 与 Manrope 可变字体已随构建打包在 `dist/assets/`。

## 代码结构

```text
pelican-ride/
  index.html                 页面结构与中文文案
  src/main.js                渲染、相机、预设、控制、可访问弹窗、PNG 导出
  src/studio.js              数学 HDR 棚拍环境映射
  src/materials.js           金属材质库与三套配色
  src/shaders/               metal.vert/frag、diamond.vert/frag
  src/scene/geometry.js      扫掠、放样、羽片、切面杆、齿轮等程序化几何工具
  src/scene/bicycle.js       钻石自行车与传动装置
  src/scene/pelican.js       鹈鹕与独立羽片
  src/scene/stage.js         展示台、浮尘 GLSL
  src/styles.css             桌面优先的展厅界面与响应式样式
  public/favicon.svg         SVG 站点图标
  artifacts/preview.png      实际导出的 1920×1080 画面
  artifacts/desktop-wide.png 1920×1080 带界面实拍图
  vite.config.js             Vite 配置（相对路径构建）
```

## 验证与边界

- 在 Chrome 158 Headless（SwiftShader / WebGL 2）中实际渲染并检查桌面视口 1920×1080、1440×960、1366×768、1280×720、1100×740、1024×768；确认页面没有横向滚动、说明文字与规格栏不重叠。
- 实际测试了拖拽、滚轮、三套材质、三视角、S / R 快捷键、手记焦点、Esc 关闭和导出弹窗。渲染的控制台输出无错误。
- 界面按桌面优先制作；**窄屏 / 手机版目前不在此次验收范围内**，请以桌面浏览器查看。
- 导出的 PNG 由当前视口的同一场景、相机和材质原生重渲染合成；受各浏览器下载策略不同，弹窗提供右键另存作为备选方式。
- 约 21.8 万三角面、438 次绘制批次。独立 GPU 上应流畅；远端桌面 / 无 GPU 环境可能会较慢。

## 第三方

Three.js (MIT)、Vite (MIT)、Manrope 与 Instrument Serif（SIL OFL，作为 npm 字体包引入）。其余造型、材质和界面均在本项目中原创实现。
