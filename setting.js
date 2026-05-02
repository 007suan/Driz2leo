/**
 * ==========================================================
 * 设置 App 专属逻辑 (终极防丢 + 聊天同步版)
 * ==========================================================
 */

// 🌟 1. 全局初始化
window.apiConfig = { 
    main: { 
        host: localStorage.getItem('api_host') || '', 
        key: localStorage.getItem('api-main-key') || '', 
        model: localStorage.getItem('api_model') || 'gpt-4o-mini' 
    }, 
    temperature: parseFloat(localStorage.getItem('api_temp') || '1.0') 
};

// 从记忆里读取预设列表
try {
    const savedPresets = localStorage.getItem('Wx_Api_Presets');
    window.apiPresets = savedPresets ? JSON.parse(savedPresets) : [];
} catch(e) {
    window.apiPresets = [];
}

// 🎀 2. 独立的设置页温馨弹窗引擎 (已全部升级为绝美 ins-global-modal ✿)
window.showSystemAlert = function(msg, type = 'normal') {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play(type === 'success' ? 'send' : 'receive'); 
    
    const modal = document.getElementById('ins-global-modal');
    if (!modal) return alert(msg);
    
    document.getElementById('ins-modal-title').innerText = type === 'success' ? 'Success ✿' : 'Notice';
    document.getElementById('ins-modal-desc').innerText = msg;
    
    // Alert 模式：不需要输入框和取消按钮
    const input = document.getElementById('ins-modal-input');
    if(input) input.style.display = 'none';
    const cancelBtn = document.getElementById('ins-modal-cancel');
    if(cancelBtn) cancelBtn.style.display = 'none';
    
    const confirmBtn = document.getElementById('ins-modal-confirm');
    confirmBtn.innerText = '知道了';
    confirmBtn.onclick = () => {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        modal.classList.remove('active');
    };
    
    modal.classList.add('active');
};

window.showPromptDialog = function(title, desc, callback) {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('receive'); 
    
    const modal = document.getElementById('ins-global-modal');
    if (!modal) return;
    
    document.getElementById('ins-modal-title').innerText = title;
    document.getElementById('ins-modal-desc').innerText = desc;
    
    // Prompt 模式：需要输入框和取消按钮
    const input = document.getElementById('ins-modal-input');
    if (input) {
        input.style.display = 'block';
        input.value = '';
        input.placeholder = "起个好听的名字...";
    }
    
    const cancelBtn = document.getElementById('ins-modal-cancel');
    if(cancelBtn) {
        cancelBtn.style.display = 'block';
        cancelBtn.innerText = '取消';
        cancelBtn.onclick = () => {
            if(typeof SoundEngine !== 'undefined') SoundEngine.play('back');
            modal.classList.remove('active');
        };
    }
    
    const confirmBtn = document.getElementById('ins-modal-confirm');
    confirmBtn.innerText = '保存';
    confirmBtn.onclick = () => {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click'); 
        if (callback && input) callback(input.value.trim());
        modal.classList.remove('active');
    };
    
    modal.classList.add('active');
};

window.showSettingConfirm = function(msg, callback) {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('receive'); 
    
    const modal = document.getElementById('ins-global-modal');
    if(!modal) return;
    
    document.getElementById('ins-modal-title').innerText = 'Warning';
    document.getElementById('ins-modal-desc').innerText = msg;
    
    // Confirm 模式：不需要输入框，但需要取消和确认按钮
    const input = document.getElementById('ins-modal-input');
    if(input) input.style.display = 'none';
    
    const cancelBtn = document.getElementById('ins-modal-cancel');
    if(cancelBtn) {
        cancelBtn.style.display = 'block';
        cancelBtn.innerText = '取消';
        cancelBtn.onclick = () => {
            if(typeof SoundEngine !== 'undefined') SoundEngine.play('back');
            modal.classList.remove('active');
        };
    }
    
    const confirmBtn = document.getElementById('ins-modal-confirm');
    confirmBtn.innerText = '确认';
    confirmBtn.onclick = () => {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click'); 
        if(callback) callback();
        modal.classList.remove('active');
    };
    
    modal.classList.add('active');
};

// 占位函数：防止其他地方意外调用旧版的关闭代码导致报错
window.closeSettingAlert = function() {};
window.closeSettingPrompt = function() {};
window.closeSettingConfirm = function() {};

// ==========================================================
// 系统初始化与基础开关
// ==========================================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. 开关震动反馈
    const switches = document.querySelectorAll('.ios-switch input');
    switches.forEach(sw => {
        sw.addEventListener('change', () => { if(navigator.vibrate) navigator.vibrate(50); });
    });

    // 2. 刷新设置主界面的状态
    window.updateApiStatusText();
    window.renderPresetDropdown();

    // 3. 延迟加载编辑功能
    setTimeout(() => {
        // 恢复白字开关状态
        const isWhiteText = localStorage.getItem('kr_app_text_white') === 'true';
        const textSwitch = document.getElementById('app-text-color-switch');
        if(textSwitch) textSwitch.checked = isWhiteText;
        applyAppTextColor(isWhiteText);
        if(typeof setupImageUploads === 'function') setupImageUploads();
        if(typeof setupTextEditing === 'function') setupTextEditing();
    }, 500);
});

window.toggleStatusBar = function() {
    const switchEl = document.getElementById('switch_statusbar');
    const bar = document.getElementById('global_status_bar');
    if (switchEl && bar) bar.style.display = switchEl.checked ? 'flex' : 'none';
};

window.toggleHomeBar = function() {
    const switchEl = document.getElementById('switch_homebar');
    const bars = document.querySelectorAll('.home-bar');
    bars.forEach(bar => {
        if (switchEl.checked) {
            // 开启状态：显示细条
            bar.style.opacity = '1';
            bar.style.pointerEvents = 'auto';
            bar.style.height = '5px'; 
            bar.style.bottom = '8px';
        } else {

            bar.style.opacity = '0';
            bar.style.pointerEvents = 'auto'; 
            bar.style.height = '35px'; // 加大隐形触控范围
            bar.style.bottom = '0px';  // 沉底贴边
        }
    });
};

