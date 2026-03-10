// ComfyUI 调色板生成器交互面板
import { app } from "../../scripts/app.js";

// 调色板类型中文映射
const PALETTE_TYPE_NAMES = {
    "all": "全部",
    "vibrant": "鲜艳",
    "muted": "柔和",
    "pastel": "粉彩",
    "neon": "霓虹",
    "dark": "深色",
    "light": "浅色",
    "warm": "暖色",
    "cool": "冷色",
    "earth": "大地",
    "autumn": "秋色",
    "spring": "春色",
    "monochrome": "单色",
    "complementary": "互补",
    "split-complementary": "分裂互补",
    "triadic": "三色",
    "tetradic": "四角",
    "analogous": "类似色"
};

const PALETTE_TYPES = Object.keys(PALETTE_TYPE_NAMES);

app.registerExtension({
    name: "PaletteGeneratorPanel",

    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "PaletteGenerator") {

            const onNodeCreated = nodeType.prototype.onNodeCreated;
            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

                this.addPalettePanel();

                setTimeout(() => {
                    if (this.setDirtyCanvas) {
                        this.setDirtyCanvas(true, true);
                    }
                    if (this.graph && this.graph.setDirtyCanvas) {
                        this.graph.setDirtyCanvas(true, true);
                    }
                }, 100);

                return r;
            };

            const onExecuted = nodeType.prototype.onExecuted;
            nodeType.prototype.onExecuted = function(message) {
                const r = onExecuted ? onExecuted.apply(this, arguments) : undefined;

                if (this.updatePanelDisplay) {
                    setTimeout(() => this.updatePanelDisplay(), 100);
                }

                return r;
            };

            const onWidgetChanged = nodeType.prototype.onWidgetChanged;
            nodeType.prototype.onWidgetChanged = function(name, value, old_value, widget) {
                const r = onWidgetChanged ? onWidgetChanged.apply(this, arguments) : undefined;

                if (name === "palette_type" || name === "color_count" || name === "seed") {
                    if (this.updatePanelDisplay) {
                        this.updatePanelDisplay();
                    }
                }

                return r;
            };
        }
    }
});

