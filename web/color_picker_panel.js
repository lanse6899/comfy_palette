// ComfyUI 交互式颜色选择器节点面板
import { app } from "../../scripts/app.js";

app.registerExtension({
    name: "ColorPickerPanel",

    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "ColorPicker") {

            const onNodeCreated = nodeType.prototype.onNodeCreated;
            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

                this.addColorPickerPanel();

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

                if (this.colorPickerState) {
                    setTimeout(() => this.updateColorPickerPanel?.(), 100);
                }

                return r;
            };

            const onWidgetChanged = nodeType.prototype.onWidgetChanged;
            nodeType.prototype.onWidgetChanged = function(name, value, old_value, widget) {
                const r = onWidgetChanged ? onWidgetChanged.apply(this, arguments) : undefined;

                if (this.colorPickerState && (name === "color_count" || name === "saved_palettes" || name === "current_colors")) {
                    this.updateColorPickerPanel?.();
                }

                return r;
            };
        }
    }
});

Object.assign(LGraphNode.prototype, {

    addColorPickerPanel() {
        // 创建所有DOM元素并保存到临时对象
        const elements = {};

        // 主容器
        const container = document.createElement("div");
        container.style.cssText = `
            width: 100%;
            min-height: 320px;
            border: 2px solid #555;
            border-radius: 6px;
            background: #1a1a1a;
            margin: 5px 0;
            display: flex;
            flex-direction: column;
            box-sizing: border-box;
            overflow: hidden;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        `;
        elements.container = container;

        // 颜色选择器区域
        const pickerArea = document.createElement("div");
        pickerArea.style.cssText = `
            padding: 10px;
            border-bottom: 1px solid #444;
        `;
        elements.pickerArea = pickerArea;

        // 颜色选择区域
        const colorArea = document.createElement("div");
        colorArea.style.cssText = `
            position: relative;
            width: 100%;
            height: 120px;
            border-radius: 6px;
            overflow: hidden;
            cursor: crosshair;
            margin-bottom: 8px;
        `;

        const colorAreaBg = document.createElement("div");
        colorAreaBg.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(to right, #fff, transparent),
                        linear-gradient(to bottom, transparent, #000);
        `;

        const colorAreaCursor = document.createElement("div");
        colorAreaCursor.style.cssText = `
            position: absolute;
            width: 14px;
            height: 14px;
            border: 2px solid white;
            border-radius: 50%;
            box-shadow: 0 0 3px rgba(0,0,0,0.5), inset 0 0 2px rgba(0,0,0,0.3);
            transform: translate(-50%, -50%);
            pointer-events: none;
        `;

        colorArea.appendChild(colorAreaBg);
        colorArea.appendChild(colorAreaCursor);
        elements.colorArea = colorArea;
        elements.colorAreaBg = colorAreaBg;
        elements.colorAreaCursor = colorAreaCursor;

        // 色相滑块
        const hueSliderWrapper = document.createElement("div");
        hueSliderWrapper.style.cssText = `
            width: 100%;
            height: 16px;
            border-radius: 4px;
            overflow: hidden;
            cursor: pointer;
            position: relative;
        `;

        const hueSlider = document.createElement("div");
        hueSlider.style.cssText = `
            width: 100%;
            height: 100%;
            background: linear-gradient(to right,
                #ff0000 0%, #ffff00 17%, #00ff00 33%,
                #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%
            );
        `;

        const hueCursor = document.createElement("div");
        hueCursor.style.cssText = `
            position: absolute;
            top: 0;
            width: 8px;
            height: 100%;
            background: white;
            border: 1px solid #333;
            border-radius: 2px;
            transform: translateX(-50%);
            pointer-events: none;
            box-shadow: 0 1px 3px rgba(0,0,0,0.3);
        `;

        hueSliderWrapper.appendChild(hueSlider);
        hueSliderWrapper.appendChild(hueCursor);
        elements.hueSliderWrapper = hueSliderWrapper;
        elements.hueCursor = hueCursor;

        pickerArea.appendChild(colorArea);
        pickerArea.appendChild(hueSliderWrapper);

        // 当前颜色预览
        const currentPreview = document.createElement("div");
        currentPreview.style.cssText = `
            display: flex;
            align-items: center;
            gap: 8px;
            margin-top: 8px;
            padding: 6px;
            background: #2a2a2a;
            border-radius: 6px;
        `;

        const currentColorPreview = document.createElement("div");
        currentColorPreview.style.cssText = `
            width: 32px;
            height: 32px;
            border-radius: 4px;
            border: 2px solid #555;
        `;

        const currentColorHex = document.createElement("div");
        currentColorHex.style.cssText = `
            font-size: 12px;
            color: #aaa;
            font-family: monospace;
        `;

        currentPreview.appendChild(currentColorPreview);
        currentPreview.appendChild(currentColorHex);
        pickerArea.appendChild(currentPreview);
        elements.currentColorPreview = currentColorPreview;
        elements.currentColorHex = currentColorHex;

        // 调色板预览
        const paletteLabel = document.createElement("div");
        paletteLabel.style.cssText = `
            font-size: 11px;
            color: #888;
            margin-bottom: 6px;
            padding: 10px 10px 0 10px;
        `;
        paletteLabel.textContent = "调色板预览";

        const palettePreview = document.createElement("div");
        palettePreview.style.cssText = `
            height: 40px;
            border-radius: 6px;
            overflow: hidden;
            display: flex;
            border: 1px solid #444;
            margin: 0 10px 10px 10px;
        `;
        elements.palettePreview = palettePreview;

        // 底部控制栏
        const controlBar = document.createElement("div");
        controlBar.style.cssText = `
            padding: 8px 10px;
            border-top: 1px solid #444;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            background: #2a2a2a;
        `;

        const colorCountControl = document.createElement("div");
        colorCountControl.style.cssText = `
            display: flex;
            align-items: center;
            gap: 4px;
        `;

        const colorCountMinus = document.createElement("button");
        colorCountMinus.style.cssText = `
            width: 24px;
            height: 24px;
            background: #3a3a3a;
            border: 1px solid #555;
            border-radius: 4px;
            color: #fff;
            font-size: 14px;
            cursor: pointer;
        `;
        colorCountMinus.textContent = "-";

        const colorCountValue = document.createElement("span");
        colorCountValue.style.cssText = `
            width: 24px;
            text-align: center;
            font-size: 12px;
            color: #fff;
        `;
        colorCountValue.textContent = "4";

        const colorCountPlus = document.createElement("button");
        colorCountPlus.style.cssText = `
            width: 24px;
            height: 24px;
            background: #3a3a3a;
            border: 1px solid #555;
            border-radius: 4px;
            color: #fff;
            font-size: 14px;
            cursor: pointer;
        `;
        colorCountPlus.textContent = "+";

        colorCountControl.appendChild(colorCountMinus);
        colorCountControl.appendChild(colorCountValue);
        colorCountControl.appendChild(colorCountPlus);
        elements.colorCountMinus = colorCountMinus;
        elements.colorCountValue = colorCountValue;
        elements.colorCountPlus = colorCountPlus;

        const addPaletteBtn = document.createElement("button");
        addPaletteBtn.style.cssText = `
            padding: 6px 12px;
            background: #6366f1;
            border: none;
            border-radius: 4px;
            color: white;
            font-size: 11px;
            cursor: pointer;
        `;
        addPaletteBtn.textContent = "添加到色卡";
        elements.addPaletteBtn = addPaletteBtn;

        controlBar.appendChild(colorCountControl);
        controlBar.appendChild(addPaletteBtn);

        // 已保存色卡区域
        const savedPalettesArea = document.createElement("div");
        savedPalettesArea.style.cssText = `
            padding: 10px;
            border-top: 1px solid #444;
            max-height: 150px;
            overflow-y: auto;
        `;

        const savedLabel = document.createElement("div");
        savedLabel.style.cssText = `
            font-size: 11px;
            color: #888;
            margin-bottom: 6px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        `;
        savedLabel.innerHTML = `<span>已保存色卡</span><span id="savedCount" style="color: #6366f1;">0</span>`;

        const savedPalettesList = document.createElement("div");
        savedPalettesList.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 6px;
        `;

        savedPalettesArea.appendChild(savedLabel);
        savedPalettesArea.appendChild(savedPalettesList);
        elements.savedPalettesList = savedPalettesList;

        // 组装容器
        container.appendChild(pickerArea);
        container.appendChild(paletteLabel);
        container.appendChild(palettePreview);
        container.appendChild(controlBar);
        container.appendChild(savedPalettesArea);

        const widget = this.addDOMWidget("color_picker_panel", "div", container);

        // 初始化状态 - 使用elements对象
        this.colorPickerState = {
            ...elements,
            savedPalettes: [],
            colors: [],
            colorCount: 4,
            activeColorIndex: 0,
            currentHue: 0,
            currentSat: 100,
            currentLight: 50,
            isDraggingColor: false,
            isDraggingHue: false,
            eventsBound: false
        };

        // 绑定事件
        this.setupColorPickerEvents();

        // 初始化
        this.initColors();
        this.updateColorPickerUI();
        this.renderPalettePreview();
        this.renderSavedPalettes();
    },

    setupColorPickerEvents() {
        const state = this.colorPickerState;
        if (!state) return;

        // 防止重复绑定
        if (state.eventsBound) return;
        state.eventsBound = true;

        const self = this;

        // 颜色数量控制按钮事件 - 需要优先绑定
        if (state.colorCountMinus) {
            state.colorCountMinus.addEventListener('click', () => {
                if (state.colorCount > 1) {
                    state.colorCount--;
                    self.initColors();
                    self.updateColorPickerPanel();
                    self.updateColorCountWidget();
                }
            });
        }

        if (state.colorCountPlus) {
            state.colorCountPlus.addEventListener('click', () => {
                if (state.colorCount < 10) {
                    state.colorCount++;
                    self.initColors();
                    self.updateColorPickerPanel();
                    self.updateColorCountWidget();
                }
            });
        }

        // 添加到色卡按钮
        if (state.addPaletteBtn) {
            state.addPaletteBtn.addEventListener('click', () => {
                self.addPaletteToSaved();
            });
        }

        // 如果颜色区域或色相滑块不存在，直接返回
        if (!state.colorArea || !state.hueSliderWrapper) return;

        // 颜色区域拖拽
        state.colorArea.addEventListener('mousedown', (e) => {
            state.isDraggingColor = true;
            self.updateColorFromArea(e);
        });

        document.addEventListener('mousemove', (e) => {
            if (state.isDraggingColor) self.updateColorFromArea(e);
        });

        document.addEventListener('mouseup', () => {
            state.isDraggingColor = false;
        });

        // 色相滑块拖拽
        state.hueSliderWrapper.addEventListener('mousedown', (e) => {
            state.isDraggingHue = true;
            self.updateHueFromSlider(e);
        });

        document.addEventListener('mousemove', (e) => {
            if (state.isDraggingHue) self.updateHueFromSlider(e);
        });

        document.addEventListener('mouseup', () => {
            state.isDraggingHue = false;
        });
    },

    initColors() {
        const state = this.colorPickerState;
        state.colors = [];
        for (let i = 0; i < state.colorCount; i++) {
            const h = Math.floor((360 / state.colorCount) * i);
            state.colors.push(this.hslToHex(h, 100, 50));
        }
        if (state.activeColorIndex >= state.colorCount) {
            state.activeColorIndex = state.colorCount - 1;
        }
        if (state.activeColorIndex < 0) state.activeColorIndex = 0;
    },

    updateColorFromArea(e) {
        const state = this.colorPickerState;
        if (!state || !state.colorArea) return;

        const rect = state.colorArea.getBoundingClientRect();

        let x = (e.clientX - rect.left) / rect.width;
        let y = (e.clientY - rect.top) / rect.height;

        x = Math.max(0, Math.min(1, x));
        y = Math.max(0, Math.min(1, y));

        state.currentSat = x * 100;
        state.currentLight = 100 - 50 * (x + y);

        if (state.colors[state.activeColorIndex]) {
            state.colors[state.activeColorIndex] = this.hslToHex(
                state.currentHue, state.currentSat, state.currentLight
            );
        }

        this.updateColorPickerUI();
        this.renderPalettePreview();
        this.updateCurrentColorsWidget();
    },

    updateHueFromSlider(e) {
        const state = this.colorPickerState;
        if (!state || !state.hueSliderWrapper) return;

        const rect = state.hueSliderWrapper.getBoundingClientRect();

        let x = (e.clientX - rect.left) / rect.width;
        x = Math.max(0, Math.min(1, x));
        state.currentHue = x * 360;

        if (state.colors[state.activeColorIndex]) {
            state.colors[state.activeColorIndex] = this.hslToHex(
                state.currentHue, state.currentSat, state.currentLight
            );
        }

        this.updateColorPickerUI();
        this.renderPalettePreview();
    },

    updateColorPickerUI() {
        const state = this.colorPickerState;
        if (!state || !state.colorAreaBg || !state.colorAreaCursor || !state.hueCursor) return;

        // 更新背景色
        state.colorAreaBg.style.background = `
            linear-gradient(to right, #fff, transparent),
            linear-gradient(to bottom, transparent, ${this.hslToHex(state.currentHue, 100, 50)})
        `;

        // 更新颜色区域光标
        const x = Math.max(0, Math.min(100, state.currentSat));
        const yPercent = 200 * (1 - state.currentLight / 100) - state.currentSat;
        const y = Math.max(0, Math.min(100, yPercent));

        state.colorAreaCursor.style.left = x + '%';
        state.colorAreaCursor.style.top = y + '%';

        // 更新色相光标
        const huePercent = (state.currentHue / 360) * 100;
        state.hueCursor.style.left = huePercent + '%';

        // 更新当前颜色预览
        const currentColor = state.colors[state.activeColorIndex] || '#FF0000';
        if (state.currentColorPreview) {
            state.currentColorPreview.style.background = currentColor;
        }
        if (state.currentColorHex) {
            state.currentColorHex.textContent = currentColor;
        }
    },

    renderPalettePreview() {
        const state = this.colorPickerState;
        if (!state || !state.palettePreview) return;

        state.palettePreview.innerHTML = '';

        state.colors.forEach((color, index) => {
            const colorStrip = document.createElement("div");
            colorStrip.style.cssText = `
                position: relative;
                flex: 1;
                background: ${color};
                cursor: pointer;
                border: ${index === state.activeColorIndex ? '2px solid #6366f1' : '1px solid #444'};
                transition: all 0.15s;
                min-width: 30px;
            `;

            // 删除按钮（只显示在当前选中的颜色上）
            if (index === state.activeColorIndex && state.colors.length > 1) {
                const deleteBtn = document.createElement("button");
                deleteBtn.style.cssText = `
                    position: absolute;
                    top: -6px;
                    right: -6px;
                    width: 18px;
                    height: 18px;
                    background: #ff4757;
                    border: none;
                    border-radius: 50%;
                    color: white;
                    font-size: 12px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10;
                `;
                deleteBtn.textContent = "×";
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    state.colors.splice(index, 1);
                    if (state.activeColorIndex >= state.colors.length) {
                        state.activeColorIndex = state.colors.length - 1;
                    }
                    if (state.activeColorIndex < 0) state.activeColorIndex = 0;
                    // 更新当前颜色状态
                    if (state.colors[state.activeColorIndex]) {
                        const hsl = this.hexToHsl(state.colors[state.activeColorIndex]);
                        state.currentHue = hsl.h;
                        state.currentSat = hsl.s;
                        state.currentLight = hsl.l;
                    }
                    this.updateColorPickerUI();
                    this.renderPalettePreview();
                    this.updateCurrentColorsWidget();
                    this.updateColorCountWidget();
                    this.showToast("已删除颜色");
                });
                colorStrip.appendChild(deleteBtn);
            }

            colorStrip.addEventListener('click', () => {
                state.activeColorIndex = index;
                const hsl = this.hexToHsl(color);
                state.currentHue = hsl.h;
                state.currentSat = hsl.s;
                state.currentLight = hsl.l;
                this.updateColorPickerUI();
                this.renderPalettePreview();
                this.updateCurrentColorsWidget();
            });

            state.palettePreview.appendChild(colorStrip);
        });

        // 添加颜色按钮（最多10个）
        if (state.colors.length < 10) {
            const addBtn = document.createElement("div");
            addBtn.style.cssText = `
                flex: 1;
                min-width: 30px;
                border: 2px dashed #666;
                border-radius: 4px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #888;
                font-size: 20px;
                transition: all 0.15s;
            `;
            addBtn.textContent = "+";
            addBtn.addEventListener('click', () => {
                // 在末尾添加新颜色
                const newHue = (state.currentHue + 30) % 360;
                const newColor = this.hslToHex(newHue, 100, 50);
                state.colors.push(newColor);
                state.activeColorIndex = state.colors.length - 1;
                state.currentHue = newHue;
                state.currentSat = 100;
                state.currentLight = 50;
                this.updateColorPickerUI();
                this.renderPalettePreview();
                this.updateCurrentColorsWidget();
                this.updateColorCountWidget();
                this.showToast("已添加颜色");
            });
            state.palettePreview.appendChild(addBtn);
        }
    },

    updateColorPickerPanel() {
        const state = this.colorPickerState;
        if (!state || !state.colorCountValue) return;

        // 获取widget值
        const colorCountWidget = this.widgets?.find(w => w.name === "color_count");
        const currentColorsWidget = this.widgets?.find(w => w.name === "current_colors");
        const savedPalettesWidget = this.widgets?.find(w => w.name === "saved_palettes");

        const colorCount = colorCountWidget?.value || 4;
        state.colorCount = colorCount;

        // 更新颜色数量显示
        state.colorCountValue.textContent = state.colorCount;

        // 优先使用当前选择的颜色
        if (currentColorsWidget?.value) {
            try {
                const colors = JSON.parse(currentColorsWidget.value);
                if (Array.isArray(colors) && colors.length > 0) {
                    state.colors = colors;
                }
            } catch (e) {}
        }

        // 初始化颜色
        if (state.colors.length !== state.colorCount) {
            this.initColors();
        }

        // 更新UI
        this.updateColorPickerUI();
        this.renderPalettePreview();
        this.renderSavedPalettes();

        // 保存到widget
        this.updateSavedPalettesWidget();
    },

    updateColorCountWidget() {
        const colorCountWidget = this.widgets?.find(w => w.name === "color_count");
        if (colorCountWidget) {
            colorCountWidget.value = this.colorPickerState.colorCount;
        }

        if (this.onInputsChange) {
            this.onInputsChange();
        }
    },

    addPaletteToSaved() {
        const state = this.colorPickerState;
        const palette = {
            id: Date.now(),
            colors: [...state.colors]
        };

        state.savedPalettes.unshift(palette);
        this.renderSavedPalettes();
        this.updateSavedPalettesWidget();

        this.showToast("已添加到色卡");
    },

    renderSavedPalettes() {
        const state = this.colorPickerState;
        if (!state || !state.savedPalettesList) return;

        state.savedPalettesList.innerHTML = '';

        const countSpan = state.savedPalettesList.parentElement?.querySelector('#savedCount');
        if (countSpan) {
            countSpan.textContent = state.savedPalettes.length;
        }

        if (state.savedPalettes.length === 0) {
            state.savedPalettesList.innerHTML = `
                <div style="color: #666; font-size: 11px; text-align: center; padding: 10px;">
                    暂无保存的配色
                </div>
            `;
            return;
        }

        state.savedPalettes.forEach((palette, index) => {
            const item = document.createElement("div");
            item.style.cssText = `
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 6px;
                background: #2a2a2a;
                border-radius: 6px;
                cursor: pointer;
                transition: all 0.2s;
            `;

            const preview = document.createElement("div");
            preview.style.cssText = `
                display: flex;
                flex: 1;
                height: 24px;
                border-radius: 4px;
                overflow: hidden;
            `;

            palette.colors.forEach(color => {
                const strip = document.createElement("div");
                strip.style.cssText = `
                    flex: 1;
                    background: ${color};
                `;
                preview.appendChild(strip);
            });

            const colorText = document.createElement("div");
            colorText.style.cssText = `
                font-size: 10px;
                color: #888;
                font-family: monospace;
            `;
            colorText.textContent = palette.colors.join(', ');

            const deleteBtn = document.createElement("button");
            deleteBtn.style.cssText = `
                width: 20px;
                height: 20px;
                background: transparent;
                border: none;
                color: #666;
                cursor: pointer;
                font-size: 12px;
            `;
            deleteBtn.textContent = "×";
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                state.savedPalettes.splice(index, 1);
                this.renderSavedPalettes();
                this.updateSavedPalettesWidget();
                this.showToast("已删除");
            });

            item.appendChild(preview);
            item.appendChild(colorText);
            item.appendChild(deleteBtn);

            // 点击加载此配色
            item.addEventListener('click', () => {
                if (palette.colors.length > 0) {
                    state.colors = [...palette.colors];
                    state.activeColorIndex = 0;
                    const hsl = this.hexToHsl(state.colors[0]);
                    state.currentHue = hsl.h;
                    state.currentSat = hsl.s;
                    state.currentLight = hsl.l;
                    this.updateColorPickerUI();
                    this.renderPalettePreview();
                    this.updateCurrentColorsWidget();
                    this.showToast("已加载此配色");
                }
            });

            state.savedPalettesList.appendChild(item);
        });
    },

    updateSavedPalettesWidget() {
        const state = this.colorPickerState;
        const savedPalettesWidget = this.widgets?.find(w => w.name === "saved_palettes");

        if (savedPalettesWidget) {
            const data = JSON.stringify(state.savedPalettes);
            savedPalettesWidget.value = data;
        }

        // 同时更新当前颜色
        this.updateCurrentColorsWidget();
    },

    updateCurrentColorsWidget() {
        const state = this.colorPickerState;
        const currentColorsWidget = this.widgets?.find(w => w.name === "current_colors");

        if (currentColorsWidget) {
            currentColorsWidget.value = JSON.stringify(state.colors);
        }

        // 触发节点执行
        if (this.onInputsChange) {
            this.onInputsChange();
        }
    },

    hexToHsl(hex) {
        let r = parseInt(hex.slice(1, 3), 16) / 255;
        let g = parseInt(hex.slice(3, 5), 16) / 255;
        let b = parseInt(hex.slice(5, 7), 16) / 255;

        let max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0;
        } else {
            let d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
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
            let q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            let p = 2 * l - q;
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
        `;
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 1500);
    }
});