// ==========================================================
// 📄 子页面逻辑
// ==========================================================
window.openSubPage = function(pageId) {
    const page = document.getElementById(pageId);
    if (page) {
        page.classList.add('active');
        if (pageId === 'sub-api-config') window.renderApiUI();
    }
};

window.closeSubPage = function(pageId) {
    const page = document.getElementById(pageId);
    if (page) page.classList.remove('active');
};

// ==========================================================
// 🌟 API 配置核心逻辑 (与 chat.js 绝对同步版)
// ==========================================================

window.renderApiUI = function() {
    // 将最新的内存数据填入输入框
    document.getElementById('api-main-host').value = window.apiConfig.main.host || '';
    document.getElementById('api-main-key').value = window.apiConfig.main.key || '';
    
    const modelSelect = document.getElementById('api-main-model');
    const savedModel = window.apiConfig.main.model;
    
    // 如果下拉框里没有当前模型，手动加一个进去
    if (savedModel && modelSelect && !Array.from(modelSelect.options).some(opt => opt.value === savedModel)) {
        modelSelect.appendChild(new Option(savedModel, savedModel));
    }
    if (modelSelect) modelSelect.value = savedModel || 'gpt-4o-mini';

    const tempInput = document.getElementById('api-temp');
    if (tempInput) tempInput.value = window.apiConfig.temperature;
    const tempDisplay = document.getElementById('temp-display');
    if (tempDisplay) tempDisplay.innerText = window.apiConfig.temperature;
};

window.saveApiConfig = function(shouldExit = false) {
    const host = document.getElementById('api-main-host').value.trim();
    const key = document.getElementById('api-main-key').value.trim();
    const model = document.getElementById('api-main-model').value;
    const temp = parseFloat(document.getElementById('api-temp').value);

    // 1. 更新内存
    window.apiConfig.main = { host, key, model };
    window.apiConfig.temperature = temp;
    localStorage.setItem('api_host', host);
    localStorage.setItem('api-main-key', key);
    localStorage.setItem('api_model', model);
    localStorage.setItem('api_temp', temp.toString());

    // 3. 存一份总包裹备份
    localStorage.setItem('Wx_Api_Config', JSON.stringify(window.apiConfig));

    window.updateApiStatusText();
    window.showSystemAlert('API配置保存成功啦', 'success');
    
    if (shouldExit) window.closeSubPage('sub-api-config');
};

window.updateApiStatusText = function() {
    const statusEl = document.getElementById('api_status_text');
    if(statusEl) {
        // 直接检查独立标签，确保万无一失
        const hasKey = localStorage.getItem('api-main-key');
        statusEl.innerText = hasKey ? '↖(^ω^)↗' : '未配置';
    }
};

window.fetchModels = async function(section) {
    const btn = event.target;
    const originalText = btn.innerText;
    btn.innerText = "Wait...";
    try {
        const host = document.getElementById(`api-${section}-host`).value.trim();
        const key = document.getElementById(`api-${section}-key`).value.trim();
        if (!key) throw new Error("先填一下Key嘛！");
        
        let fetchUrl = `${host.replace(/\/$/, '')}/models`;
        const res = await fetch(fetchUrl, { headers: { 'Authorization': `Bearer ${key}` } });
        const data = await res.json();
        
        let models = data.data ? data.data.map(m => m.id) : [];

        const select = document.getElementById(`api-${section}-model`);
        if(select && models.length > 0) {
            select.innerHTML = ''; 
            models.forEach(m => select.appendChild(new Option(m, m)));
            window.showSystemAlert(`成功啦！找到了 ${models.length} 个模型。`, 'success');
        }
    } catch (e) {
        window.showSystemAlert("拉取失败惹：" + e.message);
    } finally {
        btn.innerText = originalText;
    }
};

// ==========================================================
// 📚 预设管理
// ==========================================================

window.showSavePresetAlert = function() { 
    window.showPromptDialog("Save Preset ", "给这个API配置起个名字吧：", (name) => {
        if (!name) return window.showSystemAlert("名字不能为空哦！");
        const presetData = {
            name: name,
            main: {
                host: document.getElementById('api-main-host').value.trim(),
                key: document.getElementById('api-main-key').value.trim(),
                model: document.getElementById('api-main-model').value
            },
            temperature: parseFloat(document.getElementById('api-temp').value)
        };
        window.apiPresets.push(presetData);
        localStorage.setItem('Wx_Api_Presets', JSON.stringify(window.apiPresets));
        window.renderPresetDropdown();
        document.getElementById('api-preset-select').value = name;
        window.showSystemAlert(`预设 [${name}] 保存成功！`, 'success');
    });
};

window.renderPresetDropdown = function() {
    const select = document.getElementById('api-preset-select');
    if(!select) return;
    select.innerHTML = '<option value="">-- 选择预设 --</option>';
    window.apiPresets.forEach(p => select.appendChild(new Option(p.name, p.name)));
};

window.loadSelectedPreset = function() {
    const name = document.getElementById('api-preset-select').value;
    const preset = window.apiPresets.find(p => p.name === name);
    if(preset) {
        // 自动填入并保存一次，确保标签更新
        document.getElementById('api-main-host').value = preset.main.host;
        document.getElementById('api-main-key').value = preset.main.key;
        
        // 确保 select 里有这个模型
        const modelSelect = document.getElementById('api-main-model');
        if (!Array.from(modelSelect.options).some(o => o.value === preset.main.model)) {
            modelSelect.appendChild(new Option(preset.main.model, preset.main.model));
        }
        modelSelect.value = preset.main.model;
        
        document.getElementById('api-temp').value = preset.temperature;
        document.getElementById('temp-display').innerText = preset.temperature;
        
        // 关键：加载后执行一次保存逻辑，贴好标签
        window.saveApiConfig(false);
        window.showSystemAlert(`已成功载入预设：${name}`, 'success');
    }
};

