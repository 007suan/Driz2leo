// ====== 全局弹窗支持 (已升级为韩系极简风) ======
window.showInsModal = function(title, text, type = 'alert', onConfirm = null, placeholder = "") {
    const overlay = document.getElementById('ins-global-modal');
    if(!overlay) return;
    
    document.getElementById('ins-modal-title').innerText = title;
    document.getElementById('ins-modal-desc').innerText = text;
    
    const inputEl = document.getElementById('ins-modal-input');
    const cancelBtn = document.getElementById('ins-modal-cancel');
    const confirmBtn = document.getElementById('ins-modal-confirm');
    
    // 根据类型显示不同控件
    if (type === 'prompt') {
        inputEl.style.display = 'block';
        inputEl.value = '';
        inputEl.placeholder = placeholder;
    } else {
        inputEl.style.display = 'none';
    }
    
    cancelBtn.style.display = (type === 'alert') ? 'none' : 'block';
    
    cancelBtn.onclick = () => {
        overlay.classList.remove('active');
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('back');
    };
    
    confirmBtn.onclick = () => {
        overlay.classList.remove('active');
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        if(onConfirm) {
            type === 'prompt' ? onConfirm(inputEl.value) : onConfirm();
        }
    };
    
    overlay.classList.add('active');
    if (type === 'prompt') setTimeout(() => inputEl.focus(), 100);
};

// 拦截替换代码中所有旧版弹窗
window.showKrAlert = function(title, text) { 
    window.showInsModal(title, text, 'alert'); 
};
window.ShowConfirmModal = function(callback, isDanger) { 
    window.showInsModal("提示", "确定要执行此操作嘛？", 'confirm', callback); 
};
window.ShowKrPrompt = function(title, desc, placeholder, callback) { 
    window.showInsModal(title, desc, 'prompt', callback, placeholder); 
};

// ====== 全局智能时间格式化 ======
window.formatSmartTime = function(timestamp) {
    if (!timestamp) return '';
    // 兼容旧版的 "14:30" 格式
    if (typeof timestamp === 'string' && !timestamp.includes('-') && timestamp.includes(':')) return timestamp;

    const date = new Date(timestamp);
    if(isNaN(date.getTime())) return timestamp;

    const now = new Date();
    const diffMs = now - date;
    const diffDays = diffMs / (1000 * 60 * 60 * 24);

    const isToday = date.getDate() === now.getDate() && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    const pad = (n) => String(n).padStart(2, '0');
    const hhmm = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

    if (isToday) {
        return hhmm; // 今天之内：直接显示 14:30
    } else if (diffDays < 7) {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        return `${days[date.getDay()]} · ${hhmm}`; // 七天内：星期 + 时间
    } else if (date.getFullYear() === now.getFullYear()) {
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        return `${months[date.getMonth()]} · ${date.getDate()}`; // 一年内：月份 + 日期
    } else {
        return `${date.getFullYear()} yr. ago`; // 大于一年：年份
    }
};
/* ==========================================================================
   微信聊天与联系人核心逻辑
   ========================================================================== */

