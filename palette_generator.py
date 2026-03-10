import torch
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import random


class PaletteGeneratorNode:
    """
    颜色调色板生成器节点
    生成多种风格的配色方案，支持交互式选择
    """

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "palette_type": (["vibrant", "muted", "pastel", "neon", "dark", "light",
                                  "warm", "cool", "earth", "autumn", "spring", "monochrome",
                                  "complementary", "split-complementary", "triadic",
                                  "tetradic", "analogous"],),
                "color_count": ("INT", {"default": 4, "min": 2, "max": 10, "step": 1}),
                "seed": ("INT", {"default": 0, "min": 0, "max": 999999}),
            },
            "optional": {
                "selected_colors": ("STRING", {"default": ""}),
            }
        }

    RETURN_TYPES = ("IMAGE", "IMAGE", "STRING")
    RETURN_NAMES = ("palette_image_with_text", "palette_image", "colors_text")
    FUNCTION = "generate_palette"
    CATEGORY = "🔵BB palette"
    OUTPUT_NODE = True

    def hex_to_hsl(self, hex_color):
        """HEX转HSL"""
        hex_color = hex_color.lstrip('#')
        r = int(hex_color[0:2], 16) / 255
        g = int(hex_color[2:4], 16) / 255
        b = int(hex_color[4:6], 16) / 255

        max_val = max(r, g, b)
        min_val = min(r, g, b)
        h, s, l = 0, 0, (max_val + min_val) / 2

        if max_val != min_val:
            d = max_val - min_val
            s = d / (2 - max_val - min_val) if l > 0.5 else d / (max_val + min_val)
            if max_val == r:
                h = ((g - b) / d + (6 if g < b else 0)) / 6
            elif max_val == g:
                h = ((b - r) / d + 2) / 6
            else:
                h = ((r - g) / d + 4) / 6

        return h * 360, s * 100, l * 100

    def hsl_to_hex(self, h, s, l):
        """HSL转HEX"""
        h /= 360
        s /= 100
        l /= 100

        if s == 0:
            r = g = b = l
        else:
            def hue2rgb(p, q, t):
                if t < 0: t += 1
                if t > 1: t -= 1
                if t < 1/6: return p + (q - p) * 6 * t
                if t < 1/2: return q
                if t < 2/3: return p + (q - p) * (2/3 - t) * 6
                return p

            q = l * (1 + s) if l < 0.5 else l + s - l * s
            p = 2 * l - q
            r = hue2rgb(p, q, h + 1/3)
            g = hue2rgb(p, q, h)
            b = hue2rgb(p, q, h - 1/3)

        return '#{:02x}{:02x}{:02x}'.format(
            int(r * 255), int(g * 255), int(b * 255)
        ).upper()

    def generate_colors(self, palette_type, color_count, seed, base_color=""):
        """根据类型生成颜色"""
        random.seed(seed)

        if base_color and len(base_color) == 7:
            base_h, base_s, base_l = self.hex_to_hsl(base_color)
        else:
            base_h = random.random() * 360
            base_s = 50 + random.random() * 50
            base_l = 40 + random.random() * 30

        colors = []

        if palette_type == "vibrant":
            for i in range(color_count):
                h = (base_h + i * 30) % 360
                s = 65 + random.random() * 35
                l = 40 + random.random() * 30
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "muted":
            for i in range(color_count):
                h = (base_h + i * 40) % 360
                s = 15 + random.random() * 30
                l = 35 + random.random() * 35
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "pastel":
            for i in range(color_count):
                h = (base_h + i * 25) % 360
                s = 30 + random.random() * 30
                l = 70 + random.random() * 25
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "neon":
            for i in range(color_count):
                h = (base_h + i * 45) % 360
                s = 90 + random.random() * 10
                l = 50 + random.random() * 15
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "dark":
            for i in range(color_count):
                h = (base_h + i * 30) % 360
                s = 35 + random.random() * 40
                l = 10 + random.random() * 20
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "light":
            for i in range(color_count):
                h = (base_h + i * 40) % 360
                s = 35 + random.random() * 30
                l = 70 + random.random() * 25
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "warm":
            for i in range(color_count):
                h = random.random() * 60
                s = 60 + random.random() * 40
                l = 40 + random.random() * 35
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "cool":
            for i in range(color_count):
                h = 150 + random.random() * 120
                s = 50 + random.random() * 40
                l = 40 + random.random() * 40
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "earth":
            earth_hues = [20, 30, 35, 40, 45, 50]
            for i in range(color_count):
                h = earth_hues[random.randint(0, len(earth_hues)-1)] + random.random() * 20 - 10
                s = 30 + random.random() * 40
                l = 25 + random.random() * 35
                colors.append(self.hsl_to_hex(h % 360, s, l))

        elif palette_type == "autumn":
            for i in range(color_count):
                h = 15 + random.random() * 45
                s = 50 + random.random() * 40
                l = 35 + random.random() * 30
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "spring":
            for i in range(color_count):
                h = 60 + random.random() * 60 + i * 30
                s = 40 + random.random() * 40
                l = 55 + random.random() * 25
                colors.append(self.hsl_to_hex(h % 360, s, l))

        elif palette_type == "monochrome":
            for i in range(color_count):
                step = 60 / (color_count + 1)
                l = 30 + (i + 1) * step
                colors.append(self.hsl_to_hex(base_h, base_s, max(10, min(90, l))))

        elif palette_type == "complementary":
            for i in range(color_count):
                if i % 2 == 0:
                    h = (base_h + i * 5) % 360
                    l = min(100, base_l + i * 10 - 20)
                else:
                    h = (base_h + 180) % 360
                    l = max(0, base_l - i * 5)
                colors.append(self.hsl_to_hex(h, base_s, l))

        elif palette_type == "split-complementary":
            base_colors = [
                self.hsl_to_hex(base_h, 60 + random.random() * 30, 40 + random.random() * 30),
                self.hsl_to_hex((base_h + 150) % 360, 60 + random.random() * 30, 40 + random.random() * 30),
                self.hsl_to_hex((base_h + 210) % 360, 60 + random.random() * 30, 40 + random.random() * 30)
            ]
            colors = base_colors[:color_count]
            while len(colors) < color_count:
                h = (base_h + random.random() * 360) % 360
                s = 50 + random.random() * 40
                l = 40 + random.random() * 30
                colors.append(self.hsl_to_hex(h, s, l))

        elif palette_type == "triadic":
            for i in range(color_count):
                h = (base_h + (i % 3) * 120) % 360
                l = min(100, base_l + i * 5)
                colors.append(self.hsl_to_hex(h, base_s, l))

        elif palette_type == "tetradic":
            tetradic_hues = [0, 90, 180, 270]
            for i in range(min(color_count, 4)):
                h = (base_h + tetradic_hues[i]) % 360
                colors.append(self.hsl_to_hex(h, 60 + random.random() * 30, 40 + random.random() * 30))
            while len(colors) < color_count:
                h = (base_h + random.random() * 360) % 360
                colors.append(self.hsl_to_hex(h, 50 + random.random() * 40, 40 + random.random() * 30))

        elif palette_type == "analogous":
            for i in range(color_count):
                h = (base_h + i * 30) % 360
                s = 50 + random.random() * 40
                l = 40 + random.random() * 30
                colors.append(self.hsl_to_hex(h, s, l))

        return colors

    def create_palette_image(self, colors, show_values=True):
        """创建调色板图像"""
        block_width = 128
        block_height = 128

        # 颜色值显示在色块上方
        text_height = 0

        # 按色块大小撑满，无空白
        img_width = len(colors) * block_width
        img_height = block_height

        # 使用RGBA模式，透明背景
        img = Image.new('RGBA', (img_width, img_height), (0, 0, 0, 0))

        # 字体设置
        try:
            from PIL import ImageFont
            font = ImageFont.truetype("arial.ttf", 14)
        except:
            font = ImageFont.load_default()

        for i, color in enumerate(colors):
            x = i * block_width
            y = 0

            # 解析HEX颜色
            r = int(color[1:3], 16)
            g = int(color[3:5], 16)
            b = int(color[5:7], 16)

            # 绘制颜色块
            for py in range(y, y + block_height):
                for px in range(x, x + block_width):
                    img.putpixel((px, py), (r, g, b, 255))

            # 绘制颜色值文字（在色块内部上方）
            if show_values:
                # 计算对比色
                luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
                text_color = (0, 0, 0) if luminance > 0.5 else (255, 255, 255)

                from PIL import ImageDraw
                draw = ImageDraw.Draw(img)
                text = color
                bbox = draw.textbbox((0, 0), text, font=font)
                text_width = bbox[2] - bbox[0]
                text_x = x + (block_width - text_width) // 2
                text_y = y + 8  # 在色块内部上方
                draw.text((text_x, text_y), text, fill=text_color, font=font)

        return img

    def generate_palette(self, palette_type, color_count, seed, selected_colors=""):
        """生成调色板"""
        # 如果前端传递了选中的颜色，直接使用
        if selected_colors and selected_colors.strip():
            colors = [c.strip() for c in selected_colors.split(",") if c.strip()]
            # 确保颜色数量正确
            if len(colors) < color_count:
                # 不足则补充生成
                base_colors = colors
                for i in range(len(colors), color_count):
                    base_color = base_colors[i % len(base_colors)]
                    colors.append(base_color)
            elif len(colors) > color_count:
                colors = colors[:color_count]
        else:
            # 否则根据参数生成
            colors = self.generate_colors(palette_type, color_count, seed)

        # 创建两个版本的图像：一个带文字，一个不带文字
        palette_img_with_text = self.create_palette_image(colors, show_values=True)
        palette_img_no_text = self.create_palette_image(colors, show_values=False)

        # 转换为tensor [B, H, W, C]
        img_array_with_text = np.array(palette_img_with_text).astype(np.float32) / 255.0
        img_array_no_text = np.array(palette_img_no_text).astype(np.float32) / 255.0

        img_tensor_with_text = torch.from_numpy(img_array_with_text).unsqueeze(0)
        img_tensor_no_text = torch.from_numpy(img_array_no_text).unsqueeze(0)

        colors_text = ", ".join(colors)

        return (img_tensor_with_text, img_tensor_no_text, colors_text)