// ==========================================================
// 🌸 墙纸与韩系美化专属逻辑 (终极融合完美版)
// ==========================================================

// 1. 全局暂存区
window.tempAppearance = {
    appIcons: {}, 
    appNames: {}, 
    wallpaper: null, 
    blur: null,
    size: null,
    radius: null,
    border: null,
    isWhiteText: null
};

// 皮肤预设初始化 (改为从大仓库读取)
window.wallPresets = [];

let dedicatedIconInput = document.getElementById('setting-dedicated-icon-file');
if (!dedicatedIconInput) {
    dedicatedIconInput = document.createElement('input');
    dedicatedIconInput.id = 'setting-dedicated-icon-file';
    dedicatedIconInput.type = 'file';
    dedicatedIconInput.accept = 'image/*';
    dedicatedIconInput.style.display = 'none';
    document.body.appendChild(dedicatedIconInput);

    dedicatedIconInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && window.currentSettingAppId && window.currentSettingAppEl) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const base64 = event.target.result;
                // 实时预览 + 稳稳地存入暂存区
                window.currentSettingAppEl.style.backgroundImage = `url(${base64})`;
                window.tempAppearance.appIcons[window.currentSettingAppId] = base64;
            };
            reader.readAsDataURL(file);
        }
        dedicatedIconInput.value = '';
    });
}

let dedicatedWallInput = document.getElementById('setting-dedicated-wall-file');
if (!dedicatedWallInput) {
    dedicatedWallInput = document.createElement('input');
    dedicatedWallInput.id = 'setting-dedicated-wall-file';
    dedicatedWallInput.type = 'file';
    dedicatedWallInput.accept = 'image/*';
    dedicatedWallInput.style.display = 'none';
    document.body.appendChild(dedicatedWallInput);

    dedicatedWallInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const base64 = event.target.result;
                document.getElementById('setting-wallpaper-preview').style.backgroundImage = `url(${base64})`;
                const globalBg = document.getElementById('global-wallpaper-bg');
                if(globalBg) globalBg.style.backgroundImage = `url(${base64})`;
                window.tempAppearance.wallpaper = base64; 
            };
            reader.readAsDataURL(file);
        }
        dedicatedWallInput.value = '';
    });
}

// 🌟 核心修复3：动态渲染 App 列表 (精准读取桌面真实数据)
window.renderAppIconSettings = function() {
    const list = document.getElementById('wp-app-icon-list');
    if(!list) return;
    list.innerHTML = '<div style="text-align:center; color:#ccc; font-size:12px; padding:20px;">正在读取桌面数据...</div>';
    
    loadData('desktop_layout', (dLayout) => {
        loadData('dock_layout', (dkLayout) => {
            const appliedMap = {};
            (dLayout || []).forEach(item => { appliedMap[item.id] = { name: item.name, icon: item.icon }; });
            (dkLayout || []).forEach(item => { appliedMap[item.id] = { name: item.name, icon: item.icon }; });

            list.innerHTML = '';
            if(typeof masterAppRegistry !== 'undefined') {
                masterAppRegistry.forEach(app => {
                    // 取值优先级：暂存数据 > 真实数据 > 出厂数据
                    const appliedData = appliedMap[app.id] || {};
                    const currentName = window.tempAppearance.appNames[app.id] !== undefined 
                                        ? window.tempAppearance.appNames[app.id] 
                                        : (appliedData.name || app.name);
                                        
                    const currentIcon = window.tempAppearance.appIcons[app.id] 
                                        ? `url(${window.tempAppearance.appIcons[app.id]})` 
                                        : (appliedData.icon || app.icon);
                    
                    const el = document.createElement('div');
                    el.className = 'wp-app-item';
                    el.innerHTML = `
                        <div class="wp-app-left">
                            <div class="wp-app-label">App icon</div>
                            <div class="wp-app-icon-box wp-exclusive-upload" data-appid="${app.id}" style="background-image: ${currentIcon}; cursor: pointer;">
                                <div class="wp-cam-icon">📷</div>
                            </div>
                        </div>
                        <div class="wp-app-right">
                            <input type="text" class="wp-app-name-input" value="${currentName}" onchange="updateAppName('${app.id}', this.value)">
                            <div class="wp-app-star">${app.id} ☆</div>
                        </div>
                    `;
                    list.appendChild(el);
                });

                // 重新绑定专属的上传事件
                document.querySelectorAll('.wp-exclusive-upload').forEach(box => {
                    box.onclick = function(e) {
                        e.stopPropagation();
                        window.currentSettingAppId = this.getAttribute('data-appid');
                        window.currentSettingAppEl = this;
                        document.getElementById('setting-dedicated-icon-file').click();
                    };
                });
            }
        });
    });
};

// ==========================================================
// 🎀 预设菜单的核心功能：存、读、删
// ==========================================================

// 渲染下拉菜单
window.renderWallPresetDropdown = function() {
    const select = document.getElementById('wall-preset-select');
    if(!select) return;
    select.innerHTML = '<option value="">-- 选择预设 --</option>';
    window.wallPresets.forEach(p => select.appendChild(new Option(p.name, p.name)));
};

// 保存当前桌面全套配置为预设
window.showSaveWallPresetAlert = function() {
    window.showPromptDialog("Save Theme", "给这个美化预设起个好听的名字吧：", (name) => {
        if (!name) return window.showSystemAlert("名字不能为空哦！");
        
        loadData('desktop_layout', (dLayout) => {
            loadData('dock_layout', (dkLayout) => {
                loadData('global_wallpaper', (wall) => {
                    const presetData = {
                        name: name,
                        blur: localStorage.getItem('kr_wall_blur') || 'none',
                        size: localStorage.getItem('kr_icon_size') || '60',
                        radius: localStorage.getItem('kr_icon_radius') || '16',
                        border: localStorage.getItem('kr_icon_border') || 'false',
                        isWhiteText: localStorage.getItem('kr_app_text_white') || 'false',
                        wallpaper: wall || null,
                        desktop: dLayout,
                        dock: dkLayout
                    };
                    
                    const existingIndex = window.wallPresets.findIndex(p => p.name === name);
                    if (existingIndex > -1) window.wallPresets[existingIndex] = presetData;
                    else window.wallPresets.push(presetData);
                    
saveData('Kr_Wall_Presets', window.wallPresets);
                    window.renderWallPresetDropdown();
                    document.getElementById('wall-preset-select').value = name;
                    window.showSystemAlert(`主题预设 [${name}] 保存成功！`, 'success');
                });
            });
        });
    });
};

