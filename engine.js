// ====== engine.js : 🎵 丝滑 UI 音效引擎 & 弹窗引擎 ======

const SoundEngine = {
    ctx: null,
    buffers: {},
    urls: {
        click: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',   
        back: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',    
        send: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',    
        receive: './wechat.mp3' 
    },
    init() {
        const unlock = () => {
            if (!this.ctx) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                this.ctx = new AudioContext();
                this.preloadAll();
            }
            if (this.ctx.state === 'suspended') this.ctx.resume();
            document.removeEventListener('touchstart', unlock);
            document.removeEventListener('click', unlock);
        };
        document.addEventListener('touchstart', unlock, { once: true });
        document.addEventListener('click', unlock, { once: true });
    },

    async preloadAll() {
        for (const [key, url] of Object.entries(this.urls)) {
            try {
                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                this.ctx.decodeAudioData(arrayBuffer, (buffer) => {
                    this.buffers[key] = buffer;
                });
            } catch (e) {
                console.warn("加载音效失败:", key);
            }
        }
    },

    play(type) {
        if (!this.ctx || !this.buffers[type]) return; 
        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[type];
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = 0.95; 
        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        source.start(0);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    SoundEngine.init();
});

// ====== 全局弹窗引擎 ======
window.ShowKrPrompt = function(title, desc, placeholder, callback) {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('receive'); 
    document.getElementById('kr-prompt-title').innerText = title;
    document.getElementById('kr-prompt-desc').innerText = desc;
    const inputEl = document.getElementById('kr-prompt-input');
    inputEl.placeholder = placeholder;
    inputEl.value = '';
    document.getElementById('kr-global-prompt').classList.add('active');

    const confirmBtn = document.getElementById('kr-prompt-confirm');
    confirmBtn.classList.remove('danger');
    confirmBtn.onclick = function() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click'); 
        const val = inputEl.value.trim();
        window.closeKrPrompt();
        if (callback) callback(val);
    };
    const noBtn = document.querySelector('#kr-global-prompt .dc-btn.no');
    if(noBtn) noBtn.onclick = window.closeKrPrompt;
};

window.closeKrPrompt = function() {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('back'); 
    document.getElementById('kr-global-prompt').classList.remove('active');
};

window.pendingDeleteAction = null;

window.ExecutePendingAction = function() {
    if (window.pendingDeleteAction) {
        window.pendingDeleteAction(); 
        window.pendingDeleteAction = null; 
    }
    window.CloseConfirmModal();
};

window.ShowConfirmModal = function(actionCallback, isDanger = false) {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('receive'); 
    window.pendingDeleteAction = actionCallback;
    document.getElementById('delete-confirm-modal').classList.add('active');
    
    const yesBtn = document.getElementById('confirm-delete-btn');
    if (yesBtn) {
        if (isDanger) yesBtn.classList.add('danger');
        else yesBtn.classList.remove('danger');
        
        yesBtn.onclick = function() {
            if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
            window.ExecutePendingAction();
        };
    }
    
    const noBtn = document.querySelector('#delete-confirm-modal .dc-btn.no');
    if(noBtn) {
        noBtn.onclick = function() {
            if(typeof SoundEngine !== 'undefined') SoundEngine.play('back'); 
            window.CloseConfirmModal();
        };
    }
}

window.CloseConfirmModal = function() {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('back');
    window.pendingDeleteAction = null;
    document.getElementById('delete-confirm-modal').classList.remove('active');
}

window.pendingChatDeleteId = null;

window.CloseChatDeleteSheet = function() {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('back'); 
    window.pendingChatDeleteId = null;
    document.getElementById('chat-delete-sheet').classList.remove('active');
};

window.ShowChatDeleteSheet = function(chatId) {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('receive');
    window.pendingChatDeleteId = chatId;
    document.getElementById('chat-delete-sheet').classList.add('active');
    
    const delBtn = document.getElementById('sheet-delete-btn');
    if (delBtn) {
        const newDelBtn = delBtn.cloneNode(true);
        delBtn.parentNode.replaceChild(newDelBtn, delBtn);
        
        newDelBtn.onclick = function() {
            if(typeof SoundEngine !== 'undefined') SoundEngine.play('click'); 
            if (window.pendingChatDeleteId && window.ChatModule) {
                ChatModule.chats = ChatModule.chats.filter(c => c.id !== window.pendingChatDeleteId);
                delete ChatModule.messages[window.pendingChatDeleteId]; 
                ChatModule.renderChats(); 
                ChatModule.saveData();    
            }
            window.CloseChatDeleteSheet();
        };
    }
};


// bottom-menu.js - 独立控制底部菜单的逻辑
document.addEventListener('DOMContentLoaded', () => {
    const addBtn = document.querySelector('.imsg-add-btn');
    const addIcon = addBtn ? addBtn.querySelector('svg') : null;
    const floatingMenu = document.getElementById('wxc-floating-menu');
    const chatArea = document.getElementById('wxc-message-area');

    if (addBtn && floatingMenu) {
        addBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isHidden = floatingMenu.classList.contains('hidden');
            
            if (isHidden) {
                // 打开菜单
                floatingMenu.classList.remove('hidden');
                if(addIcon) addIcon.style.transform = 'rotate(45deg)';
                
                // 把聊天区域顶上去
                if(chatArea) {
                    chatArea.classList.add('menu-open-push');
                    // 稍微延迟一下等动画发生，然后顺滑地把聊天滚到底部，确保最新消息不被遮挡
                    setTimeout(() => {
                        chatArea.scrollTop = chatArea.scrollHeight;
                    }, 50);
                }
            } else {
                // 关闭菜单
                floatingMenu.classList.add('hidden');
                if(addIcon) addIcon.style.transform = 'rotate(10deg)';
                
                // 恢复聊天区域
                if(chatArea) {
                    chatArea.classList.remove('menu-open-push');
                }
            }
        });

        // 点击聊天界面的空白处，自动收起菜单
        if (chatArea) {
            chatArea.addEventListener('click', () => {
                if (!floatingMenu.classList.contains('hidden')) {
                    floatingMenu.classList.add('hidden');
                    if(addIcon) addIcon.style.transform = 'rotate(10deg)';
                    chatArea.classList.remove('menu-open-push');
                }
            });
        }

        // 给每个菜单项加点击事件
        const menuItems = floatingMenu.querySelectorAll('.floating-menu-item');
        menuItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                
                // 点击完自动收起菜单和恢复聊天区域
                floatingMenu.classList.add('hidden');
                if(addIcon) addIcon.style.transform = 'rotate(10deg)';
                if(chatArea) chatArea.classList.remove('menu-open-push');
            });
        });
    }
});