Object.assign(LGraphNode.prototype, {

    addPalettePanel() {
        // 主容器
        const container = document.createElement("div");
        container.style.cssText = `
            width: 100%;
            min-height: 280px;
            border: 2px solid #555;
            border-radius: 6px;
            background: #1a1a1a;
            margin: 5px 0;
            display: flex;
            flex-direction: column;
            box-sizing: border-box;
            overflow: hidden;
        `;

        // 顶部类型选择栏
        const typeBar = document.createElement("div");
        typeBar.style.cssText = `
            background: #2a2a2a;
            padding: 8px 10px;
            border-bottom: 1px solid #444;
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
            max-height: 200px;
            overflow-y: auto;
        `;

        // 创建类型按钮
        this.typeButtons = [];
        PALETTE_TYPES.forEach(type => {
            const btn = document.createElement("button");
            btn.dataset.type = type;
            btn.style.cssText = `
                padding: 4px 10px;
                background: #3a3a3a;
                border: 1px solid #555;
                border-radius: 4px;
                color: #aaa;
                font-size: 11px;
                cursor: pointer;
                transition: all 0.2s;
                white-space: nowrap;
            `;
            btn.textContent = PALETTE_TYPE_NAMES[type];
            btn.title = type;
            
            btn.addEventListener('click', () => {
                this.selectPaletteType(type);
            });
            
            typeBar.appendChild(btn);
            this.typeButtons.push(btn);
        });

        // 颜色预览区域（显示多个调色板）
        const previewArea = document.createElement("div");
        previewArea.style.cssText = `
            flex: 1;
            display: flex;
            flex-direction: column;
            padding: 10px;
            gap: 8px;
            overflow-y: auto;
            min-height: 120px;
        `;

        // 底部信息栏
        const infoBar = document.createElement("div");
        infoBar.style.cssText = `
            background: #333;
            padding: 6px 12px;
            border-top: 1px solid #444;
            font-size: 11px;
            color: #aaa;
            display: flex;
            justify-content: space-between;
            align-items: center;
        `;
        infoBar.innerHTML = `
            <span id="selectedType">当前: 鲜艳</span>
            <span id="colorCount">颜色数: 4</span>
        `;

        container.appendChild(typeBar);
        container.appendChild(previewArea);
        container.appendChild(infoBar);

        const widget = this.addDOMWidget("palette_panel", "div", container);

        this.palettePanel = {
            container: container,
            typeBar: typeBar,
            previewArea: previewArea,
            infoBar: infoBar,
            typeButtons: this.typeButtons,
            palettes: [],
            selectedIndex: -1,
            selectedColors: ""
        };

        setTimeout(() => this.updatePanelDisplay(), 500);
    },

    selectPaletteType(type) {
        // 更新按钮状态
        this.typeButtons.forEach(btn => {
            if (btn.dataset.type === type) {
                btn.style.background = '#6366f1';
                btn.style.borderColor = '#6366f1';
                btn.style.color = '#fff';
            } else {
                btn.style.background = '#3a3a3a';
                btn.style.borderColor = '#555';
                btn.style.color = '#aaa';
            }
        });

        // 更新widget值（如果是 "all"，使用 "vibrant" 作为默认值）
        const typeWidget = this.widgets?.find(w => w.name === "palette_type");
        if (typeWidget) {
            typeWidget.value = type === "all" ? "vibrant" : type;
        }

        // 保存当前选择的类型（包括 "all"）
        this._selectedType = type;

        // 更新显示
        this.updatePanelDisplay();

        // 触发节点执行
        if (this.onInputsChange) {
            this.onInputsChange();
        }
    },

    updatePanelDisplay() {
        const panel = this.palettePanel;
        if (!panel) return;

        // 使用保存的类型（支持 "all"），否则回退到 widget 值
        const paletteType = this._selectedType || this.widgets?.find(w => w.name === "palette_type")?.value || "vibrant";
        const colorCount = this.widgets?.find(w => w.name === "color_count")?.value || 4;
        const seed = this.widgets?.find(w => w.name === "seed")?.value || 0;

        // 更新信息栏
        const selectedTypeSpan = panel.infoBar.querySelector('#selectedType');
        const countSpan = panel.infoBar.querySelector('#colorCount');
        if (selectedTypeSpan) {
            selectedTypeSpan.textContent = `当前: ${PALETTE_TYPE_NAMES[paletteType] || paletteType}`;
        }
        if (countSpan) countSpan.textContent = `颜色数: ${colorCount}`;

        // 更新类型按钮状态
        panel.typeButtons.forEach(btn => {
            if (btn.dataset.type === paletteType) {
                btn.style.background = '#6366f1';
                btn.style.borderColor = '#6366f1';
                btn.style.color = '#fff';
            } else {
                btn.style.background = '#3a3a3a';
                btn.style.borderColor = '#555';
                btn.style.color = '#aaa';
            }
        });

        // 生成多个调色板预览
        panel.palettes = [];
        panel.previewArea.innerHTML = '';

        // 统一显示10个色卡
        const typesToGenerate = paletteType === "all"
            ? Object.keys(PALETTE_TYPE_NAMES).filter(t => t !== "all")
            : [paletteType];

        for (let i = 0; i < 5; i++) {
            // 从可用类型中循环选择
            const currentType = typesToGenerate[i % typesToGenerate.length];
            const colors = this.generatePreviewColors(currentType, colorCount, seed + i * 1000);
            panel.palettes.push({ colors, seed: seed + i * 1000, type: currentType });
        }

        // 渲染调色板
        panel.palettes.forEach((palette, index) => {
            const paletteCard = document.createElement("div");
            paletteCard.style.cssText = `
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 6px;
                background: ${index === panel.selectedIndex ? 'rgba(99, 102, 241, 0.2)' : 'transparent'};
                border: ${index === panel.selectedIndex ? '1px solid #6366f1' : '1px solid transparent'};
                border-radius: 6px;
                cursor: pointer;
                transition: all 0.2s;
            `;
            paletteCard.className = 'palette-card';
            paletteCard.dataset.index = index;

            // 颜色条
            const colorStrips = document.createElement("div");
            colorStrips.style.cssText = `
                display: flex;
                flex: 1;
                height: 32px;
                border-radius: 4px;
                overflow: hidden;
            `;

            palette.colors.forEach(color => {
                const strip = document.createElement("div");
                strip.style.cssText = `
                    flex: 1;
                    background: ${color};
                `;
                colorStrips.appendChild(strip);
            });

            // 颜色信息容器
            const infoContainer = document.createElement("div");
            infoContainer.style.cssText = `
                display: flex;
                flex-direction: column;
                gap: 2px;
                flex: 1;
                min-width: 0;
            `;

            // 颜色值
            const colorLabel = document.createElement("div");
            colorLabel.style.cssText = `
                font-size: 10px;
                color: #888;
                font-family: monospace;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            `;
            colorLabel.textContent = palette.colors.join(', ');

            infoContainer.appendChild(colorLabel);

            paletteCard.appendChild(colorStrips);
            paletteCard.appendChild(infoContainer);

            // 点击选择
            paletteCard.addEventListener('click', () => {
                this.selectPalette(palette.seed, palette.colors);
            });

            panel.previewArea.appendChild(paletteCard);
        });
    },

    selectPalette(newSeed, colors) {
        const panel = this.palettePanel;
        if (!panel) return;

        // 如果点击的是同一个，取消选择
        if (panel.selectedIndex === panel.palettes.findIndex(p => p.seed === newSeed) && panel.selectedColors) {
            this.clearSelection();
            return;
        }

        // 更新选中状态
        const cards = panel.previewArea.querySelectorAll('[data-index]');
        cards.forEach((card, index) => {
            if (panel.palettes[index].seed === newSeed) {
                card.style.background = 'rgba(99, 102, 241, 0.2)';
                card.style.border = '1px solid #6366f1';
                panel.selectedIndex = index;
            } else {
                card.style.background = 'transparent';
                card.style.border = '1px solid transparent';
            }
        });

        // 保存选中的颜色
        panel.selectedColors = colors.join(",");

        // 更新seed
        const seedWidget = this.widgets?.find(w => w.name === "seed");
        if (seedWidget) {
            seedWidget.value = newSeed;
        }

        // 更新选中的颜色到widget
        const selectedColorsWidget = this.widgets?.find(w => w.name === "selected_colors");
        if (selectedColorsWidget) {
            selectedColorsWidget.value = panel.selectedColors;
        }

        // 触发节点执行
        if (this.onInputsChange) {
            this.onInputsChange();
        }

        // 显示提示
        this.showToast(`已选择此调色板`);
    },

    clearSelection() {
        const panel = this.palettePanel;
        if (!panel) return;

        // 清除选中状态
        panel.selectedIndex = -1;
        panel.selectedColors = "";

        // 更新UI
        const cards = panel.previewArea.querySelectorAll('[data-index]');
        cards.forEach(card => {
            card.style.background = 'transparent';
            card.style.border = '1px solid transparent';
        });

        // 清除widget值
        const selectedColorsWidget = this.widgets?.find(w => w.name === "selected_colors");
        if (selectedColorsWidget) {
            selectedColorsWidget.value = "";
        }

        // 触发节点执行（会重新生成随机颜色）
        if (this.onInputsChange) {
            this.onInputsChange();
        }

        this.showToast("已取消选择");
    },

    generatePreviewColors(paletteType, colorCount, seed) {
        const colors = [];
        const random = this.seededRandom(seed);

        let baseH = random() * 360;
        let baseS = 50 + random() * 50;
        let baseL = 40 + random() * 30;

        for (let i = 0; i < colorCount; i++) {
            let h, s, l;

            switch (paletteType) {
                case "vibrant":
                    h = (baseH + i * 30) % 360;
                    s = 65 + random() * 35;
                    l = 40 + random() * 30;
                    break;
                case "muted":
                    h = (baseH + i * 40) % 360;
                    s = 15 + random() * 30;
                    l = 35 + random() * 35;
                    break;
                case "pastel":
                    h = (baseH + i * 25) % 360;
                    s = 30 + random() * 30;
                    l = 70 + random() * 25;
                    break;
                case "neon":
                    h = (baseH + i * 45) % 360;
                    s = 90 + random() * 10;
                    l = 50 + random() * 15;
                    break;
                case "dark":
                    h = (baseH + i * 30) % 360;
                    s = 35 + random() * 40;
                    l = 10 + random() * 20;
                    break;
                case "light":
                    h = (baseH + i * 40) % 360;
                    s = 35 + random() * 30;
                    l = 70 + random() * 25;
                    break;
                case "warm":
                    h = random() * 60;
                    s = 60 + random() * 40;
                    l = 40 + random() * 35;
                    break;
                case "cool":
                    h = 150 + random() * 120;
                    s = 50 + random() * 40;
                    l = 40 + random() * 40;
                    break;
                case "earth":
                    const earthHues = [20, 30, 35, 40, 45, 50];
                    h = earthHues[Math.floor(random() * earthHues.length)];
                    s = 30 + random() * 40;
                    l = 25 + random() * 35;
                    break;
                case "autumn":
                    h = 15 + random() * 45;
                    s = 50 + random() * 40;
                    l = 35 + random() * 30;
                    break;
                case "spring":
                    h = 60 + random() * 60 + i * 30;
                    s = 40 + random() * 40;
                    l = 55 + random() * 25;
                    break;
                case "monochrome":
                    h = baseH;
                    const step = 60 / (colorCount + 1);
                    l = 30 + (i + 1) * step;
                    s = baseS;
                    break;
                case "complementary":
                    if (i % 2 === 0) {
                        h = (baseH + i * 5) % 360;
                        l = Math.min(100, baseL + i * 10 - 20);
                    } else {
                        h = (baseH + 180) % 360;
                        l = Math.max(0, baseL - i * 5);
                    }
                    s = baseS;
                    break;
                case "split-complementary":
                    const splitHues = [0, 150, 210];
                    h = (baseH + splitHues[i % 3]) % 360;
                    s = 60 + random() * 30;
                    l = 40 + random() * 30;
                    break;
                case "triadic":
                    h = (baseH + (i % 3) * 120) % 360;
                    l = Math.min(100, baseL + i * 5);
                    s = baseS;
                    break;
                case "tetradic":
                    const tetHues = [0, 90, 180, 270];
                    h = (baseH + tetHues[i % 4]) % 360;
                    s = 60 + random() * 30;
                    l = 40 + random() * 30;
                    break;
                case "analogous":
                    h = (baseH + i * 30) % 360;
                    s = 50 + random() * 40;
                    l = 40 + random() * 30;
                    break;
                default:
                    h = (baseH + i * 30) % 360;
                    s = 50 + random() * 40;
                    l = 40 + random() * 30;
            }

            colors.push(this.hslToHex(h, s, l));
        }

        return colors;
    },

    seededRandom(seed) {
        let s = seed;
        return function() {
            s = Math.sin(s * 9999) * 10000;
            return s - Math.floor(s);
        };
    },

    hslToHex(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;

        let r, g, b;
        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }

        const toHex = (x) => {
            const hex = Math.round(x * 255).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };

        return '#' + toHex(r) + toHex(g) + toHex(b).toUpperCase();
    },

    showToast(message) {
        const toast = document.createElement("div");
        toast.style.cssText = `
            position: fixed;
            bottom: 30px;
            left: 50%;
            transform: translateX(-50%);
            background: #6366f1;
            color: white;
            padding: 10px 20px;
            border-radius: 6px;
            font-size: 13px;
            z-index: 10000;
            animation: fadeIn 0.2s;
        `;
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 1500);
    }
});