// 一键载入选中的预设
window.loadSelectedWallPreset = function() {
    const name = document.getElementById('wall-preset-select').value;
    const preset = window.wallPresets.find(p => p.name === name);
    if(preset) {
        localStorage.setItem('kr_wall_blur', preset.blur);
        localStorage.setItem('kr_icon_size', preset.size);
        localStorage.setItem('kr_icon_radius', preset.radius);
        localStorage.setItem('kr_icon_border', preset.border);
        localStorage.setItem('kr_app_text_white', preset.isWhiteText);

        if(preset.wallpaper) {
            saveData('global_wallpaper', preset.wallpaper);
            document.getElementById('phoneScreen').style.backgroundImage = `url(${preset.wallpaper})`;
            document.getElementById('setting-wallpaper-preview').style.backgroundImage = `url(${preset.wallpaper})`;
            const globalBg = document.getElementById('global-wallpaper-bg');
            if(globalBg) globalBg.style.backgroundImage = `url(${preset.wallpaper})`;
        } else {
            localStorage.removeItem('global_wallpaper');
            document.getElementById('phoneScreen').style.backgroundImage = 'none';
            document.getElementById('setting-wallpaper-preview').style.backgroundImage = 'none';
            const globalBg = document.getElementById('global-wallpaper-bg');
            if(globalBg) globalBg.style.backgroundImage = 'none';
        }

        if(preset.desktop) saveData('desktop_layout', preset.desktop);
        if(preset.dock) saveData('dock_layout', preset.dock);

        window.tempAppearance = { appIcons: {}, appNames: {}, wallpaper: null, blur: null, size: null, radius: null, border: null, isWhiteText: null };

        document.getElementById('icon-size-slider').value = preset.size;
        document.getElementById('icon-radius-slider').value = preset.radius;
        const borderSwitch = document.getElementById('icon-border-switch');
        if(borderSwitch) borderSwitch.checked = (preset.border === 'true');
        const textSwitch = document.getElementById('app-text-color-switch');
        if(textSwitch) textSwitch.checked = (preset.isWhiteText === 'true');
        
        applyIconStyle('size', preset.size);
        applyIconStyle('radius', preset.radius);
        applyIconStyle('border', preset.border === 'true');
        applyAppTextColor(preset.isWhiteText === 'true');

        const blurOpt = document.querySelector(`.wp-blur-opt[onclick*="'${preset.blur}'"]`);
        if(blurOpt) setWallBlur(preset.blur, blurOpt);

        renderAppIconSettings();
        if(typeof renderDesktop === 'function') renderDesktop();
        if(typeof renderDock === 'function') renderDock();

        window.showSystemAlert(`已为你一键应用预设：${name} ✨`, 'success');
    }
};

// 删除选中的预设
window.showDeleteWallPresetAlert = function() {
    const name = document.getElementById('wall-preset-select').value;
    if (!name) return window.showSystemAlert('请先在下拉框选择一个预设哦！');
    
    window.showSettingConfirm(`确定要删除主题预设 [${name}] 吗？`, () => {
        window.wallPresets = window.wallPresets.filter(p => p.name !== name);

saveData('Kr_Wall_Presets', window.wallPresets);
        window.renderWallPresetDropdown(); 
        window.showSystemAlert('预设已删除 ', 'success');
    });
};

// ==========================================================
// 🎨 UI 实时调整与拦截逻辑
// ==========================================================

window.updateAppName = function(appId, newName) {
    window.tempAppearance.appNames[appId] = newName;
};

window.applyCustomFont = function(fontData) {
    let styleNode = document.getElementById('dynamic-custom-font');
    if (!styleNode) {
        styleNode = document.createElement('style');
        styleNode.id = 'dynamic-custom-font';
        document.head.appendChild(styleNode);
    }
    
    if (!fontData || fontData === 'reset') {
        styleNode.innerHTML = '';
    } else {
        let fontUrl = fontData;

        if (fontData instanceof Blob || typeof fontData === 'object') {
            fontUrl = URL.createObjectURL(fontData);
        }
        
        styleNode.innerHTML = `
            @font-face {
                font-family: 'KrCustomFont';
                src: url('${fontUrl}');
            }
            body, .phone-screen, .app-name, .edit-text, input, textarea, button, .s-item, .wxc-bubble, .kr-name, .wxc-p-name {
                font-family: 'KrCustomFont', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
            }
        `;
    }
};

window.applyFontSize = function(size) {
    let styleNode = document.getElementById('dynamic-font-size');
    if (!styleNode) {
        styleNode = document.createElement('style');
        styleNode.id = 'dynamic-font-size';
        document.head.appendChild(styleNode);
    }

    styleNode.innerHTML = `
        .wxc-bubble, .edit-text, .imsg-input, .s-item, .app-name, .wxc-sys-msg, .time {
            font-size: ${size}px !important;
        }
    `;
    window.tempAppearance.fontSize = size;
};

window.triggerFontUpload = function() {
    let input = document.getElementById('setting-font-file');
    if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        input.id = 'setting-font-file';
        input.accept = '.ttf,.woff,.woff2,.otf';
        input.style.display = 'none';
        document.body.appendChild(input);
        
        input.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (!file) return;

            if(typeof window.showSystemAlert === 'function') window.showSystemAlert('正在加载字体，请稍候...', 'normal');
            window.tempAppearance.fontData = file;
            window.applyCustomFont(file);
            
            if(typeof window.showSystemAlert === 'function') window.showSystemAlert('字体应用上啦。点击保存生效哦 ！', 'success');
            input.value = ''; 
        });
    }
    input.click();
};

