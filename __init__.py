# ComfyUI 调色板插件

try:
    from .palette_generator import PaletteGeneratorNode, ColorPickerNode

    NODE_CLASS_MAPPINGS = {
        "PaletteGenerator": PaletteGeneratorNode,
        "ColorPicker": ColorPickerNode,
    }

    NODE_DISPLAY_NAME_MAPPINGS = {
        "PaletteGenerator": "🎨 调色板生成器",
        "ColorPicker": "🎨 交互式颜色选择器",
    }

    WEB_DIRECTORY = "./web"

    print("")
    print("")

    print("✅ 调色板节点加载成功")

except Exception as e:
    print(f"❌ 调色板节点加载失败: {e}")

    NODE_CLASS_MAPPINGS = {}
    NODE_DISPLAY_NAME_MAPPINGS = {}

__all__ = ['NODE_CLASS_MAPPINGS', 'NODE_DISPLAY_NAME_MAPPINGS']

__version__ = "1.2.0"
__author__ = "AI Assistant"
__description__ = "Color palette generator nodes for ComfyUI"