const ChatModule = {
    contacts: [], 
    chats: [], 
    messages: {}, 
    requests: [], // 新增：信件
    currentEditingId: null, 
    currentChatId: null, 
    currentContactTab: 'char', 
    activeMsgIdx: null,  
    replyingToMsg: null, 
    isMultiSelect: false,     
    selectedMsgs: new Set(),  
    currentMindList: [], 
    currentMindIndex: -1, 
    currentDisplayLimit: 40, // 新增：当前限制显示条数

    // 新增：专属数据库实例
    db: null,

    // 修改为 async 异步初始化
    async init() {
        await this.initDB(); // 必须要等超级大仓库大门打开
        await this.loadData(); // 等待记忆全部读取完毕
        this.renderContacts();
        this.renderChats();
    },

    // ================= 信箱与好友验证专属核心 ================= //
    createRequestRecord(type, contactId, userId, reason, status, rejectReason = '') {
        const req = {
            id: 'req_' + Date.now(),
            type: type, // 'incoming' | 'outgoing'
            contactId: contactId,
            userId: userId,
            reason: reason,
            rejectReason: rejectReason, 
            status: status, 
            time: new Date().toLocaleString('zh-CN', { hour12: false }), 
            timestamp: Date.now() 
        };
        this.requests.unshift(req);
        this.saveData();
        return req.id;
    },

    openMemoryPopup() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        const popup = document.getElementById('kr-memory-popup');
        const limitInput = document.getElementById('chat-memory-limit');
        
        // 打开弹窗时，读取之前保存的条数
        const savedLimit = localStorage.getItem('ai_memory_limit');
        if (limitInput) {
            limitInput.value = savedLimit !== null ? savedLimit : '20';
        }
        
        if (popup) popup.classList.add('active');
        this.closeMsgMenu(); // 关掉悬浮出来的聊天菜单
    },

    closeMemoryPopup() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('back');
        const popup = document.getElementById('kr-memory-popup');
        if (popup) popup.classList.remove('active');
    },

    saveMemorySettings() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        const limitInput = document.getElementById('chat-memory-limit');
        
        if (limitInput) {
            // 保存设置到本地，API 请求时会读取这个值
            localStorage.setItem('ai_memory_limit', limitInput.value);
            
            // 弹窗提示宝宝保存成功
            if (window.showKrAlert) {
                window.showKrAlert("保存成功 ✧", "AI 上下文记忆条数已更新！\n当前设置: " + (limitInput.value || "无限") + " 条");
            }
        }
        this.closeMemoryPopup();
    },

    openMailbox() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        this.renderMailbox();
        document.getElementById('ins-mailbox-overlay').classList.add('active');
    },

    closeMailbox() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('back');
        document.getElementById('ins-mailbox-overlay').classList.remove('active');
    },

    renderMailbox() {
        const list = document.getElementById('im-request-list');
        if (!list) return;
        
        if (this.requests.length === 0) {
            list.innerHTML = `<div style="text-align:center; padding: 50px 0; color:#bbb; font-size:13px; letter-spacing: 1px;">信箱空空如也 ✧</div>`;
            return;
        }

        let grouped = [];
        this.requests.forEach(req => {
            if (grouped.length > 0 && grouped[grouped.length - 1].contactId === req.contactId) {
                grouped[grouped.length - 1].items.push(req);
            } else {
                grouped.push({ contactId: req.contactId, items: [req] });
            }
        });

        // 提取“我”的头像和名字，用于展示我的连线节点
        const myProfile = this.contacts.find(c => c.type === 'user') || {};
        const myName = myProfile.name || '我';
        const myAvatar = myProfile.avatar || 'https://i.postimg.cc/0QKgR8Dt/IMG-5823.jpg';

        list.innerHTML = grouped.map(group => {
            const char = this.contacts.find(c => c.id === group.contactId);
            if (!char) return '';

            const itemsHtml = group.items.map(req => {
                let displayTime = window.formatSmartTime(req.timestamp || req.time);
                let html = '';

                // 智能分配发送者和接收者的头像与名字
                let senderAvatar = req.type === 'incoming' ? char.avatar : myAvatar;
                let senderName = req.type === 'incoming' ? char.name : myName;
                let receiverAvatar = req.type === 'incoming' ? myAvatar : char.avatar;
                let receiverName = req.type === 'incoming' ? myName : char.name;

                let titleText = req.type === 'incoming' ? '发来了好友申请' : '发出了好友申请';

                let hasReplyNode = false;
                let replyNodeHtml = '';
                let statusHtml = '';

                if (req.type === 'incoming') {
                    if (req.status === 'pending') {
                        statusHtml = `
                            <div class="im-thread-actions">
                                <div class="im-btn reject" onclick="ChatModule.handleMailboxAction('${req.id}', false)">拒绝</div>
                                <div class="im-btn accept" onclick="ChatModule.handleMailboxAction('${req.id}', true)">同意</div>
                            </div>`;
                    } else {
                        let color = req.status === 'approved' ? '#34c759' : '#ff3b30';
                        let statusText = req.status === 'approved' ? '已同意' : '已拒绝';
                        
                        // ✨ 如果我拒绝了并附带理由，生成连线的回应节点
                        if (req.status === 'rejected' && req.myRejectReason) {
                            hasReplyNode = true;
                            replyNodeHtml = `
                                <div class="im-thread-row">
                                    <div class="im-thread-col">
                                        <div class="im-thread-avatar" style="background-image: url('${receiverAvatar}');"></div>
                                    </div>
                                    <div class="im-thread-content">
                                        <div class="im-thread-header">
                                            <span class="im-thread-name">${receiverName} <span class="im-thread-sub">我的回复</span></span>
                                        </div>
                                        <div class="im-thread-bubble">"${req.myRejectReason}"</div>
                                        <div class="im-status-text" style="color: ${color};">${statusText}</div>
                                    </div>
                                </div>
                            `;
                        } else {
                            statusHtml = `<div class="im-status-text" style="color: ${color}; margin-top:6px;">${statusText}</div>`;
                        }
                    }
                } else if (req.type === 'outgoing') {
                    if (req.status === 'pending') {
                        statusHtml = `<div class="im-status-text" style="color: #ff9500; margin-top:6px;">等待对方回复...</div>`;
                    } else {
                        let color = req.status === 'approved' ? '#34c759' : '#ff3b30';
                        let statusText = req.status === 'approved' ? '对方已同意' : '对方已拒绝';
                        
                        // ✨ 如果对方拒绝并说了话，生成连线的回应节点
                        if (req.status === 'rejected' && req.rejectReason) {
                            hasReplyNode = true;
                            replyNodeHtml = `
                                <div class="im-thread-row">
                                    <div class="im-thread-col">
                                        <div class="im-thread-avatar" style="background-image: url('${receiverAvatar}');"></div>
                                    </div>
                                    <div class="im-thread-content">
                                        <div class="im-thread-header">
                                            <span class="im-thread-name">${receiverName} <span class="im-thread-sub">对方回复</span></span>
                                        </div>
                                        <div class="im-thread-bubble danger">"${req.rejectReason}"</div>
                                        <div class="im-status-text" style="color: ${color};">${statusText}</div>
                                    </div>
                                </div>
                            `;
                        } else {
                            statusHtml = `<div class="im-status-text" style="color: ${color}; margin-top:6px;">${statusText}</div>`;
                        }
                    }
                }

                const needsLine = hasReplyNode || (req.status === 'pending');

                html += `
                    <div class="im-thread-item">
                        <div class="im-thread-row">
                            <div class="im-thread-col">
                                <div class="im-thread-avatar" style="background-image: url('${senderAvatar}');"></div>
                                ${needsLine ? '<div class="im-thread-line"></div>' : ''}
                            </div>
                            <div class="im-thread-content">
                                <div class="im-thread-header">
                                    <span class="im-thread-name">${senderName} <span class="im-thread-sub">${titleText}</span></span>
                                    <span class="im-thread-time">${displayTime}</span>
                                </div>
                                ${req.reason ? `<div class="im-thread-bubble">"${req.reason}"</div>` : ''}
                                ${statusHtml}
                            </div>
                        </div>
                        ${replyNodeHtml}
                    </div>
                `;
                return html;
            }).join('');

            return `
                <div class="im-group-card">
                    <div class="im-group-head">
                        <div class="im-group-avatar" style="background-image: url('${char.avatar}');"></div>
                        <div class="im-group-name">${char.name}</div>
                    </div>
                    ${itemsHtml}
                </div>
            `;
        }).join('');
    }, // 🌟🌟🌟 救命恩人：就是这个逗号！🌟🌟🌟

    handleMailboxAction(reqId, isApproved) {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        const req = this.requests.find(r => r.id === reqId);
        if(!req) return;
        
        let session = this.chats.find(c => c.contactId === req.contactId && c.userId === req.userId);
        const char = this.contacts.find(c => c.id === req.contactId);
        const user = this.contacts.find(c => c.id === req.userId);
        
        if (isApproved) {
            req.status = 'approved';
            if(session) {
                session.status = 'normal';
                this.appendMessageToChat(session.id, 'system', "已通过验证，现在可以开始聊天了。");

                if (session.context) {
                    this.appendMessageToChat(session.id, 'system', `【前情提要】\n${session.context}`);
                }
            }
            this.saveData();
            this.renderMailbox();
            if (this.currentChatId === session?.id) this.openChat(session.id);
        } else {
            window.showInsModal("拒绝申请", "是否告诉对方拒绝理由？(选填，直接点确认即为高冷拒绝)", "prompt", async (reason) => {
                req.status = 'rejected';
                req.myRejectReason = reason || ''; 
                
                if(session) {
                    session.status = 'rejected';
                    this.appendMessageToChat(session.id, 'system', reason ? `你拒绝了申请，并回复："${reason}"` : "已拒绝该好友申请。");
                }
                this.saveData();
                this.renderMailbox();
                if (this.currentChatId === session?.id) this.openChat(session.id);

                if (reason && char) {
                    try {
                        const contextText = (session ? session.context : '') + `\n【系统提示：用户拒绝了你的好友申请，理由是："${reason}"。请根据你的人设判断：如果你觉得有必要解释并重新申请，请回复你新的申请理由；如果你决定放弃或默不作声，请仅回复 "[SILENT]"】`;
                        
                        const aiReaction = await AiModule.generateFriendRequest(char, user, contextText);
                        
                        if (aiReaction && !aiReaction.includes('[SILENT]')) {
                            setTimeout(() => {
                                if(session) session.status = 'pending_receive';
                                this.createRequestRecord('incoming', char.id, user.id, aiReaction, 'pending');
                                this.saveData();
                                this.appendMessageToChat(session.id, 'them', aiReaction);
                                if(typeof this.showIosNotification === 'function') this.showIosNotification("微信", `"${char.name}" 再次请求添加你为好友`, char.avatar);
                                this.renderMailbox();
                                if (this.currentChatId === session?.id) this.openChat(session.id);
                            }, 3000); 
                        }
                    } catch (error) {
                        console.warn("AI 反应生成失败:", error);
                    }
                }
            }, "输入拒绝理由...");
        }
    },

    initDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('MyPhoneOS_Database', 1);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('dataStore')) {
                    db.createObjectStore('dataStore');
                }
            };
            request.onsuccess = (e) => {
                this.db = e.target.result;
                resolve();
            };
            request.onerror = (e) => {
                console.warn("宝宝，数据库连接失败啦", e.target.error);
                reject(e.target.error);
            };
        });
    },

    // ✨ 新增：专属的异步读取方法
    async loadDataFromDB(key) {
        return new Promise((resolve) => {
            if (!this.db) return resolve(null);
            const tx = this.db.transaction('dataStore', 'readonly');
            const req = tx.objectStore('dataStore').get(key);
            req.onsuccess = () => resolve(req.result); // 如果没有会返回 undefined
            req.onerror = () => resolve(null);
        });
    },

    saveDataToDB(key, value) {
        if (!this.db) return;
        const tx = this.db.transaction('dataStore', 'readwrite');
        tx.objectStore('dataStore').put(value, key);
    },

    async loadData() {
        const savedContacts = await this.loadDataFromDB('ins_contacts');
        const savedChats = await this.loadDataFromDB('ins_chats');
        const savedMessages = await this.loadDataFromDB('ins_messages');
        const savedRequests = await this.loadDataFromDB('ins_requests'); // 新增读取
        
        if (savedContacts) this.contacts = savedContacts;
        if (savedChats) this.chats = savedChats;
        if (savedMessages) this.messages = savedMessages;
        if (savedRequests) this.requests = savedRequests; // 新增赋值

        if (!savedContacts && localStorage.getItem('ins_contacts')) {
            console.log("检测到旧版 localStorage 记忆，正在搬家到超级大仓库...");
            this.contacts = JSON.parse(localStorage.getItem('ins_contacts'));
            this.chats = JSON.parse(localStorage.getItem('ins_chats') || '[]');
            this.messages = JSON.parse(localStorage.getItem('ins_messages') || '{}');
            
            this.saveData();

        }
    },

    saveData() {
        try {
            this.saveDataToDB('ins_contacts', this.contacts);
            this.saveDataToDB('ins_chats', this.chats);
            this.saveDataToDB('ins_messages', this.messages);
            this.saveDataToDB('ins_requests', this.requests); // 新增保存
        } catch (error) { console.warn("保存失败惹...", error); }
    },

    initSwipe() {
        const containers = document.querySelectorAll('.chat-swipe-container');
        let currentlyOpen = null; 

        document.addEventListener('touchstart', (e) => {
            if (currentlyOpen && !currentlyOpen.contains(e.target)) {
                const content = currentlyOpen.querySelector('.chat-item-content');
                if (content) {
                    content.style.transform = `translateX(0)`;
                    currentlyOpen.dataset.swiped = "false";
                    currentlyOpen = null;
                }
            }
        }, { passive: true });

        containers.forEach(container => {
            const content = container.querySelector('.chat-item-content');
            if(!content) return;
            
            let startX = 0, startY = 0;
            let isSwiping = false, isVerticalScroll = false;

            content.addEventListener('touchstart', (e) => {
                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
                content.style.transition = 'none'; 
                isSwiping = true;
                isVerticalScroll = false;

                if (currentlyOpen && currentlyOpen !== container) {
                    const openContent = currentlyOpen.querySelector('.chat-item-content');
                    if(openContent) {
                        openContent.style.transition = 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)';
                        openContent.style.transform = `translateX(0)`;
                    }
                    currentlyOpen.dataset.swiped = "false";
                }
            }, { passive: true });

            content.addEventListener('touchmove', (e) => {
                if (!isSwiping) return;
                
                const deltaX = e.touches[0].clientX - startX;
                const deltaY = e.touches[0].clientY - startY;

                if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaX) < 15) {
                    isVerticalScroll = true;
                    return;
                }
                if (isVerticalScroll) return; 

                let translateX = deltaX;
                if (container.dataset.swiped === "true") {
                    translateX = -140 + deltaX; 
                }

                if (translateX > 0) {
                    translateX = translateX * 0.15; 
                } else if (translateX < -140) {
                    translateX = -140 + (translateX + 140) * 0.2; 
                }
                content.style.transform = `translateX(${translateX}px)`;
            }, { passive: true });

            content.addEventListener('touchend', (e) => {
                if (!isSwiping || isVerticalScroll) return;
                isSwiping = false;
                
                content.style.transition = 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)'; 
                
                const matrix = window.getComputedStyle(content).transform;
                let currentTranslate = 0;
                if (matrix !== 'none') currentTranslate = parseFloat(matrix.split(',')[4]);

                if (currentTranslate < -50) {
                    content.style.transform = `translateX(-140px)`;
                    container.dataset.swiped = "true";
                    currentlyOpen = container;
                } else {
                    content.style.transform = `translateX(0)`;
                    container.dataset.swiped = "false";
                    if (currentlyOpen === container) currentlyOpen = null;
                }
            });
        });
    },

    handleCreateNew() {
        if (this.currentContactTab === 'user') {
            this.openUserModal('create');
        } else {
            this.openProfileModal('create'); 
        }
    },

    switchContactTab(tabId, element) {
        this.currentContactTab = tabId;
        const tabs = document.querySelectorAll('.wxc-tab');
        tabs.forEach(t => t.classList.remove('active'));
        if(element) element.classList.add('active');
        this.renderContacts();
    },

    openNewChatModal() {
        const chars = this.contacts.filter(c => c.type !== 'user');
        const users = this.contacts.filter(c => c.type === 'user');

        if (chars.length === 0) return alert("宝宝，请先去通讯录添加一个 Char 联系人哦！");

        const charSelect = document.getElementById('sc-char-select');
        if (charSelect) {
             charSelect.innerHTML = chars.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }

        const userSelect = document.getElementById('sc-user-select');
        if (userSelect) {
             userSelect.innerHTML = `<option value="">-- 以旁观者/无设定进入 --</option>` + 
                                   users.map(u => `<option value="${u.id}">${u.name}</option>`).join('');
        }

        const contextInput = document.getElementById('sc-context-input');
        if (contextInput) contextInput.value = ""; 
        
        const modal = document.getElementById('story-modal');
        if (modal) modal.classList.add('active');
    },

    closeNewChatModal() {
        const modal = document.getElementById('story-modal');
        if (modal) modal.classList.remove('active');
    },

    switchToChatsTab() {
        const chatsTabBtn = document.querySelector('.wx-capsule-nav-img3 .wx-nav-item:nth-child(1)');
        if(chatsTabBtn && typeof switchWxTabNew === 'function') {
            switchWxTabNew('chats', chatsTabBtn);
        }
    },

    // 顶部消息通知
    showIosNotification(title, text, avatarUrl = null) {
        const notif = document.getElementById('ios-notification');
        if (!notif) return;

        if(typeof SoundEngine !== 'undefined') SoundEngine.play('receive'); 

        document.getElementById('ios-notif-name').innerText = title;
        document.getElementById('ios-notif-text').innerText = text;
        
        const iconWrap = document.getElementById('ios-notif-icon');
        if (avatarUrl) {
            iconWrap.src = avatarUrl;
        } else {
            iconWrap.src = "https://i.postimg.cc/HxnxmVjP/wu-biao-ti119-20260117102207.png"; 
        }

        notif.classList.add('show');

        if (this.notifTimer) clearTimeout(this.notifTimer);

        this.notifTimer = setTimeout(() => {
            notif.classList.remove('show');
        }, 6000); 
    },

    async startChat(mode) {
        const charSelect = document.getElementById('sc-char-select');
        const userSelect = document.getElementById('sc-user-select');
        const contextInput = document.getElementById('sc-context-input');

        if (!charSelect || !charSelect.value) {
            alert("请先选择一个联系人哦！"); return;
        }

        const contactId = charSelect.value;
        const userId = userSelect ? userSelect.value : '';
        const contextText = contextInput ? contextInput.value.trim() : '';

        const char = this.contacts.find(c => c.id === contactId);
        const user = this.contacts.find(c => c.id === userId);

        let session = this.chats.find(c => c.contactId === contactId && c.userId === userId);
        if (!session) {
            session = {
                id: 'chat_' + Date.now(),
                contactId: contactId,
                userId: userId,
                lastMsg: '...',
                time: '刚刚',
                context: contextText,
                isPinned: false,
                status: 'normal'
            };
            this.chats.unshift(session);
            this.saveData();
            this.renderChats();
        } else {
            if(!session.status) session.status = 'normal';
        }

        const modal = document.getElementById('story-modal');
        
        if (mode === 'direct') {
            if(modal) modal.classList.remove('active');
            this.switchToChatsTab(); 
            this.openChat(session.id);
            if (contextText) {
                this.appendMessageToChat(session.id, 'them', `【系统提示：设定已更新】\n${contextText}`);
            }
            return;
        }

        if (mode === 'send_request') {
            window.ShowKrPrompt("申请添加朋友", "发送添加朋友申请", "我是...", async (reasonText) => {
                const finalReason = reasonText || "你好，我想加你为好友。";
                
                if(modal) modal.classList.remove('active');
                this.switchToChatsTab();
                this.showIosNotification("微信", `已向 ${char.name} 发送好友验证...`);
                
                try {
                    const result = await AiModule.evaluateFriendRequest(char, user, contextText + " " + finalReason);
                    
                    if (result.approved) {
                        session.status = 'normal';
                        this.createRequestRecord('outgoing', char.id, user.id, finalReason, 'approved'); 
                        this.saveData();
                        this.appendMessageToChat(session.id, 'them', result.reply || "我通过了你的朋友验证请求，现在我们可以开始聊天了");
                        this.showIosNotification(char.name, "通过了你的好友验证", char.avatar);
                    } else {
                        session.status = 'rejected';
                        // 🌟 记录发出的申请：被拒绝，并把 AI 骂你的话 (result.reply) 作为第六个参数传进去！
                        this.createRequestRecord('outgoing', char.id, user.id, finalReason, 'rejected', result.reply); 
                        this.saveData();
                        this.appendMessageToChat(session.id, 'system', `【对方拒绝了你的申请】\n${result.reply}`);
                        this.showIosNotification(char.name, "拒绝了你的好友申请", char.avatar);
                    }
                } catch (error) {
                    this.showIosNotification("系统错误", "API调用失败: " + error.message);
                }
            });
            return;
        }

        if (mode === 'receive_request') {
            if(modal) modal.classList.remove('active');
            this.switchToChatsTab();
            
            try {
                const aiReason = await AiModule.generateFriendRequest(char, user, contextText);
                session.status = 'pending_receive';
                this.createRequestRecord('incoming', char.id, user.id, aiReason, 'pending'); 
                this.saveData();
                this.appendMessageToChat(session.id, 'them', aiReason);
                this.showIosNotification("微信", `"${char.name}" 请求添加你为好友`, char.avatar);
            } catch (error) {
                this.showIosNotification("系统错误", "API调用失败: " + error.message);
            }
            return;
        }
    },
        handleRequestReply(isApproved) {
        if (!this.currentChatId) return;
        const session = this.chats.find(c => c.id === this.currentChatId);
        if (!session) return;

        const req = this.requests.find(r => r.contactId === session.contactId && r.userId === session.userId && r.status === 'pending');
        
        if (req) {
            this.handleMailboxAction(req.id, isApproved);
        } else {

            session.status = isApproved ? 'normal' : 'rejected';
            this.saveData();
            this.appendMessageToChat(session.id, 'system', isApproved ? "已通过验证，现在可以开始聊天了。" : "已拒绝该好友申请。");
            this.openChat(this.currentChatId); 
        }
    },

    resendRequest() {
        if (!this.currentChatId) return;
        const session = this.chats.find(c => c.id === this.currentChatId);
        if (!session) return;
        const char = this.contacts.find(c => c.id === session.contactId);
        const user = this.contacts.find(c => c.id === session.userId);
        const contextText = session.context || "";

        window.ShowKrPrompt("申请添加朋友", "重新发送添加朋友申请", "我是...", async (reasonText) => {
            const finalReason = reasonText || "你好，我想加你为好友。";
            
            this.closeChat(); 
            this.showIosNotification("微信", `已重新向 ${char.name} 发送好友验证...`);
            
            try {
                const result = await AiModule.evaluateFriendRequest(char, user, contextText + " " + finalReason);
                
                    if (result.approved) {
                        session.status = 'normal';
                        this.saveData();
                        this.appendMessageToChat(session.id, 'system', "已通过验证，现在可以开始聊天了。");
                        
                        // ✨ 核心修改：把前情提要直接作为系统提示插入聊天历史！
                        if (contextText) {
                            this.appendMessageToChat(session.id, 'system', `【前情提要】\n${contextText}`);
                        }
                        
                        this.appendMessageToChat(session.id, 'them', result.reply || "我通过了你的朋友验证请求，现在我们可以开始聊天了");
                        this.showIosNotification(char.name, "通过了你的好友验证", char.avatar);
                    } else {
                    session.status = 'rejected';
                    this.saveData();
                    this.appendMessageToChat(session.id, 'system', `【对方再次拒绝了你的申请】\n${result.reply}`);
                    this.showIosNotification(char.name, "拒绝了你的好友申请", char.avatar);
                }
            } catch (error) {
                this.showIosNotification("系统错误", "API调用失败: " + error.message);
            }
        });
    },

    deleteChatSession(e, chatId, btnElement) {
        if(e) { e.preventDefault(); e.stopPropagation(); }

        if (btnElement) {
            const container = btnElement.closest('.chat-swipe-container');
            if (container) {
                const content = container.querySelector('.chat-item-content');
                if (content) content.style.transform = `translateX(0)`;
            }
        }
        
        setTimeout(() => {
             if (window.ShowChatDeleteSheet) {
                 window.ShowChatDeleteSheet(chatId);
             } else {
               window.showInsModal("删除聊天", "确定要删除这条聊天记录吗？", "confirm", () => {
                     this.chats = this.chats.filter(c => c.id !== chatId);
                     delete this.messages[chatId];
                     this.saveData();
                     this.renderChats();
                 });
             }
        }, 150);
    },

    togglePin(e, chatId, btnElement) {
        if(e) { e.preventDefault(); e.stopPropagation(); }

        if (btnElement) {
            const container = btnElement.closest('.chat-swipe-container');
            if (container) {
                const content = container.querySelector('.chat-item-content');
                if (content) content.style.transform = `translateX(0)`;
            }
        }
        
        setTimeout(() => {
            const chat = this.chats.find(c => c.id === chatId);
            if (chat) {
                chat.isPinned = !chat.isPinned;
                this.renderChats();
                this.saveData();
            }
        }, 200);
    },

    renderChats() {
        const listContainer = document.getElementById('ins-chat-list');
        const emptyState = document.getElementById('chat-empty-state');
        
        if (!listContainer || !emptyState) return;

        const validChats = this.chats; 

        if (validChats.length === 0) {
            emptyState.style.display = 'flex';
            Array.from(listContainer.children).forEach(child => { if(child.id !== 'chat-empty-state') child.remove(); });
            return;
        }

        emptyState.style.display = 'none';
        Array.from(listContainer.children).forEach(child => { if(child.id !== 'chat-empty-state') child.remove(); });

        const pinnedChats = validChats.filter(c => c.isPinned);
        const normalChats = validChats.filter(c => !c.isPinned);
        const displayChats = [...pinnedChats, ...normalChats]; 

        displayChats.forEach(chat => {
            const contact = this.contacts.find(c => c.id === chat.contactId);
            if(!contact) return;

            const container = document.createElement('div');
            container.className = `chat-swipe-container ${chat.isPinned ? 'is-pinned' : ''}`;

            container.innerHTML = `
                <div class="chat-swipe-actions">
                    <div class="swipe-btn pin-btn" onclick="ChatModule.togglePin(event, '${chat.id}', this)">
                        ${chat.isPinned ? '取消' : '置顶'}
                    </div>
                    <div class="swipe-btn del-btn" onclick="ChatModule.deleteChatSession(event, '${chat.id}', this)">
                        删除
                    </div>
                </div>
                <div class="chat-item-content img2-list-item" onclick="if(this.parentElement.dataset.swiped !== 'true') ChatModule.openChat('${chat.id}')">
                    <div class="img2-avatar" style="background-image: url('${contact.avatar}');"></div>
                    <div class="img2-content">
                        <span class="img2-name">${contact.name}</span>
                        <span class="img2-msg">${chat.lastMsg || '[图片]'}</span>
                    </div>
                    <span class="img2-time">${chat.time}</span>
                    
                    ${chat.isPinned ? `
                    <svg style="position: absolute; right: 16px; bottom: 14px; fill: #c5c5c7; transform: rotate(45deg);" viewBox="0 0 24 24" width="16" height="16">
                        <path d="M17 12.5l-2.5-2.5V4H15V2H9v2h.5v6L7 12.5v1.5h4V21l1 2 1-2v-7h4v-1.5z"/>
                    </svg>` : ''}
                </div>
            `;
            listContainer.appendChild(container);
        });

        if(typeof setupImageUploads === 'function') setupImageUploads();
        if(typeof setupTextEditing === 'function') setupTextEditing();

        if(typeof this.initSwipe === 'function') this.initSwipe();
    },

    renderContacts() {
        const listContainer = document.getElementById('ins-contact-list');
        if (!listContainer) return;
        
        listContainer.innerHTML = ''; 

        const users = this.contacts.filter(c => c.type === 'user');
        const chars = this.contacts.filter(c => c.type !== 'user');

        let displayList = [];
        let emptyText = "";

        if (this.currentContactTab === 'char') {
            displayList = chars;
            emptyText = "暂无联系人，点击右上角 '+' 添加";
        } else if (this.currentContactTab === 'user') {
            displayList = users;
            emptyText = "暂无面具设定，点击右上角 '+' 创建";
        } else {
            emptyText = "此分类暂无内容，建设中...";
        }

        if (displayList.length === 0) {
            const emptyState = document.createElement('div');
            emptyState.className = 'ins-empty-state';
            emptyState.innerHTML = `<div class="empty-icon">💭</div><p>${emptyText}</p>`;
            listContainer.appendChild(emptyState);
            return;
        }
        displayList.forEach(contact => {
            const item = document.createElement('div');
            item.className = 'kr-contact-item';
            
            if (contact.type === 'user') {
                item.onclick = () => this.openUserModal('edit', contact);
            } else {
                item.onclick = () => this.openProfileModal('edit', contact);
            }

            item.innerHTML = `
                <div class="kr-avatar" style="background-image: url('${contact.avatar}');"></div>
                <span class="kr-name">${contact.name}</span>
                <span class="kr-edit-icon">✎</span>
            `;
            listContainer.appendChild(item);
        });

        if(typeof setupImageUploads === 'function') setupImageUploads();
        if(typeof setupTextEditing === 'function') setupTextEditing();
    },

    openProfileModal(mode, contactData = null) {
        const modal = document.getElementById('ins-profile-modal');
        const title = document.getElementById('ip-modal-title');
        const inputName = document.getElementById('ip-input-name');
        const inputBio = document.getElementById('ip-input-bio');
        const inputOpening = document.getElementById('ip-input-opening');
        const avatarEl = document.getElementById('ip-input-avatar');
        const coverEl = document.getElementById('ip-input-cover'); 
        const delBtn = document.getElementById('ip-del-btn');
        
        modal.classList.add('active');

        const starBio = `向流星許願一個沒有悲傷的明天。\n\n╲      \n                 𖤐              ⠀ ╲\n╲                                       𖤐⋆.\n     𖤐꙳⋆           ╲\n                           𖤐        ╲\n                                          𖤐˙⋆`;

        if (mode === 'create') {
            this.currentEditingId = null;
            title.innerText = "NEW CHAT";
            if(inputName) inputName.value = "";
            if(inputBio) inputBio.value = starBio; 
            if(inputOpening) inputOpening.value = "";
            if(avatarEl) avatarEl.style.backgroundImage = `url('https://i.postimg.cc/0QKgR8Dt/IMG-5823.jpg')`; 
            if(coverEl) coverEl.style.backgroundImage = ""; 
            if(delBtn) delBtn.style.display = "none"; 
        } 
        else if (mode === 'edit' && contactData) {
            this.currentEditingId = contactData.id;
            title.innerText = "EDIT PROFILE";
            if(inputName) inputName.value = contactData.name;
            if(inputBio) inputBio.value = contactData.bio || starBio; 
            if(inputOpening) inputOpening.value = contactData.greeting || "";
            if(avatarEl) avatarEl.style.backgroundImage = `url('${contactData.avatar}')`;
            if(coverEl) coverEl.style.backgroundImage = contactData.cover ? `url('${contactData.cover}')` : "";
            if(delBtn) delBtn.style.display = "flex"; 
        }
    },

    closeProfileModal() {
        document.getElementById('ins-profile-modal').classList.remove('active');
    },

    saveContact() {
        const nameEl = document.getElementById('ip-input-name');
        const bioEl = document.getElementById('ip-input-bio');
        const openingEl = document.getElementById('ip-input-opening');
        const avatarEl = document.getElementById('ip-input-avatar');
        const coverEl = document.getElementById('ip-input-cover'); 

        const name = nameEl ? (nameEl.value || '未命名') : '未命名';
        const bio = bioEl ? bioEl.value : '';
        const greeting = openingEl ? openingEl.value : '';
        
        let avatarUrl = 'https://i.postimg.cc/0QKgR8Dt/IMG-5823.jpg';
        if (avatarEl && avatarEl.style.backgroundImage) avatarUrl = avatarEl.style.backgroundImage.slice(5, -2) || avatarUrl;

        let coverUrl = '';
        if (coverEl && coverEl.style.backgroundImage) coverUrl = coverEl.style.backgroundImage.slice(5, -2) || coverUrl;

        if (this.currentEditingId) {
            const contact = this.contacts.find(c => c.id === this.currentEditingId);
            if (contact) {
                contact.name = name; contact.bio = bio; 
                contact.avatar = avatarUrl; contact.cover = coverUrl; 
                contact.greeting = greeting;
            }
        } else {
            const newId = 'contact_' + Date.now();
            this.contacts.push({ 
                id: newId, name: name, bio: bio, 
                avatar: avatarUrl, cover: coverUrl, greeting: greeting 
            });
        }

        this.renderContacts();
        this.renderChats();
        this.saveData(); 

        if(typeof SoundEngine !== 'undefined') SoundEngine.play('send');

        this.closeProfileModal();
    },

    deleteContact() {
        if (!this.currentEditingId) return;
        window.ShowConfirmModal(() => {
            this.contacts = this.contacts.filter(c => c.id !== this.currentEditingId);
            const chatsToDelete = this.chats.filter(c => c.contactId === this.currentEditingId);
            chatsToDelete.forEach(chat => delete this.messages[chat.id]);
            this.chats = this.chats.filter(c => c.contactId !== this.currentEditingId);
            
            this.renderContacts();
            this.renderChats();
            this.saveData(); 
            this.closeProfileModal();
        }, true); 
    },

    openUserModal(mode, contactData = null) {
        const modal = document.getElementById('user-profile-modal');
        const inputName = document.getElementById('up-input-name');
        const inputBio = document.getElementById('up-input-bio');
        const avatarEl = document.getElementById('up-input-avatar');
        
        const statAge = document.getElementById('up-stat-age');
        const statMbti = document.getElementById('up-stat-mbti');
        const statBirth = document.getElementById('up-stat-birth');
        const statColor = document.getElementById('up-stat-color');
        const statNum = document.getElementById('up-stat-num');
        const delBtn = document.getElementById('up-del-btn');
        
        modal.classList.add('active');

        if (mode === 'create') {
            this.currentEditingId = null;
            if(inputName) inputName.value = "";
            if(inputBio) inputBio.value = "𐌃𐌏𐌍'𐌕 𐌋𐌄𐌀𐌖𐌄 𐌌𐌄  𐌀𐌋𐌏𐌍𐌄 (υ . . υ) ❅·°";
            if(avatarEl) avatarEl.style.backgroundImage = `url('https://i.postimg.cc/0QKgR8Dt/IMG-5823.jpg')`; 
            if(statAge) statAge.value = ""; if(statMbti) statMbti.value = ""; if(statBirth) statBirth.value = "";
            if(statColor) statColor.value = ""; if(statNum) statNum.value = "";
            if(delBtn) delBtn.style.display = "none"; 
        } 
        else if (mode === 'edit' && contactData) {
            this.currentEditingId = contactData.id;
            if(inputName) inputName.value = contactData.name;
            if(inputBio) inputBio.value = contactData.bio || "";
            if(avatarEl) avatarEl.style.backgroundImage = `url('${contactData.avatar}')`;
            
            const stats = contactData.stats || {};
            if(statAge) statAge.value = stats.age || ""; if(statMbti) statMbti.value = stats.mbti || "";
            if(statBirth) statBirth.value = stats.birth || ""; if(statColor) statColor.value = stats.color || "";
            if(statNum) statNum.value = stats.num || "";
            
            if(delBtn) delBtn.style.display = "inline-block"; 
        }
    },

    closeUserModal() {
        document.getElementById('user-profile-modal').classList.remove('active');
    },

    saveUser() {
        const inputName = document.getElementById('up-input-name');
        const inputBio = document.getElementById('up-input-bio');
        const avatarEl = document.getElementById('up-input-avatar');
        
        const statAge = document.getElementById('up-stat-age');
        const statMbti = document.getElementById('up-stat-mbti');
        const statBirth = document.getElementById('up-stat-birth');
        const statColor = document.getElementById('up-stat-color');
        const statNum = document.getElementById('up-stat-num');

        const name = inputName ? (inputName.value || '未命名') : '未命名';
        const bio = inputBio ? inputBio.value : '';
        let avatarUrl = 'https://i.postimg.cc/0QKgR8Dt/IMG-5823.jpg';
        if (avatarEl && avatarEl.style.backgroundImage) avatarUrl = avatarEl.style.backgroundImage.slice(5, -2) || avatarUrl;

        const stats = {
            age: statAge ? statAge.value : '', mbti: statMbti ? statMbti.value : '',
            birth: statBirth ? statBirth.value : '', color: statColor ? statColor.value : '',
            num: statNum ? statNum.value : ''
        };

        if (this.currentEditingId) {
            const contact = this.contacts.find(c => c.id === this.currentEditingId);
            if (contact) {
                contact.name = name; contact.bio = bio; 
                contact.avatar = avatarUrl; contact.stats = stats;
            }
        } else {
            const newId = 'user_' + Date.now();
            this.contacts.push({ id: newId, type: 'user', name: name, bio: bio, avatar: avatarUrl, stats: stats });
        }

        this.renderContacts();
        this.saveData(); 
        this.closeUserModal();
    },

    deleteUser() {
        if (!this.currentEditingId) return;
        window.ShowConfirmModal(() => {
            this.contacts = this.contacts.filter(c => c.id !== this.currentEditingId);
            this.renderContacts();
            this.saveData(); 
            this.closeUserModal();
        }, true);
    },

    openChat(chatId) {
        this.currentChatId = chatId;
        this.currentDisplayLimit = 40; // 新增：每次进入聊天，重置为只看最新的 40 条

        const currentChatData = this.chats.find(c => c.id === chatId);
        if (!currentChatData) return;

        const contact = this.contacts.find(c => c.id === currentChatData.contactId);
        if (!contact) return;

        document.getElementById('wxc-header-name').innerText = contact.name;

        // 👇 核心注入：贴上绝对不会变的专属 ID，并呼叫壁纸大管家
        const chatDetail = document.getElementById('wx-chat-detail');
        if (chatDetail) {
            chatDetail.dataset.chatId = chatId; 
        }
        if (window.ChatModule && typeof window.ChatModule.applyWallAndBlur === 'function') {
            window.ChatModule.applyWallAndBlur();
        }
        // 👆 核心注入结束

        const normalBottom = document.getElementById('wxc-bottom');
        const pendingBottom = document.getElementById('wxc-pending-bar');
        
        let rerequestBottom = document.getElementById('wxc-rerequest-bar');
        if (!rerequestBottom) {
            rerequestBottom = document.createElement('div');
            rerequestBottom.id = 'wxc-rerequest-bar';
            rerequestBottom.className = 'wxc-bottom'; 
            rerequestBottom.innerHTML = `<div class="re-request-btn" onclick="ChatModule.resendRequest()">重新发送申请</div>`;
            if (chatDetail) chatDetail.appendChild(rerequestBottom);
        }

        if (currentChatData.status === 'pending_receive') {
            if(normalBottom) normalBottom.style.display = 'none';
            if(pendingBottom) pendingBottom.style.display = 'flex';
            if(rerequestBottom) rerequestBottom.style.display = 'none';
        } else if (currentChatData.status === 'rejected') {
            if(normalBottom) normalBottom.style.display = 'none';
            if(pendingBottom) pendingBottom.style.display = 'none';
            if(rerequestBottom) rerequestBottom.style.display = 'flex';
        } else {
            if(normalBottom) normalBottom.style.display = 'flex';
            if(pendingBottom) pendingBottom.style.display = 'none';
            if(rerequestBottom) rerequestBottom.style.display = 'none';
        }

        this.renderMessages(); 

        document.querySelectorAll('.wx-page.active').forEach(page => page.classList.add('background'));
        const capsule = document.querySelector('.wx-capsule-nav-img3');
        if(capsule) capsule.style.transform = 'translate(-50%, 150px)';
        if(chatDetail) chatDetail.style.transform = 'translateX(0)';

        localStorage.setItem(`api_needed_${this.currentChatId}`, "false");

    },

    closeChat() {
     this.exitMultiSelectMode();
        this.currentChatId = null;
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('back'); 
        
        const chatDetail = document.getElementById('wx-chat-detail');
        document.querySelectorAll('.wx-page').forEach(page => page.classList.remove('background'));
        const capsule = document.querySelector('.wx-capsule-nav-img3');
        if(capsule) capsule.style.transform = 'translateX(-50%)';
        chatDetail.style.transform = 'translateX(100%)';
    },

    renderMessages(keepScroll = false) {
        const msgArea = document.getElementById('wxc-message-area');
        if (!keepScroll) msgArea.innerHTML = ''; 
        else Array.from(msgArea.children).forEach(c => c.remove());

        const currentChatData = this.chats.find(c => c.id === this.currentChatId);
        const contact = this.contacts.find(c => c.id === currentChatData.contactId);
        const user = this.contacts.find(c => c.id === currentChatData.userId);

        const fullHistory = this.messages[this.currentChatId] || [];
        const startIndex = Math.max(0, fullHistory.length - this.currentDisplayLimit);
        const historyToDisplay = fullHistory.slice(startIndex);

        let myAvatarStyle = "url('https://i.postimg.cc/0QKgR8Dt/IMG-5823.jpg')"; 
        if (user && user.avatar) {
            myAvatarStyle = `url('${user.avatar}')`;
        } else {
            const globalAvatarNode = document.getElementById('setting_profile_icon');
            if (globalAvatarNode && globalAvatarNode.style.backgroundImage) {
                myAvatarStyle = globalAvatarNode.style.backgroundImage;
            }
        }

        const profileCard = document.createElement('div');
        profileCard.className = 'wxc-profile-card';
        profileCard.innerHTML = `
            <div class="wxc-search-bar"><svg viewBox="0 0 24 24" width="14" height="14" stroke="#51a3f6" stroke-width="2.5" fill="none"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><span class="edit-text">검색</span></div>
            <div class="wxc-p-avatar" style="background-image: url('${contact.avatar}');"></div>
            <h2 class="wxc-p-name">${contact.name}</h2>
            <div class="wxc-p-id">@${contact.name}_ㅎ</div>
            <div class="wxc-p-ip">IP address: 未知</div>
        `;
        msgArea.appendChild(profileCard);

        if (startIndex > 0) {
            const loadMoreBtn = document.createElement('div');
            loadMoreBtn.className = 'ins-load-more';
            loadMoreBtn.innerText = '··· 点击加载更早的消息 ···';
            loadMoreBtn.onclick = () => {
                // 1. 记住当前的高度和滚动位置
                const oldScrollHeight = msgArea.scrollHeight;
                const oldScrollTop = msgArea.scrollTop;
                
                ChatModule.currentDisplayLimit += 40;
                
                // 2. 临时关掉平滑滚动，防止因为添加元素导致画面抽搐
                msgArea.style.scrollBehavior = 'auto'; 
                
                ChatModule.renderMessages(true);
                
                // 3. 渲染后，立刻算出新增加的高度差，把滚动条推回去
                const newScrollHeight = msgArea.scrollHeight;
                msgArea.scrollTop = newScrollHeight - oldScrollHeight + oldScrollTop;
                
                // 4. 恢复平滑滚动
                setTimeout(() => {
                    msgArea.style.scrollBehavior = 'smooth';
                }, 50);
            };
            msgArea.appendChild(loadMoreBtn);
        }

        let lastMins = -1; 
        historyToDisplay.forEach((msg, relativeIdx) => {
            const idx = startIndex + relativeIdx; 

            if (msg.time && msg.time.includes(':')) {
                let [h, m] = msg.time.split(':').map(Number);
                let currentMins = h * 60 + m;
                if (lastMins === -1 || (currentMins - lastMins >= 30) || currentMins < lastMins) {

                    let displayTime = window.formatSmartTime(msg.timestamp) || msg.time;
                    
                    const timeRow = document.createElement('div');
                    timeRow.className = 'wxc-timestamp';
                    timeRow.innerText = displayTime; 
                    msgArea.appendChild(timeRow);
                    lastMins = currentMins;
                }
            }
            const rowWrap = document.createElement('div');
            rowWrap.style.display = 'flex';
            rowWrap.style.width = '100%';
            rowWrap.style.alignItems = 'center';
            if (this.isMultiSelect) {

                rowWrap.onclick = () => this.toggleSelectMsg(idx);
                rowWrap.innerHTML = `<div class="msg-checkbox ${this.selectedMsgs.has(idx) ? 'selected' : ''}"></div>`;
            }

            if (msg.sender === 'system') {
                const sysRow = document.createElement('div');
                sysRow.className = 'wxc-sys-msg-wrap';
                sysRow.style.flex = '1';
                sysRow.style.margin = '0';
                
                if (msg.type === 'recall') {
                    sysRow.innerHTML = `<div class="wxc-sys-msg" onclick="${this.isMultiSelect ? '' : `ChatModule.viewRecall(${idx})`}" style="cursor:pointer; color:#999; text-decoration:none;">${msg.text}</div>`;
                } else {
                    sysRow.innerHTML = `<div class="wxc-sys-msg">${msg.text}</div>`;
                }
                rowWrap.appendChild(sysRow);
                msgArea.appendChild(rowWrap);
                return; 
            }

            let reactionsHtml = msg.reactions && msg.reactions.length > 0 ? `<div class="wxc-reactions">${msg.reactions.join('')}</div>` : '';
            let translationHtml = msg.translatedText ? `<div class="wxc-translated" style="margin-top: 6px; font-size: 13px; opacity: 0.8; border-top: 1px solid rgba(0,0,0,0.1); padding-top: 6px;">${msg.translatedText}</div>` : '';
            let bubbleContent = `${msg.text}${translationHtml}${reactionsHtml}`;

            let replyHtml = '';
            if (msg.replyTo) {
                const isMe = msg.sender === 'me';
                const isReplyToMe = msg.replyTo.sender === 'me';
                
                let replyAvatarStyle = isReplyToMe ? myAvatarStyle : `url('${contact.avatar}')`;
                let replyName = isReplyToMe ? (user ? user.name : '我') : contact.name;

                replyHtml = `
                    <div class="ins-thread-reply ${isMe ? 'right' : 'left'}">
                        <div class="ins-thread-avatar-col">
                            <div class="ins-thread-avatar" style="background-image: ${replyAvatarStyle};"></div>
                            <div class="ins-thread-line"></div>
                        </div>
                        <div class="ins-thread-content">
                            <div class="ins-thread-name">${replyName}</div>
                            <div class="ins-thread-text">${msg.replyTo.text}</div>
                        </div>
                    </div>
                `;
            }

            const row = document.createElement('div');
            row.className = `wxc-msg ${msg.sender === 'me' ? 'right' : 'left'}`;
            row.style.flex = '1';

            const bubbleClickAttr = this.isMultiSelect ? '' : `onclick="ChatModule.openMsgMenu(event)"`;

            if (msg.sender === 'me') {
                row.innerHTML = `
                    <div class="wxc-msg-info">
                        <span class="time">${msg.time}</span>
                        <span class="read">read</span>
                    </div>
                    <div class="wxc-bubble-wrapper right">
                        ${replyHtml}
                        <div class="wxc-bubble blue" data-msg-idx="${idx}" ${bubbleClickAttr} style="position:relative;">${bubbleContent}</div>
                    </div>
                    <div class="wxc-avatar-small upload-img" style="background-image: ${myAvatarStyle};"></div>
                `;
            } else {
                row.innerHTML = `
                    <div class="wxc-avatar upload-img" style="background-image: url('${contact.avatar}');"></div>
                    <div class="wxc-bubble-wrapper left">
                        ${replyHtml}
                        <div class="wxc-bubble light" data-msg-idx="${idx}" ${bubbleClickAttr} style="position:relative;">${bubbleContent}</div>
                    </div>
                `;
            }
            rowWrap.appendChild(row);
            msgArea.appendChild(rowWrap);
        });

        if(typeof setupTextEditing === 'function') setupTextEditing();
        if(typeof setupImageUploads === 'function') setupImageUploads();

        if (!keepScroll) {
            msgArea.style.scrollBehavior = 'auto'; 
            msgArea.scrollTop = msgArea.scrollHeight; 
            
            setTimeout(() => {
                msgArea.style.scrollBehavior = 'smooth'; 
            }, 50);
        }
    },

    appendMessageToChat(chatId, sender, text, extraProps = {}) {
        const now = new Date();
        const timeStr = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        
        if (!this.messages[chatId]) this.messages[chatId] = [];
        const msgObj = { sender: sender, text: text, time: timeStr, timestamp: Date.now(), ...extraProps };
        this.messages[chatId].push(msgObj);

        if(sender === 'me') localStorage.setItem(`api_needed_${chatId}`, "true");

        let session = this.chats.find(s => s.id === chatId);
        if (session) {
            session.lastMsg = sender === 'system' ? '[系统提示]' : text;
            session.time = timeStr;
            this.chats = this.chats.filter(s => s.id !== chatId);
            this.chats.unshift(session); 
        }

        if(this.currentChatId === chatId) {
            this.renderMessages();
            // ✨ 核心修复：确保每次新消息到来，都稳稳地平滑滚动到底部
            setTimeout(() => {
                const msgArea = document.getElementById('wxc-message-area');
                if(msgArea) {
                    msgArea.style.scrollBehavior = 'smooth';
                    msgArea.scrollTop = msgArea.scrollHeight;
                }
            }, 50);
        }
        this.renderChats();
        this.saveData(); 
    },

    checkEmpty() {
        const input = document.getElementById('wxc-input');
        const micBtn = document.getElementById('imsg-mic');
        const sendBtn = document.getElementById('imsg-send');
        if (!input) return;
        
        // --- 高度计算魔法，基准值统一改为 20px ---
        input.style.height = '26px'; 
        const newHeight = input.scrollHeight; 
        input.style.height = (newHeight > 80 ? 80 : newHeight) + 'px'; 
        // ------------------------------------
        
        if (!micBtn || !sendBtn) return;
        
        if (input.value.trim().length > 0) {
            micBtn.style.display = 'none';
            sendBtn.style.display = 'flex';
        } else {
            micBtn.style.display = 'flex';
            sendBtn.style.display = 'none';
            input.style.height = '26px'; 
        }
    },

    async sendMessage() {
        const input = document.getElementById('wxc-input');
        if (!input) return;
        const text = input.value.trim();
        if (!text || !this.currentChatId) return;

        if(typeof SoundEngine !== 'undefined') SoundEngine.play('send'); 
        
        const extraProps = {};
        if (this.replyingToMsg) {
            extraProps.replyTo = this.replyingToMsg;
            this.closeMsgMenu(); 
        }

        this.appendMessageToChat(this.currentChatId, 'me', text, extraProps);
        
        input.value = '';
        input.style.height = '20px'; 
        if(typeof this.checkEmpty === 'function') this.checkEmpty(); 
    },

    async triggerApiGeneration() {
        if(!this.currentChatId) return;
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click'); 

        const targetChatId = this.currentChatId; 
        
        const currentChatData = this.chats.find(c => c.id === targetChatId);
        const char = this.contacts.find(c => c.id === currentChatData.contactId);
        const user = this.contacts.find(c => c.id === currentChatData.userId);
        const history = this.messages[targetChatId] || [];

        let headerNameEl = document.getElementById('wxc-header-name');
        let originalName = "";
        if (this.currentChatId === targetChatId && headerNameEl) {
            originalName = headerNameEl.innerText;
            headerNameEl.innerText = "对方正在输入...";
            headerNameEl.style.opacity = "0.7";
        }

        try {

            const aiData = await AiModule.fetchReply(currentChatData, char, user, history);
            const messageParts = aiData.reply.split('[BR]').filter(p => p.trim() !== '');

            for (let i = 0; i < messageParts.length; i++) {
                let text = messageParts[i].trim();

                const reactRegex = /\[REACT:(-?\d+):(.+?)\]/g;
                let match;
                let hasNewReaction = false;
                
                while ((match = reactRegex.exec(text)) !== null) {
                    let targetIdx = parseInt(match[1]);
                    const emoji = match[2];
                    if (targetIdx < 0) {
                        targetIdx = history.length + targetIdx; 
                    }
                    if (history[targetIdx]) {
                        if (!history[targetIdx].reactions) history[targetIdx].reactions = [];
                        if (!history[targetIdx].reactions.includes(emoji)) history[targetIdx].reactions.push(emoji);
                        hasNewReaction = true;
                    }
                }
                
                text = text.replace(/\[REACT:-?\d+:.+?\]/g, '').trim();

                if (hasNewReaction) {
                    this.saveData();
                    if (this.currentChatId === targetChatId) this.renderMessages(true); 
                }

                if (!text) continue;

                let delay = Math.min(Math.max(text.length * 100, 800), 4000);
                await new Promise(res => setTimeout(res, delay));

                if(typeof SoundEngine !== 'undefined') SoundEngine.play('receive');
                
                let extra = {};
                if (i === messageParts.length - 1) {
                    extra.mind = aiData.mind;
                }
                
                this.appendMessageToChat(targetChatId, 'them', text, extra);

                if (this.currentChatId !== targetChatId) {
                    if (typeof this.showIosNotification === 'function') {
                        this.showIosNotification(char.name, text, char.avatar);
                    }
                }
            }

        } catch (error) {
            const errorMsg = error.message === "NOT_CONFIGURED" ? "未配置 API Key，请前往设置配置。" : `API调用失败: ${error.message}`;
            if(window.showInsModal) window.showInsModal("系统提示", errorMsg);
            else if(window.showKrAlert) window.showKrAlert("系统提示", errorMsg);
        } finally {

            if (this.currentChatId === targetChatId && headerNameEl) {
                headerNameEl.innerText = originalName || char.name;
                headerNameEl.style.opacity = "1";
            }
        }
   },
    // 心声备忘录：翻页系统大更新
    openLatestMind() {
        const history = this.messages[this.currentChatId] || [];

        this.currentMindList = history.filter(m => m.sender === 'them' && m.mind);
        
        if (this.currentMindList.length === 0) {
            if(window.showKrAlert) window.showKrAlert("提示", "当前还没有捕捉到对方的心声记录哦~");
            return;
        }

        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        // 默认打开最新的一条（即数组的最后一个）
        this.currentMindIndex = this.currentMindList.length - 1;
        this.renderMindModal();
        
        document.getElementById('mind-modal-overlay').classList.add('active');
    },

    // 渲染当前页的心声
    renderMindModal() {
        const mindMsg = this.currentMindList[this.currentMindIndex];
        const mind = mindMsg.mind;

        // 标题显示当前页码和发送时间
        document.getElementById('mind-date').innerText = `记录时间 · ${mindMsg.time} (${this.currentMindIndex + 1}/${this.currentMindList.length})`;
        document.getElementById('mind-weather-text').innerText = mind.weather || '未知';
        document.getElementById('mind-content').innerText = mind.content || '';
        
        document.getElementById('mind-tags').innerHTML = (mind.tags || []).map(t => `<span>${t}</span>`).join('');
        
        const todosHtml = (mind.todos || []).map(t => `
            <div class="m-todo ${t.done ? 'done' : ''}">
                <div class="m-todo-box"></div><span>${t.text}</span>
            </div>
        `).join('');
        document.getElementById('mind-todos').innerHTML = todosHtml;

        document.getElementById('mind-env').innerText = mind.environment || '';

        // 动态控制翻页按钮的透明度（如果没有上一页/下一页，就变灰半透明）
        const prevBtn = document.getElementById('mind-prev-btn');
        const nextBtn = document.getElementById('mind-next-btn');
        if (prevBtn) prevBtn.style.opacity = this.currentMindIndex > 0 ? '1' : '0.2';
        if (nextBtn) nextBtn.style.opacity = this.currentMindIndex < this.currentMindList.length - 1 ? '1' : '0.2';
    },

    // 往回翻看旧的心声
    prevMind() {
        if (this.currentMindIndex > 0) {
            if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
            this.currentMindIndex--;
            this.renderMindModal();
        }
    },

    // 往后翻看新的心声
    nextMind() {
        if (this.currentMindIndex < this.currentMindList.length - 1) {
            if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
            this.currentMindIndex++;
            this.renderMindModal();
        }
    },

    closeMindModal() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('back');
        document.getElementById('mind-modal-overlay').classList.remove('active');
    },
    // === 🌟 交互功能大本营 (修复版) === //
    addReaction(emoji) {
        const chat = this.messages[this.currentChatId];
        if(!chat || this.activeMsgIdx == null) return;
        const msg = chat[this.activeMsgIdx];
        if(!msg.reactions) msg.reactions = [];
        if(!msg.reactions.includes(emoji)) msg.reactions.push(emoji);
        this.saveData();
        this.renderMessages();
        this.closeMsgMenu();
    },

    // 🌟 修复：附加贴纸点击没反应（先关掉弹窗，再弹输入框）
    customSticker() {
        this.closeMsgMenu();
        setTimeout(() => {
            if(window.ShowKrPrompt) {
                window.ShowKrPrompt("附加贴纸", "请输入你想附加的 Emoji 贴纸~", "☁️", (emoji) => {
                    if(emoji) this.addReaction(emoji);
                });
            }
        }, 300);
    },

    handleCopy() {
        const chat = this.messages[this.currentChatId];
        if(!chat || this.activeMsgIdx == null) return;
        const msg = chat[this.activeMsgIdx];
        navigator.clipboard.writeText(msg.text).then(() => {
            if(window.showKrAlert) {
                 window.showKrAlert("拷贝成功", "消息内容已成功复制到剪贴板哦！"); 
            }
        });
        this.closeMsgMenu();
    },

    handleTranslate() {
        const chat = this.messages[this.currentChatId];
        if(!chat || this.activeMsgIdx == null) return;
        const msg = chat[this.activeMsgIdx];
        msg.translatedText = "翻译：" + msg.text + " (模拟翻译)";
        this.saveData();
        this.renderMessages();
        this.closeMsgMenu();
    },

    enterReplyMode() {
        const chat = this.messages[this.currentChatId];
        if(!chat || this.activeMsgIdx == null) return;
        
        this.replyingToMsg = chat[this.activeMsgIdx];
        
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        const overlay = document.getElementById('msg-menu-overlay');
        const cloneContainer = document.getElementById('msg-menu-clone-container');
        const bottomBar = document.getElementById('wxc-bottom');
        const inputField = document.getElementById('wxc-input');

        if(overlay) overlay.classList.add('replying');

        if (bottomBar && cloneContainer) {
            bottomBar.classList.add('reply-mode-active');
            
            const barRect = bottomBar.getBoundingClientRect();
            const cloneRect = cloneContainer.getBoundingClientRect();
            const targetY = barRect.top - cloneRect.height - 15;
            const currentY = parseFloat(cloneContainer.style.top) || cloneRect.top;
            const offsetY = targetY - currentY;
            
            cloneContainer.style.transition = 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)';
            cloneContainer.style.transform = `translateY(${offsetY}px) scale(1)`;
        }

        if (inputField) {
            inputField.placeholder = "回复: " + (this.replyingToMsg.sender === 'me' ? '自己' : '对方');
            inputField.focus();
        }
    },

    // 🌟 新增：每次打开菜单都渲染默认选项
    renderDefaultMenu() {
        const menu = document.getElementById('msg-action-menu');
        if(!menu) return;
        menu.innerHTML = `
            <div class="msg-menu-item" onclick="ChatModule.enterReplyMode()"><span>回复</span> <svg viewBox="0 0 24 24" width="18" height="18"><path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" fill="currentColor"/></svg></div>
            <div class="msg-menu-item" onclick="ChatModule.customSticker()"><span>附加贴纸</span> <svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 15a4 4 0 0 0 8 0" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="1.5" fill="currentColor"/><circle cx="15" cy="10" r="1.5" fill="currentColor"/></svg></div>
            <div class="msg-menu-divider"></div>
            <div class="msg-menu-item" onclick="ChatModule.handleCopy()"><span>拷贝</span> <svg viewBox="0 0 24 24" width="18" height="18"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>
            <div class="msg-menu-item" onclick="ChatModule.handleTranslate()"><span>翻译</span> <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 8a6 6 0 0 1 12 0M12 14l-4 8M18 22l-4-8" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>
            <div class="msg-menu-item" onclick="ChatModule.openMoreMenu()"><span>更多...</span> <svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/><circle cx="5" cy="12" r="2" fill="currentColor"/></svg></div>
        `;
    },

    openMoreMenu() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        const msg = this.messages[this.currentChatId][this.activeMsgIdx];
        const isMe = msg.sender === 'me';
        const menu = document.getElementById('msg-action-menu');
        if(!menu) return;

        let html = '';
        if (isMe) {
            html += `<div class="msg-menu-item" onclick="ChatModule.executeRecall()"><span>撤回消息</span></div>`;
        }
        html += `<div class="msg-menu-item" onclick="ChatModule.executeEdit()"><span>编辑文本</span></div>`;
        html += `<div class="msg-menu-divider"></div>`;

        html += `<div class="msg-menu-item" onclick="ChatModule.enterMultiSelectMode()"><span>多选</span></div>`;
        html += `<div class="msg-menu-item" onclick="ChatModule.executeDelete()" style="color: #ff3b30;"><span>删除消息</span></div>`;
        
        menu.innerHTML = html;
    },

    // 撤回逻辑
    executeRecall() {
        this.closeMsgMenu();
        const chat = this.messages[this.currentChatId];
        if(!chat || this.activeMsgIdx == null) return;
        
        const oldText = chat[this.activeMsgIdx].text;
        chat[this.activeMsgIdx] = {
            sender: 'system',
            text: '你撤回了一条消息',
            type: 'recall',
            recalledText: oldText,
            time: chat[this.activeMsgIdx].time
        };
        this.saveData();
        this.renderMessages();
    },

    viewRecall(idx) {
        const msg = this.messages[this.currentChatId][idx];
        if (window.showKrAlert && msg.recalledText) {
            window.showKrAlert("撤回的消息", msg.recalledText);
        }
    },

    // 编辑逻辑
    executeEdit() {
        this.closeMsgMenu();
        const chat = this.messages[this.currentChatId];
        if(!chat || this.activeMsgIdx == null) return;
        
        const msg = chat[this.activeMsgIdx];
        setTimeout(() => {
            window.ShowKrPrompt("编辑消息", "请修改这条消息的内容：", msg.text, (newVal) => {
                if(newVal) {
                    msg.text = newVal;
                    this.saveData();
                    this.renderMessages();
                }
            });
        }, 300);
    },

    // 彻底无痕删除 (配合 iOS 蓝字弹窗，传入 false)
    executeDelete() {
        this.closeMsgMenu();
        const chat = this.messages[this.currentChatId];
        if(!chat || this.activeMsgIdx == null) return;

        setTimeout(() => {
            window.ShowConfirmModal(() => {
                chat.splice(this.activeMsgIdx, 1);
                this.saveData();
                this.renderMessages();
            }, false); 
        }, 300);
    },

    enterMultiSelectMode() {
        this.closeMsgMenu();
        this.isMultiSelect = true;
        this.selectedMsgs.clear();
        document.getElementById('wx-chat-detail').classList.add('multi-select-mode');
        
        // ✨ 新增：隐藏正常输入框，显示多选底部栏
        const normalBottom = document.getElementById('wxc-bottom');
        const multiBottom = document.getElementById('wxc-multi-bottom');
        if (normalBottom) normalBottom.style.display = 'none';
        if (multiBottom) multiBottom.style.display = 'flex';
        
        const actionsDiv = document.querySelector('.wxc-actions-img2');
        if(actionsDiv) {
            actionsDiv.dataset.originalHtml = actionsDiv.innerHTML;
            actionsDiv.innerHTML = `<span style="color:#007aff; font-size:16px; font-weight:500; cursor:pointer;" onclick="ChatModule.exitMultiSelectMode()">取消</span>`;
        }
        this.renderMessages(); 
    },

    exitMultiSelectMode() {
        this.isMultiSelect = false;
        this.selectedMsgs.clear();
        const chatDetail = document.getElementById('wx-chat-detail');
        if(chatDetail) chatDetail.classList.remove('multi-select-mode');
        
        // ✨ 新增：隐藏多选底部栏，恢复正常输入框
        const normalBottom = document.getElementById('wxc-bottom');
        const multiBottom = document.getElementById('wxc-multi-bottom');
        if (multiBottom) multiBottom.style.display = 'none';
        
        // 如果当前不是好友验证状态，才恢复正常的聊天输入框
        const currentChatData = this.chats.find(c => c.id === this.currentChatId);
        if (currentChatData && currentChatData.status !== 'pending_receive' && currentChatData.status !== 'rejected') {
            if (normalBottom) normalBottom.style.display = 'flex';
        }
        
        const actionsDiv = document.querySelector('.wxc-actions-img2');
        if(actionsDiv && actionsDiv.dataset.originalHtml) {
            actionsDiv.innerHTML = actionsDiv.dataset.originalHtml;
        }
        this.renderMessages();
    },

    toggleSelectMsg(idx) {
        if(!this.isMultiSelect) return;
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        if(this.selectedMsgs.has(idx)) {
            this.selectedMsgs.delete(idx);
        } else {
            this.selectedMsgs.add(idx);
        }
        this.renderMessages(); 
    },

    deleteSelectedMsgs() {
        if(this.selectedMsgs.size === 0) return; 
        window.ShowConfirmModal(() => {
            const chat = this.messages[this.currentChatId];
            this.messages[this.currentChatId] = chat.filter((_, idx) => !this.selectedMsgs.has(idx));
            this.saveData();
            this.exitMultiSelectMode(); 
        }, false); 
    },

    openMsgMenu(e) {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        
        const bubble = e.target.closest('.wxc-bubble');
        if (bubble) this.activeMsgIdx = bubble.getAttribute('data-msg-idx');

        const overlay = document.getElementById('msg-menu-overlay');
        const cloneContainer = document.getElementById('msg-menu-clone-container');
        const reactionPill = document.getElementById('msg-reaction-pill');
        const actionMenu = document.getElementById('msg-action-menu');
        const chatDetail = document.getElementById('wx-chat-detail');
        
        if(!overlay || !cloneContainer) return;

        // 每次打开时，把菜单内容重置回默认选项
        this.renderDefaultMenu();

        if (overlay.parentNode !== chatDetail && chatDetail) {
            chatDetail.appendChild(overlay);
        }

        const row = e.target.closest('.wxc-msg');
        if (!row) return;
        
        const rowRect = row.getBoundingClientRect();
        const bubbleRect = bubble.getBoundingClientRect();

        cloneContainer.innerHTML = ''; 
        const clone = row.cloneNode(true);
        const cloneBubble = clone.querySelector('.wxc-bubble');
        if(cloneBubble) cloneBubble.onclick = null; 
        
        cloneContainer.appendChild(clone);
        cloneContainer.style.top = rowRect.top + 'px';
        cloneContainer.style.left = rowRect.left + 'px';
        cloneContainer.style.width = rowRect.width + 'px';
        cloneContainer.style.height = rowRect.height + 'px';
        cloneContainer.style.transition = 'none'; 
        cloneContainer.style.transform = 'scale(1.02)';
        
        let isRight = row.classList.contains('right');
        let reactionTop = bubbleRect.top - 65; 
        let menuTop = bubbleRect.bottom + 12; 
        
        if (menuTop + 240 > window.innerHeight) {
            menuTop = bubbleRect.top - 250; 
            reactionTop = bubbleRect.bottom + 12; 
            actionMenu.style.transformOrigin = isRight ? "bottom right" : "bottom left";
            reactionPill.style.transformOrigin = isRight ? "top right" : "top left";
        } else {
            actionMenu.style.transformOrigin = isRight ? "top right" : "top left";
            reactionPill.style.transformOrigin = isRight ? "bottom right" : "bottom left";
        }

        reactionPill.style.top = reactionTop + 'px';
        actionMenu.style.top = menuTop + 'px';

        if (isRight) {
            reactionPill.classList.add('is-right'); // ✨ 告诉 CSS 尾巴要长在右边
            reactionPill.style.right = (window.innerWidth - bubbleRect.right) + 'px';
            reactionPill.style.left = 'auto';
            actionMenu.style.right = (window.innerWidth - bubbleRect.right) + 'px';
            actionMenu.style.left = 'auto';
        } else {
            reactionPill.classList.remove('is-right'); 
            reactionPill.style.left = bubbleRect.left + 'px';
            reactionPill.style.right = 'auto';
            actionMenu.style.left = bubbleRect.left + 'px';
            actionMenu.style.right = 'auto';
        }

        overlay.classList.add('active');
    },

    closeMsgMenu() {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('back');
        const overlay = document.getElementById('msg-menu-overlay');
        const bottomBar = document.getElementById('wxc-bottom');
        
        if(overlay) {
            overlay.classList.remove('active');
            overlay.classList.remove('replying'); 
        }
        if(bottomBar) bottomBar.classList.remove('reply-mode-active');
        
        this.replyingToMsg = null;
        const input = document.getElementById('wxc-input');
        if(input) input.placeholder = "iMessage · 信息";

        setTimeout(() => {
            const cloneContainer = document.getElementById('msg-menu-clone-container');
            if(cloneContainer) {
                cloneContainer.style.transition = 'none';
                cloneContainer.style.transform = 'scale(1)';
            }
        }, 300);
    }
};