window.resetFont = function() {
    window.tempAppearance.fontData = 'reset';
    window.tempAppearance.fontSize = '14'; // 恢复默认 14px
    window.applyCustomFont('reset');
    window.applyFontSize('14');
    
    const fontSlider = document.getElementById('font-size-slider');
    if (fontSlider) fontSlider.value = '14';
    
    if(typeof window.showSystemAlert === 'function') window.showSystemAlert('字体已恢复默认~ 点击保存生效', 'success');
};

// 重新升级的渐白函数 ✧
window.setWallBlur = function(type, el) {
    document.querySelectorAll('.wp-blur-opt').forEach(opt => opt.classList.remove('active'));
    if(el) el.classList.add('active');
    
    const screen = document.getElementById('phoneScreen');
    const globalBg = document.getElementById('global-wallpaper-bg'); 
    let gradient = 'transparent';
    
    if (type === 'top') {
        gradient = 'linear-gradient(to bottom, rgba(255,255,255,1) 0%, rgba(255,255,255,0.9) 20%, rgba(255,255,255,0.4) 60%, rgba(255,255,255,0.08) 100%)';
    } else if (type === 'bottom') {
        gradient = 'linear-gradient(to top, rgba(255,255,255,1) 0%, rgba(255,255,255,1) 15%, rgba(255,255,255,0.85) 40%, rgba(255,255,255,0.3) 75%, rgba(255,255,255,0.08) 100%)';
    } else if (type === 'both') {
        gradient = 'linear-gradient(to bottom, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.2) 35%, rgba(255,255,255,0.2) 65%, rgba(255,255,255,0.95) 100%)';
    }
    
    if(screen) screen.style.setProperty('--wall-gradient', gradient);
    if(globalBg) globalBg.style.setProperty('--wall-gradient', gradient);
    window.tempAppearance.blur = type;
};

window.applyIconStyle = function(type, value) {
    const root = document.documentElement;
    if (type === 'size') {
        root.style.setProperty('--desk-icon-size', value + 'px');
        window.tempAppearance.size = value;
    }
    if (type === 'radius') {
        root.style.setProperty('--desk-icon-radius', value + 'px');
        window.tempAppearance.radius = value;
    }
    if (type === 'border') {
        const borderValue = value ? '1px solid rgba(0,0,0,0.08)' : 'none';
        root.style.setProperty('--desk-icon-border', borderValue);
        window.tempAppearance.border = value;
    }
};

window.applyAppTextColor = function(isWhite) {
    const root = document.documentElement;
    if (isWhite) {
        root.style.setProperty('--desk-app-text-color', '#ffffff');
        root.style.setProperty('--desk-app-text-shadow', '0 1px 3px rgba(0,0,0,0.4)');
    } else {
        root.style.setProperty('--desk-app-text-color', '#000000');
        root.style.setProperty('--desk-app-text-shadow', 'none');
    }
    window.tempAppearance.isWhiteText = isWhite;
};

window.resetIconStyles = function() {
    const defaultSize = '60';
    const defaultRadius = '16';
    const defaultBorder = false;

    const sizeSlider = document.getElementById('icon-size-slider');
    if(sizeSlider) sizeSlider.value = defaultSize;
    const radiusSlider = document.getElementById('icon-radius-slider');
    if(radiusSlider) radiusSlider.value = defaultRadius;
    const borderSwitch = document.getElementById('icon-border-switch');
    if(borderSwitch) borderSwitch.checked = defaultBorder;

    applyIconStyle('size', defaultSize);
    applyIconStyle('radius', defaultRadius);
    applyIconStyle('border', defaultBorder);

    if(typeof window.showSystemAlert === 'function') {
        window.showSystemAlert('图标样式已恢复默认~ 点击保存生效 ✿', 'success');
    }
};

window.resetWallpaper = function() {
    const globalBg = document.getElementById('global-wallpaper-bg');
    if(globalBg) globalBg.style.backgroundImage = 'none';
    document.getElementById('setting-wallpaper-preview').style.backgroundImage = 'none';
    window.tempAppearance.wallpaper = 'reset';
    if(typeof window.showSystemAlert === 'function') window.showSystemAlert('壁纸已恢复默认底色~ 点击保存生效', 'success');
};

