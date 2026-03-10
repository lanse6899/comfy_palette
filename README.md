# ComfyUI 调色板插件 (ComfyUI Palette)

ComfyUI 调色板插件提供了一组强大的颜色选择和生成节点，内置100000个色卡配色，支持交互式颜色选择和多种配色方案生成。

## 功能特性

### 🎨 交互式颜色选择器
- HSL 拾色器，支持自由选择颜色
- 支持 1-10 个颜色槽位
- 实时预览调色板效果
- 保存常用配色到色卡
- 导出 HEX 颜色值

### 🎯 调色板生成器
- 12 种配色风格：vibrant、muted、pastel、neon、dark、light、warm、cool、earth、autumn、spring、monochrome
- 5 种色彩关系：complementary、split-complementary、triadic、tetradic、analogous
- 支持自定义种子值，生成可复现的配色

## 安装方法

1. 打开 ComfyUI 的 `custom_nodes` 目录
2. 克隆或下载本插件：
   ```bash
   cd ComfyUI/custom_nodes
   git clone https://github.com/your-repo/comfy_palette.git
   ```
3. 重启 ComfyUI

## 节点说明

### 1. 交互式颜色选择器 (ColorPicker)

交互式 HSL 拾色器，支持自定义颜色数量。

**输入：**
| 参数 | 类型 | 说明 |
|------|------|------|
| color_count | INT | 颜色数量 (1-10) |
| current_colors | STRING | 当前选择的颜色 (可选) |
| saved_palettes | STRING | 已保存的色卡 (可选) |

**输出：**
| 输出 | 类型 | 说明 |
|------|------|------|
| palette_image_with_text | IMAGE | 带颜色值文字的调色板图像 |
| palette_image | IMAGE | 不带文字的纯色块图像 |
| colors_hex | STRING | HEX 颜色值 (逗号分隔) |
| colors_json | STRING | JSON 格式颜色数据 |

**使用方式：**
- 点击色块选择当前编辑的颜色
- 拖动颜色选择区域选择色相和饱和度
- 拖动色相滑块调整色相
- 点击色块上的 × 删除该颜色
- 点击末尾的 + 添加新颜色
- 点击"添加到色卡"保存当前配色

### 2. 调色板生成器 (PaletteGenerator)

自动生成指定风格的配色方案。

**输入：**
| 参数 | 类型 | 说明 |
|------|------|------|
| palette_type | STRING | 配色风格 |
| color_count | INT | 颜色数量 (2-10) |
| seed | INT | 随机种子 |

**输出：**
| 输出 | 类型 | 说明 |
|------|------|------|
| palette_image_with_text | IMAGE | 带颜色值文字的调色板图像 |
| palette_image | IMAGE | 不带文字的纯色块图像 |
| colors_text | STRING | 颜色值文本 |

**配色风格：**
- `vibrant` - 鲜艳活泼
- `muted` - 柔和低调
- `pastel` - 粉彩柔和
- `neon` - 霓虹荧光
- `dark` - 深色暗调
- `light` - 浅色明亮
- `warm` - 暖色调
- `cool` - 冷色调
- `earth` - 大地色系
- `autumn` - 秋日色调
- `spring` - 春日色调
- `monochrome` - 单色系
- `complementary` - 对比色
- `split-complementary` - 分裂对比色
- `triadic` - 三色组
- `tetradic` - 四色组
- `analogous` - 类似色

## 版本历史

- **v1.1.0** - 添加交互式颜色选择器，支持实时选择和保存色卡
- **v1.0.0** - 初始版本，包含调色板生成器

## 许可证

MIT License