window.ChatModule = ChatModule;
window.openWxChat = function(id) { ChatModule.openChat(id); };
window.closeWxChat = function() { ChatModule.closeChat(); };
window.sendWxMessage = function() { ChatModule.sendMessage(); };

document.addEventListener('DOMContentLoaded', () => {
    ChatModule.init();
});

function switchWxTabNew(tabName, element) {
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('click'); 
    document.querySelectorAll('.wx-nav-item').forEach(t => t.classList.remove('active'));
    element.classList.add('active');
    document.querySelectorAll('.wx-page').forEach(page => {
        page.classList.remove('active');
    });
    const targetPage = document.getElementById(`wx-tab-${tabName}`);
    if(targetPage) targetPage.classList.add('active');
}

document.addEventListener('DOMContentLoaded', () => {
    const wxcInput = document.getElementById('wxc-input');
    if (wxcInput) {
        wxcInput.addEventListener('focus', () => {
            setTimeout(() => {
                const msgArea = document.getElementById('wxc-message-area');
                if(msgArea) msgArea.scrollTop = msgArea.scrollHeight;
            }, 300); 
        });
    }
});

const originalOpenApp = window.openApp;
window.openApp = function(appName) {
    if(originalOpenApp) originalOpenApp(appName);
    if (appName === 'wechat') {
        const wxWindow = document.getElementById('app-window-wechat');
        if (wxWindow) {
            wxWindow.style.display = 'block';
            document.getElementById('wx-chat-detail').style.transform = 'translateX(100%)';
            document.querySelectorAll('.wx-page').forEach(page => page.classList.remove('background'));
        }
    }
}