// ==========================================================
// 系统初始加载与事件绑定 (完美合并版)
// ==========================================================
document.addEventListener('DOMContentLoaded', () => {

    setTimeout(() => { 
        loadData('Kr_Wall_Presets', (data) => {
            if (data) window.wallPresets = data;
            if(typeof window.renderWallPresetDropdown === 'function') window.renderWallPresetDropdown(); 
        });
    }, 800);

    const wallPreview = document.getElementById('setting-wallpaper-preview');
    if(wallPreview) {
        wallPreview.classList.remove('upload-img'); // 移除干扰类
        wallPreview.onclick = () => {
            const wallInput = document.getElementById('setting-dedicated-wall-file');
            if(wallInput) wallInput.click();
        };
    }

    // --- ⬇️ 绑定字体相关的点击和输入事件 ⬇️ ---
    const fontBtn = document.querySelector('.wp-local-font');
    if (fontBtn) fontBtn.onclick = window.triggerFontUpload;

    const fontSlider = document.getElementById('font-size-slider');
    if (fontSlider) {
        fontSlider.addEventListener('input', function() {
            window.applyFontSize(this.value);
        });
    }
    
    const fontUrlInput = document.getElementById('global-font-url');
    if (fontUrlInput) {
        fontUrlInput.addEventListener('keydown', function(e) {
            if(e.key === 'Enter') {
                const url = this.value.trim();
                window.tempAppearance.fontData = url;
                window.applyCustomFont(url);
                if(typeof window.showSystemAlert === 'function') window.showSystemAlert('网络字体已暂存，点击保存生效', 'success');
            }
        });
    }
    // --- ⬆️ 绑定结束 ⬆️ ---

    setTimeout(() => {
        const blur = localStorage.getItem('kr_wall_blur') || 'none';
        const size = localStorage.getItem('kr_icon_size') || '60';
        const radius = localStorage.getItem('kr_icon_radius') || '16';
        const border = localStorage.getItem('kr_icon_border') === 'true';
        const isWhiteText = localStorage.getItem('kr_app_text_white') === 'true';
        const savedFontSize = localStorage.getItem('kr_font_size') || '14'; // 读取字号

        const sizeSlider = document.getElementById('icon-size-slider');
        if(sizeSlider) sizeSlider.value = size;
        const radiusSlider = document.getElementById('icon-radius-slider');
        if(radiusSlider) radiusSlider.value = radius;
        const borderSwitch = document.getElementById('icon-border-switch');
        if(borderSwitch) borderSwitch.checked = border;
        
        const textSwitch = document.getElementById('app-text-color-switch');
        if(textSwitch) textSwitch.checked = isWhiteText;

        if (fontSlider) fontSlider.value = savedFontSize;

        applyIconStyle('size', size);
        applyIconStyle('radius', radius);
        applyIconStyle('border', border);
        applyAppTextColor(isWhiteText);
        window.applyFontSize(savedFontSize); // 应用字号
        
        const blurOpt = document.querySelector(`.wp-blur-opt[onclick*="'${blur}'"]`);
        if(blurOpt) setWallBlur(blur, blurOpt);
        
        // 🌟 核心：往暂存器里加入 fontData 和 fontSize
        window.tempAppearance = { appIcons: {}, appNames: {}, wallpaper: null, blur: null, size: null, radius: null, border: null, isWhiteText: null, fontData: null, fontSize: null };
        if(typeof renderAppIconSettings === 'function') renderAppIconSettings();
        
        loadData('global_wallpaper', (data) => {
            const preview = document.getElementById('setting-wallpaper-preview');
            if (preview) {
                preview.style.backgroundImage = data ? `url(${data})` : 'none'; 
            }
        });

        // 🌟 启动时从超级大仓库加载自定义字体
        loadData('global_custom_font', (fontData) => {
            if (fontData) {
                window.applyCustomFont(fontData);
            }
        });

    }, 600);
});

// ==========================================================
// ❌ 取消：一键倒退还原
// ==========================================================
window.cancelWallSettings = function() {
    const origSize = localStorage.getItem('kr_icon_size') || '60';
    const origRadius = localStorage.getItem('kr_icon_radius') || '16';
    const origBorder = localStorage.getItem('kr_icon_border') === 'true';
    const origBlur = localStorage.getItem('kr_wall_blur') || 'none';
    const origWhiteText = localStorage.getItem('kr_app_text_white') === 'true';
    const origFontSize = localStorage.getItem('kr_font_size') || '14'; // 取消时读回字号
    
    const root = document.documentElement;
    root.style.setProperty('--desk-icon-size', origSize + 'px');
    root.style.setProperty('--desk-icon-radius', origRadius + 'px');
    root.style.setProperty('--desk-icon-border', origBorder ? '1px solid rgba(0,0,0,0.08)' : 'none');
    root.style.setProperty('--global-font-size', origFontSize + 'px'); // 还原字号
    
    const sizeSlider = document.getElementById('icon-size-slider');
    if(sizeSlider) sizeSlider.value = origSize;
    const radiusSlider = document.getElementById('icon-radius-slider');
    if(radiusSlider) radiusSlider.value = origRadius;
    const borderSwitch = document.getElementById('icon-border-switch');
    if(borderSwitch) borderSwitch.checked = origBorder;

    const blurOpt = document.querySelector(`.wp-blur-opt[onclick*="'${origBlur}'"]`);
    if(blurOpt) setWallBlur(origBlur, blurOpt);

    const textSwitch = document.getElementById('app-text-color-switch');
    if(textSwitch) textSwitch.checked = origWhiteText;
    applyAppTextColor(origWhiteText);

    const fontSlider = document.getElementById('font-size-slider');
    if(fontSlider) fontSlider.value = origFontSize;

    // 清空暂存器
    window.tempAppearance = { appIcons: {}, appNames: {}, wallpaper: null, blur: null, size: null, radius: null, border: null, isWhiteText: null, fontData: null, fontSize: null };
    if(typeof renderAppIconSettings === 'function') renderAppIconSettings();

    loadData('global_wallpaper', (data) => {
        const img = data ? `url(${data})` : 'none';
        const preview = document.getElementById('setting-wallpaper-preview');
        if(preview) preview.style.backgroundImage = img;
        const globalBg = document.getElementById('global-wallpaper-bg');
        if(globalBg) globalBg.style.backgroundImage = img;
        const phoneScreen = document.getElementById('phoneScreen');
        if(phoneScreen) phoneScreen.style.backgroundImage = img;
    });

    // 还原字体
    loadData('global_custom_font', (fontData) => {
        window.applyCustomFont(fontData || 'reset');
    });

    if(typeof closeSubPage === 'function') closeSubPage('sub-wallpaper');
    if(typeof window.showSystemAlert === 'function') window.showSystemAlert('已取消更改', 'normal');
};