class BatchPaletteGeneratorNode:
    """批量生成多个调色板"""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "palette_type": (["vibrant", "muted", "pastel", "neon", "dark", "light",
                                  "warm", "cool", "earth", "autumn", "spring", "monochrome",
                                  "complementary", "split-complementary", "triadic",
                                  "tetradic", "analogous"],),
                "batch_size": ("INT", {"default": 4, "min": 1, "max": 16, "step": 1}),
                "color_count": ("INT", {"default": 4, "min": 2, "max": 10, "step": 1}),
                "seed": ("INT", {"default": 0, "min": 0, "max": 999999}),
            }
        }

    RETURN_TYPES = ("IMAGE", "IMAGE", "STRING")
    RETURN_NAMES = ("palette_batch_with_text", "palette_batch", "all_colors")
    FUNCTION = "generate_batch"
    CATEGORY = "🔵BB palette"
    OUTPUT_NODE = True

    def hex_to_hsl(self, hex_color):
        hex_color = hex_color.lstrip('#')
        r = int(hex_color[0:2], 16) / 255
        g = int(hex_color[2:4], 16) / 255
        b = int(hex_color[4:6], 16) / 255

        max_val = max(r, g, b)
        min_val = min(r, g, b)
        h, s, l = 0, 0, (max_val + min_val) / 2

        if max_val != min_val:
            d = max_val - min_val
            s = d / (2 - max_val - min_val) if l > 0.5 else d / (max_val + min_val)
            if max_val == r:
                h = ((g - b) / d + (6 if g < b else 0)) / 6
            elif max_val == g:
                h = ((b - r) / d + 2) / 6
            else:
                h = ((r - g) / d + 4) / 6

        return h * 360, s * 100, l * 100

    def hsl_to_hex(self, h, s, l):
        h /= 360
        s /= 100
        l /= 100

        if s == 0:
            r = g = b = l
        else:
            def hue2rgb(p, q, t):
                if t < 0: t += 1
                if t > 1: t -= 1
                if t < 1/6: return p + (q - p) * 6 * t
                if t < 1/2: return q
                if t < 2/3: return p + (q - p) * (2/3 - t) * 6
                return p

            q = l * (1 + s) if l < 0.5 else l + s - l * s
            p = 2 * l - q
            r = hue2rgb(p, q, h + 1/3)
            g = hue2rgb(p, q, h)
            b = hue2rgb(p, q, h - 1/3)

        return '#{:02x}{:02x}{:02x}'.format(
            int(r * 255), int(g * 255), int(b * 255)
        ).upper()

    def generate_colors_for_type(self, palette_type, color_count, base_seed):
        import random
        random.seed(base_seed)

        base_h = random.random() * 360
        base_s = 50 + random.random() * 50
        base_l = 40 + random.random() * 30
        colors = []

        generators = {
            "vibrant": lambda i: (base_h + i * 30) % 360,
            "muted": lambda i: (base_h + i * 40) % 360,
            "pastel": lambda i: (base_h + i * 25) % 360,
            "neon": lambda i: (base_h + i * 45) % 360,
            "dark": lambda i: (base_h + i * 30) % 360,
            "light": lambda i: (base_h + i * 40) % 360,
            "warm": lambda i: random.random() * 60,
            "cool": lambda i: 150 + random.random() * 120,
            "monochrome": lambda i: base_h,
            "complementary": lambda i: (base_h + (i % 2) * 180 + i * 5) % 360,
            "analogous": lambda i: (base_h + i * 30) % 360,
        }

        hue_func = generators.get(palette_type, lambda i: base_h + i * 30)

        for i in range(color_count):
            h = hue_func(i)
            if palette_type == "vibrant":
                s = 65 + random.random() * 35
                l = 40 + random.random() * 30
            elif palette_type == "muted":
                s = 15 + random.random() * 30
                l = 35 + random.random() * 35
            elif palette_type == "pastel":
                s = 30 + random.random() * 30
                l = 70 + random.random() * 25
            elif palette_type == "neon":
                s = 90 + random.random() * 10
                l = 50 + random.random() * 15
            elif palette_type == "dark":
                s = 35 + random.random() * 40
                l = 10 + random.random() * 20
            elif palette_type == "light":
                s = 35 + random.random() * 30
                l = 70 + random.random() * 25
            elif palette_type == "warm":
                s = 60 + random.random() * 40
                l = 40 + random.random() * 35
            elif palette_type == "cool":
                s = 50 + random.random() * 40
                l = 40 + random.random() * 40
            elif palette_type == "monochrome":
                s = base_s
                l = 30 + (i + 1) * (60 / (color_count + 1))
            else:
                s = 50 + random.random() * 40
                l = 40 + random.random() * 30
            colors.append(self.hsl_to_hex(h, s, l))

        return colors

    def create_batch_image(self, all_colors, color_count, show_values=True):
        block_width = 128
        block_height = 128

        palettes = len(all_colors)

        # 颜色值显示在色块上方
        text_height = 0

        # 按色块大小撑满，无空白
        img_width = color_count * block_width
        img_height = palettes * block_height

        img = Image.new('RGB', (img_width, img_height), (255, 255, 255))

        # 字体设置
        try:
            from PIL import ImageFont
            font = ImageFont.truetype("arial.ttf", 12)
        except:
            font = ImageFont.load_default()

        for palette_idx, colors in enumerate(all_colors):
            for i, color in enumerate(colors):
                x = i * block_width
                y = palette_idx * block_height

                r = int(color[1:3], 16)
                g = int(color[3:5], 16)
                b = int(color[5:7], 16)

                for py in range(y, y + block_height):
                    for px in range(x, x + block_width):
                        img.putpixel((px, py), (r, g, b, 255))

        return img

    def generate_batch(self, palette_type, batch_size, color_count, seed):
        all_colors = []
        for i in range(batch_size):
            colors = self.generate_colors_for_type(palette_type, color_count, seed + i * 1000)
            all_colors.append(colors)

        # 创建两个版本的图像
        batch_img_with_text = self.create_batch_image(all_colors, color_count, show_values=True)
        batch_img_no_text = self.create_batch_image(all_colors, color_count, show_values=False)

        # 转换为tensor [B, H, W, C]
        img_array_with_text = np.array(batch_img_with_text).astype(np.float32) / 255.0
        img_array_no_text = np.array(batch_img_no_text).astype(np.float32) / 255.0

        img_tensor_with_text = torch.from_numpy(img_array_with_text).unsqueeze(0)
        img_tensor_no_text = torch.from_numpy(img_array_no_text).unsqueeze(0)

        all_colors_text = "\n".join([", ".join(c) for c in all_colors])

        return (img_tensor_with_text, img_tensor_no_text, all_colors_text)