ChatModule.openNewChatModal = function() {
    const modal = document.getElementById('story-modal');
    if (!modal) return;
    
    const contactGrid = document.getElementById('sc-contact-grid');
    const userGrid = document.getElementById('sc-user-grid');
    const charSelect = document.getElementById('sc-char-select');
    const userSelect = document.getElementById('sc-user-select');
    
    if(contactGrid) contactGrid.innerHTML = '';
    if(userGrid) userGrid.innerHTML = '';
    if(charSelect) charSelect.innerHTML = '';
    if(userSelect) userSelect.innerHTML = '';

    let firstContactId = null;

    if (userGrid && userSelect) {
        userSelect.innerHTML += `<option value="">-- 以旁观者/无设定进入 --</option>`;
        userGrid.innerHTML += `
            <div class="sc-c-item active" onclick="selectUserWidget(this, '')">
                <div class="sc-c-avatar-box">
                    <div class="sc-c-avatar upload-img" style="background-color: #f7f7f9; border: 1px dashed #ccc; display: flex; align-items: center; justify-content: center; font-size: 18px; color: #aaa;">✧</div>
                    <div class="sc-c-check"></div>
                </div>
                <div class="sc-c-name">旁观者</div>
            </div>
        `;
    }

    this.contacts.forEach(c => {
        if (c.type === 'user') {
            if (userGrid && userSelect) {
                userSelect.innerHTML += `<option value="${c.id}">${c.name}</option>`;
                userGrid.innerHTML += `
                    <div class="sc-c-item" onclick="selectUserWidget(this, '${c.id}')">
                        <div class="sc-c-avatar-box">
                            <div class="sc-c-avatar upload-img" style="background-image: url('${c.avatar}');"></div>
                            <div class="sc-c-check"></div>
                        </div>
                        <div class="sc-c-name" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:56px;">${c.name}</div>
                    </div>
                `;
            }
        } else {
            if(!firstContactId) firstContactId = c.id; 
            const isActive = c.id === firstContactId ? 'active' : '';
            if (contactGrid && charSelect) {
                charSelect.innerHTML += `<option value="${c.id}">${c.name}</option>`;
                contactGrid.innerHTML += `
                    <div class="sc-c-item ${isActive}" onclick="selectContactWidget(this, '${c.id}')">
                        <div class="sc-c-avatar-box">
                            <div class="sc-c-avatar upload-img" style="background-image: url('${c.avatar}');"></div>
                            <div class="sc-c-check"></div>
                        </div>
                        <div class="sc-c-name" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:56px;">${c.name}</div>
                    </div>
                `;
            }
        }
    });

    if (charSelect && firstContactId) charSelect.value = firstContactId;

    const contextInput = document.getElementById('sc-context-input');
    if (contextInput) contextInput.value = '';

    modal.classList.add('active');
};

window.selectContactWidget = function(element, id) {
    const grid = element.closest('.sc-contact-grid');
    if (grid) grid.querySelectorAll('.sc-c-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active'); 
    const select = document.getElementById('sc-char-select');
    if (select) select.value = id; 
};

window.selectUserWidget = function(element, id) {
    const grid = element.closest('.sc-contact-grid');
    if (grid) grid.querySelectorAll('.sc-c-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active'); 
    const select = document.getElementById('sc-user-select');
    if (select) select.value = id; 
};