// ==========================================================
// ✅ 保存：终极防丢写入 (不怕库里没数据)
// ==========================================================
window.saveWallSettings = function() {
    if (window.tempAppearance.blur !== null) localStorage.setItem('kr_wall_blur', window.tempAppearance.blur);
    if (window.tempAppearance.size !== null) localStorage.setItem('kr_icon_size', window.tempAppearance.size);
    if (window.tempAppearance.radius !== null) localStorage.setItem('kr_icon_radius', window.tempAppearance.radius);
    if (window.tempAppearance.border !== null) localStorage.setItem('kr_icon_border', window.tempAppearance.border);
    if (window.tempAppearance.isWhiteText !== null) localStorage.setItem('kr_app_text_white', window.tempAppearance.isWhiteText);
    
    // 🌟 保存字号
    if (window.tempAppearance.fontSize !== null) localStorage.setItem('kr_font_size', window.tempAppearance.fontSize);
    
    // 🌟 存储字体文件（用超级大仓库 IndexedDB saveData，安全防爆）
    if (window.tempAppearance.fontData !== null) {
        if (window.tempAppearance.fontData === 'reset') {
            saveData('global_custom_font', null); 
        } else {
            saveData('global_custom_font', window.tempAppearance.fontData);
        }
    }

    if (window.tempAppearance.wallpaper === 'reset') {
        localStorage.removeItem('global_wallpaper');
        const phoneScreen = document.getElementById('phoneScreen');
        if(phoneScreen) phoneScreen.style.backgroundImage = 'none';
    } else if (window.tempAppearance.wallpaper !== null) {
        saveData('global_wallpaper', window.tempAppearance.wallpaper);
        const phoneScreen = document.getElementById('phoneScreen');
        if(phoneScreen) phoneScreen.style.backgroundImage = `url(${window.tempAppearance.wallpaper})`;
    }

    const pendingIcons = { ...window.tempAppearance.appIcons };
    const pendingNames = { ...window.tempAppearance.appNames };
    const hasIconChanges = Object.keys(pendingIcons).length > 0;
    const hasNameChanges = Object.keys(pendingNames).length > 0;

    if (hasIconChanges || hasNameChanges) {
        masterAppRegistry.forEach(app => {
            if (pendingIcons[app.id]) app.icon = `url(${pendingIcons[app.id]})`;
            if (pendingNames[app.id]) app.name = pendingNames[app.id];
        });
        
        loadData('desktop_layout', (layout) => {
            let currentLayout = layout;
            if (!currentLayout || currentLayout.length === 0) {
                currentLayout = JSON.parse(JSON.stringify(defaultDesktopLayout)); 
            }
            
            currentLayout.forEach(item => {
                if(pendingIcons[item.id]) item.icon = `url(${pendingIcons[item.id]})`;
                if(pendingNames[item.id]) item.name = pendingNames[item.id];
            });
            saveData('desktop_layout', currentLayout);
            
            loadData('dock_layout', (dockLayout) => {
                let cDockLayout = dockLayout;
                if (!cDockLayout || cDockLayout.length === 0) {
                    cDockLayout = JSON.parse(JSON.stringify(defaultDockLayout));
                }
                
                cDockLayout.forEach(item => {
                    if(pendingIcons[item.id]) item.icon = `url(${pendingIcons[item.id]})`;
                    if(pendingNames[item.id]) item.name = pendingNames[item.id];
                });
                saveData('dock_layout', cDockLayout);
                
                if(typeof renderDesktop === 'function') renderDesktop(); 
                if(typeof renderDock === 'function') renderDock(); 
            });
        });
    }

    // 彻底清空暂存器 (加上字体的重置)
    window.tempAppearance = { appIcons: {}, appNames: {}, wallpaper: null, blur: null, size: null, radius: null, border: null, isWhiteText: null, fontData: null, fontSize: null };
    
    if(typeof closeSubPage === 'function') closeSubPage('sub-wallpaper');
    if(typeof window.showSystemAlert === 'function') window.showSystemAlert('美化保存成功↖(^ω^)↗', 'success');
};




// ==========================================
// 韩系朋友圈“独立记忆与专属聊天壁纸” (防覆盖终极版)
// ==========================================

window.ChatModule = window.ChatModule || {};

// ================= 核心：独立存储机制 =================

// 1. 获取当前聊天的专属 ID (修改为读取 data 属性)
ChatModule.getCurrentChatId = function() {
    const chatDetail = document.getElementById('wx-chat-detail');
    if (chatDetail && chatDetail.dataset.chatId) {
        return chatDetail.dataset.chatId;
    }
    return 'global_chat'; };

// 2. 读取当前聊天的独立配置
ChatModule.getSettingsForCurrentChat = function() {
    const chatId = ChatModule.getCurrentChatId();
    const data = localStorage.getItem(`kr_chat_settings_${chatId}`);
    return data ? JSON.parse(data) : { limit: '20', blur: 'none' }; // 去掉 wall，因为大图存 IndexedDB
};

// 3. 保存当前聊天的独立配置
ChatModule.saveSettingsForCurrentChat = function(newSettings) {
    const chatId = ChatModule.getCurrentChatId();
    const current = ChatModule.getSettingsForCurrentChat();
    const merged = Object.assign({}, current, newSettings);
    localStorage.setItem(`kr_chat_settings_${chatId}`, JSON.stringify(merged));
};

// ================= 聊天壁纸 IndexedDB 数据库 =================

const WallDB = {
    dbName: 'ChatWallDB',
    storeName: 'wallpapers',
    init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, 1);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    db.createObjectStore(this.storeName);
                }
            };
            request.onsuccess = (e) => resolve(e.target.result);
            request.onerror = (e) => reject(e.target.error);
        });
    },
    async save(key, data) {
        const db = await this.init();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(this.storeName, 'readwrite');
            const store = tx.objectStore(this.storeName);
            const request = store.put(data, key);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },
    async get(key) {
        const db = await this.init();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(this.storeName, 'readonly');
            const store = tx.objectStore(this.storeName);
            const request = store.get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },
    async remove(key) {
        const db = await this.init();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(this.storeName, 'readwrite');
            const store = tx.objectStore(this.storeName);
            const request = store.delete(key);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};

// ================= 壁纸与视觉渲染大管家 =================