NODE_CLASS_MAPPINGS = {
    "PaletteGenerator": PaletteGeneratorNode,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "PaletteGenerator": "🎨 调色板生成器",
}


class ColorPickerNode:
    """
    交互式颜色选择器节点
    支持HSL拾色器、多个颜色槽位、保存色卡、导出颜色
    """

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "color_count": ("INT", {"default": 4, "min": 1, "max": 10, "step": 1}),
            },
            "optional": {
                "current_colors": ("STRING", {"default": ""}),
                "saved_palettes": ("STRING", {"default": ""}),
            }
        }

    RETURN_TYPES = ("IMAGE", "IMAGE", "STRING", "STRING")
    RETURN_NAMES = ("palette_image_with_text", "palette_image", "colors_hex", "colors_json")
    FUNCTION = "generate_palette"
    CATEGORY = "🔵BB palette"
    OUTPUT_NODE = True

    def __init__(self):
        self._current_colors = []

    def hex_to_hsl(self, hex_color):
        """HEX转HSL"""
        hex_color = hex_color.lstrip('#')
        r = int(hex_color[0:2], 16) / 255
        g = int(hex_color[2:4], 16) / 255
        b = int(hex_color[4:6], 16) / 255

        max_val = max(r, g, b)
        min_val = min(r, g, b)
        h, s, l = 0, 0, (max_val + min_val) / 2

        if max_val != min_val:
            d = max_val - min_val
            s = d / (2 - max_val - min_val) if l > 0.5 else d / (max_val + min_val)
            if max_val == r:
                h = ((g - b) / d + (6 if g < b else 0)) / 6
            elif max_val == g:
                h = ((b - r) / d + 2) / 6
            else:
                h = ((r - g) / d + 4) / 6

        return h * 360, s * 100, l * 100

    def hsl_to_hex(self, h, s, l):
        """HSL转HEX"""
        h /= 360
        s /= 100
        l /= 100

        if s == 0:
            r = g = b = l
        else:
            def hue2rgb(p, q, t):
                if t < 0: t += 1
                if t > 1: t -= 1
                if t < 1/6: return p + (q - p) * 6 * t
                if t < 1/2: return q
                if t < 2/3: return p + (q - p) * (2/3 - t) * 6
                return p

            q = l * (1 + s) if l < 0.5 else l + s - l * s
            p = 2 * l - q
            r = hue2rgb(p, q, h + 1/3)
            g = hue2rgb(p, q, h)
            b = hue2rgb(p, q, h - 1/3)

        return '#{:02x}{:02x}{:02x}'.format(
            int(r * 255), int(g * 255), int(b * 255)
        ).upper()

    def get_default_colors(self, color_count):
        """获取默认颜色（均匀分布在色轮上）"""
        colors = []
        for i in range(color_count):
            h = int((360 / color_count) * i)
            colors.append(self.hsl_to_hex(h, 100, 50))
        return colors

    def create_palette_image(self, colors, show_values=True):
        """创建调色板图像"""
        block_width = 128
        block_height = 128

        img_width = len(colors) * block_width
        img_height = block_height

        img = Image.new('RGBA', (img_width, img_height), (0, 0, 0, 0))

        try:
            font = ImageFont.truetype("arial.ttf", 14)
        except:
            font = ImageFont.load_default()

        for i, color in enumerate(colors):
            x = i * block_width
            y = 0

            r = int(color[1:3], 16)
            g = int(color[3:5], 16)
            b = int(color[5:7], 16)

            for py in range(y, y + block_height):
                for px in range(x, x + block_width):
                    img.putpixel((px, py), (r, g, b, 255))

            # 只在 show_values 为 True 时绘制文字
            if show_values:
                luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
                text_color = (0, 0, 0) if luminance > 0.5 else (255, 255, 255)

                from PIL import ImageDraw
                draw = ImageDraw.Draw(img)
                text = color
                bbox = draw.textbbox((0, 0), text, font=font)
                text_width = bbox[2] - bbox[0]
                text_x = x + (block_width - text_width) // 2
                text_y = y + 8
                draw.text((text_x, text_y), text, fill=text_color, font=font)

        return img

    def generate_palette(self, color_count, current_colors="", saved_palettes=""):
        """生成调色板"""
        import json

        colors = self.get_default_colors(color_count)

        # 优先使用当前选择的颜色
        if current_colors and current_colors.strip():
            try:
                data = json.loads(current_colors)
                if isinstance(data, list) and len(data) > 0:
                    colors = data[:color_count]
            except:
                pass

        # 其次使用已保存的色卡
        if not current_colors and saved_palettes and saved_palettes.strip():
            try:
                data = json.loads(saved_palettes)
                if isinstance(data, list) and len(data) > 0:
                    palette = data[0]
                    if isinstance(palette, dict) and 'colors' in palette:
                        colors = palette['colors'][:color_count]
                    elif isinstance(palette, list):
                        colors = palette[:color_count]
            except:
                pass

        palette_img = self.create_palette_image(colors)

        # 创建不带文字的图像
        palette_img_no_text = self.create_palette_image(colors, show_values=False)

        img_array = np.array(palette_img).astype(np.float32) / 255.0
        img_tensor = torch.from_numpy(img_array).unsqueeze(0)

        img_array_no_text = np.array(palette_img_no_text).astype(np.float32) / 255.0
        img_tensor_no_text = torch.from_numpy(img_array_no_text).unsqueeze(0)

        colors_hex = ", ".join(colors)
        colors_json = json.dumps({"colors": colors, "count": len(colors)})

        return (img_tensor, img_tensor_no_text, colors_hex, colors_json)


NODE_CLASS_MAPPINGS["ColorPicker"] = ColorPickerNode
NODE_DISPLAY_NAME_MAPPINGS["ColorPicker"] = "🎨 交互式颜色选择器"