// 4. 统一的渲染大管家 (支持异步读取当前聊天的 IndexedDB 壁纸)
ChatModule.applyWallAndBlur = async function() {
    const settings = ChatModule.getSettingsForCurrentChat();
    const chatId = ChatModule.getCurrentChatId();
    const chatDetail = document.getElementById('wx-chat-detail');
    if (!chatDetail) return;

    // 1. 贴上专属壁纸 (从数据库读取专属 ID 的图片)
    try {
        const chatWall = await WallDB.get(`kr_chat_wallpaper_${chatId}`);
        chatDetail.style.backgroundImage = chatWall ? `url(${chatWall})` : 'none';
    } catch (e) {
        console.error('加载壁纸失败', e);
        chatDetail.style.backgroundImage = 'none';
    }

    // 2. 蒙上专属模糊滤镜
    let gradient = 'transparent';
    if (settings.blur === 'top') {
        gradient = 'linear-gradient(to bottom, rgba(255,255,255,1) 0%, rgba(255,255,255,0.85) 15%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0) 100%)';
    } else if (settings.blur === 'bottom') {
        gradient = 'linear-gradient(to top, rgba(255,255,255,1) 0%, rgba(255,255,255,0.85) 15%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0) 100%)';
    } else if (settings.blur === 'both') {
        gradient = 'linear-gradient(to bottom, rgba(255,255,255,1) 0%, rgba(255,255,255,0.8) 15%, rgba(255,255,255,0) 50%, rgba(255,255,255,0.8) 85%, rgba(255,255,255,1) 100%)';
    }
    chatDetail.style.setProperty('--chat-wall-gradient', gradient);
};

// ================= 弹窗交互逻辑 =================

// 5. 打开弹窗 (动态加载专属配置 & 壁纸)
ChatModule.openMemoryPopup = async function() {
    const floatingMenu = document.getElementById('wxc-floating-menu');
    const addBtnIcon = document.querySelector('.imsg-add-btn svg');
    if (floatingMenu) floatingMenu.classList.add('hidden');
    if (addBtnIcon) addBtnIcon.style.transform = 'rotate(10deg)';
    
    const settings = ChatModule.getSettingsForCurrentChat();
    const chatId = ChatModule.getCurrentChatId();
    
    const limitInput = document.getElementById('chat-memory-limit');
    if (limitInput) limitInput.value = settings.limit;
    
    // 异步加载专属壁纸预览图
    const preview = document.getElementById('chat-wallpaper-preview');
    if (preview) {
        const chatWall = await WallDB.get(`kr_chat_wallpaper_${chatId}`);
        preview.style.backgroundImage = chatWall ? `url(${chatWall})` : 'none';
    }
    
    document.querySelectorAll('.chat-blur-opt').forEach(opt => opt.classList.remove('active'));
    const activeBtn = document.querySelector(`.chat-blur-opt[onclick*="'${settings.blur}'"]`);
    if (activeBtn) activeBtn.classList.add('active');

    const popup = document.getElementById('kr-memory-popup');
    if (popup) popup.classList.add('active');
};

ChatModule.closeMemoryPopup = function() {
    const popup = document.getElementById('kr-memory-popup');
    if (popup) popup.classList.remove('active');
};

ChatModule.saveMemorySettings = function() {
    const limitInput = document.getElementById('chat-memory-limit');
    let limitVal = limitInput ? limitInput.value.trim() : '';
    ChatModule.saveSettingsForCurrentChat({ limit: limitVal });
    
    const displayVal = (limitVal === '' || limitVal === '0') ? '无限' : limitVal;
    if (typeof window.showSystemAlert === 'function') {
        window.showSystemAlert(`Ta的专属记忆条数已设为 ${displayVal} 条 ✧`, 'success');
    }
    ChatModule.closeMemoryPopup();
};

ChatModule.setChatWallBlur = function(type, el) {
    document.querySelectorAll('.chat-blur-opt').forEach(opt => opt.classList.remove('active'));
    if (el) el.classList.add('active');
    
    ChatModule.saveSettingsForCurrentChat({ blur: type });
    ChatModule.applyWallAndBlur(); // 立刻刷新
};

// ================= 壁纸上传与重置 =================

// 6. 聊天壁纸恢复默认
ChatModule.resetChatWallpaper = async function() {
    const chatId = ChatModule.getCurrentChatId();
    
    // 从 IndexedDB 中删除专属壁纸
    try {
        await WallDB.remove(`kr_chat_wallpaper_${chatId}`);
    } catch (e) {
        console.error('清除壁纸失败', e);
    }
    
    // 恢复配置并触发重绘
    ChatModule.saveSettingsForCurrentChat({ blur: 'none' });
    
    const preview = document.getElementById('chat-wallpaper-preview');
    if(preview) preview.style.backgroundImage = 'none';

    ChatModule.applyWallAndBlur();

    if(typeof window.showSystemAlert === 'function') {
        window.showSystemAlert('Ta的聊天壁纸已恢复默认', 'success');
    }
};

// 7. 聊天壁纸上传触发与监听
let chatWallInput = document.getElementById('chat-wall-file-input');
if (!chatWallInput) {
    chatWallInput = document.createElement('input');
    chatWallInput.id = 'chat-wall-file-input';
    chatWallInput.type = 'file';
    chatWallInput.accept = 'image/*';
    chatWallInput.style.display = 'none';
    document.body.appendChild(chatWallInput);
    
    chatWallInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = async (event) => {
                const base64 = event.target.result;
                const chatId = ChatModule.getCurrentChatId();
                
                try {
                    // 动态存入专属 key
                    await WallDB.save(`kr_chat_wallpaper_${chatId}`, base64);
                    
                    // 保存成功后立刻调用渲染大管家！
                    ChatModule.applyWallAndBlur();
                    
                    // 弹窗内的预览图也更新
                    const preview = document.getElementById('chat-wallpaper-preview');
                    if(preview) preview.style.backgroundImage = `url(${base64})`;

                } catch (err) {
                    console.error('图片保存到数据库失败', err);
                    if(typeof window.showSystemAlert === 'function') {
                        window.showSystemAlert('图片太大或数据库异常，保存失败', 'danger');
                    }
                }
            };
            reader.readAsDataURL(file);
        }
        chatWallInput.value = '';
    });
}
