/* ==========================================================================
   ✨ 1. 核心引擎：超级大仓库 (IndexedDB)
   ========================================================================== */
const DB_NAME = 'MyPhoneOS_Database';
let db;

function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = (e) => {
            db = e.target.result;
            if (!db.objectStoreNames.contains('dataStore')) {
                db.createObjectStore('dataStore'); 
            }
        };
        request.onsuccess = (e) => {
            db = e.target.result;
            resolve();
        };
        request.onerror = (e) => reject(e.target.error);
    });
}

function saveData(key, value) {
    if (!db) return;
    const tx = db.transaction('dataStore', 'readwrite');
    tx.objectStore('dataStore').put(value, key);
}

function loadData(key, callback) {
    if (!db) return;
    const tx = db.transaction('dataStore', 'readonly');
    const req = tx.objectStore('dataStore').get(key);
    req.onsuccess = () => {
        if (req.result !== undefined) callback(req.result);
        else callback(null); 
    };
}

/* ==========================================================================
   🚀 2. 桌面数据与全局应用库 (Master Registry)
   ========================================================================== */
// 🌟 宇宙总应用库
const masterAppRegistry = [
    { id: 'appstore', type: 'app', name: 'App Store', icon: 'url(https://i.postimg.cc/25qkz1zs/wu-biao-ti147-20260501105715.png)', undeletable: true },
    { id: 'safari', type: 'app', name: 'Safari', icon: 'url(https://i.postimg.cc/sDHRFw7Y/无标题119_20260117103533.png)' },
    { id: 'kugou', type: 'app', name: '酷狗音乐', icon: 'url(https://i.postimg.cc/J4YWwPZb/无标题119_20260117103559.png)' },
    { id: 'memo', type: 'app', name: '备忘录', icon: 'url(https://i.postimg.cc/YqQc9gbz/wu-biao-ti124-20260209110952.png)' },
    { id: 'xiaohongshu', type: 'app', name: '小红书', icon: 'url(https://i.postimg.cc/yY0qd9vr/wu-biao-ti124-20260209111026.png)' },
    { id: 'alipay', type: 'app', name: 'Alipay', icon: 'url(https://i.postimg.cc/Kv8ysdkp/wu-biao-ti119-20260117103413.png)' },
    { id: 'instagram', type: 'app', name: 'Instagram', icon: 'url(https://i.postimg.cc/xT53YS6L/wu-biao-ti136-20260218150946.png)' },
    { id: 'findmy', type: 'app', name: '查找', icon: 'url(https://i.postimg.cc/FsY1KCpF/无标题119_20260117234051.png)' },
    { id: 'family', type: 'app', name: '家庭', icon: 'url(https://i.postimg.cc/28wQ4QFJ/无标题124_20260209131952.png)' },
    { id: 'photos', type: 'app', name: '相册', icon: 'url(https://i.postimg.cc/xCZd1nbx/wu-biao-ti119-20260117101708.png)' },
    { id: 'douyin', type: 'app', name: '抖音', icon: 'url(https://i.postimg.cc/nchtw6jd/wu-biao-ti119-20260117103441.png)' },
    { id: 'settings', type: 'app', name: '设置', icon: 'url(https://i.postimg.cc/85YCzNr0/wu-biao-ti119-20260117101553.png)' },
    { id: 'contacts', type: 'app', name: '通讯录', icon: 'url(https://i.postimg.cc/mDTWfrYB/wu-biao-ti124-20260209111417.png)' },
    { id: 'edge', type: 'app', name: 'edge', icon: 'url(https://i.postimg.cc/V6zPQNjZ/wu-biao-ti124-20260209111457.png)' },
    { id: 'icity', type: 'app', name: 'icity', icon: 'url(https://i.postimg.cc/V6zPQNjD/wu-biao-ti124-20260209111551.png)' },
    { id: 'youtube', type: 'app', name: 'YouTube', icon: 'url(https://i.postimg.cc/rp12P4tR/wu-biao-ti124-20260209111832.png)' },
    { id: 'x', type: 'app', name: 'X', icon: 'url(https://i.postimg.cc/LXmFKszV/wu-biao-ti124-20260209111803.png)' },
    { id: 'wechat', type: 'app', name: '微信', icon: 'url(https://i.postimg.cc/HxnxmVjP/wu-biao-ti119-20260117102207.png)' },
    { id: 'qq', type: 'app', name: 'QQ', icon: 'url(https://i.postimg.cc/QtCtDHVz/wu-biao-ti119-20260117102253.png)' },
    { id: 'messages', type: 'app', name: '信息', icon: 'url(https://i.postimg.cc/Y9097hjD/wu-biao-ti119-20260117102401.png)' },
    { id: 'phone', type: 'app', name: '电话', icon: 'url(https://i.postimg.cc/k4G4CBDp/wu-biao-ti119-20260117102457.png)' }
];

const defaultDesktopLayout = masterAppRegistry.filter(app => !['wechat','qq','messages','phone'].includes(app.id));

const defaultDockLayout = [
    { id: 'wechat', type: 'app', name: '微信', icon: 'url(https://i.postimg.cc/HxnxmVjP/wu-biao-ti119-20260117102207.png)' },
    { id: 'qq', type: 'app', name: 'QQ', icon: 'url(https://i.postimg.cc/QtCtDHVz/wu-biao-ti119-20260117102253.png)' },
    { id: 'messages', type: 'app', name: '信息', icon: 'url(https://i.postimg.cc/Y9097hjD/wu-biao-ti119-20260117102401.png)' },
    { id: 'phone', type: 'app', name: '电话', icon: 'url(https://i.postimg.cc/k4G4CBDp/wu-biao-ti119-20260117102457.png)' }
];

const widgetTemplates = [
    // --- 🏷️ 小组件 (2x2) ---
    { id: 'w_photo', type: 'widget', size: '2x2', name: 'iScreen 照片', content: '<div class="big-photo-widget upload-img"><div class="photo-tag edit-text">Focus</div><div class="tw-bottom-label">iScreen</div></div>' },
    
    // ✨ 1:1 细节还原：双层气泡防沉迷认证 (纯 SVG)
    { id: 'w_captcha', type: 'widget', size: '2x2', name: '人机验证小组件', content: '<div class="w-captcha"><div class="w-cap-top"><div class="w-cap-chk"></div><div class="w-cap-lbl edit-text">I\'m not a robot</div></div><div class="w-cap-bottom"><div class="w-cap-row-inp"><div class="w-cap-inp edit-text">Type what u see</div><div class="w-cap-btn">Verify</div></div><div class="w-cap-img-row"><div class="w-cap-img upload-img"></div><div class="w-cap-tools"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 1 0 2.63-6.37L21 8"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-4h3v2z"/><path d="M3 19a2 2 0 0 0 2 2h1v-4H3v2z"/></svg></div></div></div><div class="tw-bottom-label">Top Widgets⁺</div></div>' },

    // ✨ 新增：[2x2] 重新制作的 Ins 韩系消息列表 (完美防溢出)
    { id: 'w_ins_msg_list_2x2', type: 'widget', size: '2x2', name: 'Ins 消息列表', content: '<div class="w-msglist-2x2"><div class="w-msglist-header-2x2"><div class="w-msglist-title-2x2">Notification Center</div><div class="w-msglist-close-2x2"><svg viewBox="0 0 24 24" width="10" height="10" stroke="#888" stroke-width="2" fill="none"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></div></div><div class="w-msglist-body-2x2"><div class="w-msglist-item-2x2"><div class="w-msglist-time-2x2 edit-text">Just</div><div class="w-msglist-av-wrap-2x2"><div class="w-msglist-av-2x2 upload-img"></div><div class="w-msglist-badge-2x2">99+</div></div><div class="w-msglist-content-2x2"><div class="w-msglist-name-2x2 edit-text">[置顶]Doris 聊天室</div><div class="w-msglist-desc-2x2 edit-text">：傳送7条 ...</div></div></div><div class="w-msglist-divider-2x2"></div><div class="w-msglist-item-2x2"><div class="w-msglist-time-2x2 edit-text">2mins ago</div><div class="w-msglist-av-wrap-2x2"><div class="w-msglist-av-2x2 upload-img"></div><div class="w-msglist-dot-2x2"><div></div></div></div><div class="w-msglist-content-2x2"><div class="w-msglist-name-2x2 edit-text">:: :: 波-点-窗口</div><div class="w-msglist-desc-2x2 edit-text">[图片] DOLL - 1.0</div></div></div></div></div>' },

    // --- 🏷️ 中组件 (4x2) ---
    // ✨ 新增：[4x2] 韩系记录
    { id: 'w_ins_record_4x2', type: 'widget', size: '4x2', name: 'Ins 韩系记录', content: '<div class="w-record-4x2"><div class="w-rec-header-4x2"><div class="w-rec-back-4x2"><svg viewBox="0 0 24 24" width="16" height="16" stroke="#ccc" stroke-width="2" fill="none"><path d="M15 18l-6-6 6-6"/></svg></div><div class="w-rec-title-4x2 edit-text">Nneow . Dairy</div><svg viewBox="0 0 24 24" width="16" height="16" fill="#ccc"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg></div><div class="w-rec-body-4x2"><div class="w-rec-av-4x2 upload-img"></div><div class="w-rec-info-4x2"><div class="w-rec-name-4x2 edit-text">小冷庭雨</div><div class="w-rec-quote-4x2 edit-text">Love is always stronger than pain</div></div></div><div class="w-rec-meta-4x2"><svg viewBox="0 0 24 24" width="10" height="10" stroke="#ccc" stroke-width="2" fill="none"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg><span class="edit-text">2026-05-01 23:14:51</span></div><div class="w-rec-divider-4x2"></div><div class="w-rec-footer-4x2"><div class="w-rec-action-4x2"><svg viewBox="0 0 24 24" width="14" height="14" stroke="#888" stroke-width="1.5" fill="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg> 喜欢</div><div class="w-rec-action-4x2"><svg viewBox="0 0 24 24" width="14" height="14" stroke="#888" stroke-width="1.5" fill="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg> 收藏</div><div class="w-rec-action-4x2"><svg viewBox="0 0 24 24" width="14" height="14" stroke="#888" stroke-width="1.5" fill="none"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg> 分享</div></div></div>' },

    // --- 🏷️ 大组件 (4x4) ---
    { id: 'w_moment_post', type: 'widget', size: '4x4', name: '瞬间动态', content: '<div class="w-moments"><div class="w-mo-top"><span class="edit-text">日子分两种 想你和想见你</span><span class="edit-text">幸福中...</span></div><div class="w-mo-img upload-img"></div><div class="w-mo-footer"><div class="w-mo-av upload-img"></div><div class="w-mo-content"><div class="w-mo-name edit-text">@xiaoyan</div><div class="w-mo-text edit-text">请你一直留在我的生命里... #幸福 #你我</div></div><div class="w-mo-heart">♥</div></div><div class="tw-bottom-label">Top Widgets⁺</div></div>' },
    
    // ✨ 1:1 细节还原：ins风主页 (完美重构图2原生结构，告别渲染Bug)
    { id: 'w_profile_44', type: 'widget', size: '4x4', name: 'ins风主页', content: '<div class="w-prof-cover"><div class="w-pc-bg upload-img"></div><div class="w-pc-card"><div class="w-pc-avatar upload-img"></div><div class="w-pc-name edit-text" placeholder="写点什么...">ゆるくして～～˘⦁㉨⦁˘！！</div><div class="w-pc-handle edit-text" placeholder="写点什么...">@JinHuan</div><div class="w-pc-desc edit-text" placeholder="写点什么...">ʚ(๑´༥`๑)ɞ masitdaaa…</div><div class="w-pc-pin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg><span class="edit-text">圣诞岛</span></div></div><div class="tw-bottom-label">Top Widgets⁺</div></div>' },

    // Doris 记录
    { id: 'w_doris_rec', type: 'widget', size: '4x4', name: '记录下我们的一切', content: '<div class="drw-widget" style="background: linear-gradient(to bottom, var(--drw-top-color, #e5e5ea) 0%, var(--drw-top-color, #e5e5ea) 35%, #ffffff 65%, #ffffff 100%);"><img src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\'/%3E" onload="let id = this.closest(\'.drag-item\').dataset.id; let c = localStorage.getItem(\'drw_bg_\'+id); if(c) this.parentElement.style.setProperty(\'--drw-top-color\', c);" style="display:none;"><input type="color" class="drw-color-picker" onchange="let id = this.closest(\'.drag-item\').dataset.id; this.parentElement.style.setProperty(\'--drw-top-color\', this.value); localStorage.setItem(\'drw_bg_\'+id, this.value);"><div class="drw-header" style="pointer-events:none;"><div class="drw-btn-circle" style="pointer-events:auto;">←</div><div class="drw-btn-circle" style="pointer-events:auto;">⌂</div><div class="drw-tag-pill edit-text" style="pointer-events:auto;">#记录你有关的萌点</div></div><div class="drw-song-bar"><div class="drw-song-img upload-img"></div><div class="drw-song-info"><div class="drw-song-name edit-text">moment …ㅠ ㅅ ㅠ</div><div class="drw-song-sub edit-text">什么都淡淡的 有人捅我一刀 唉 痛。</div></div><div class="drw-song-close">×</div></div><div class="drw-input-bar"><div class="drw-input-text edit-text">( 𓏼˙ ᴥ ˙𓏼 )：HiiiiHellovo…</div><div class="drw-input-arrow">↑</div></div><div class="drw-grid"><div class="drw-grid-item upload-img"><div class="drw-img-text edit-text">love</div></div><div class="drw-grid-item upload-img"></div><div class="drw-grid-item upload-img"><svg viewBox="0 0 24 24" width="28" height="28" stroke="#ccc" stroke-width="2" fill="none" style="pointer-events:none;"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg></div></div><div class="drw-footer"><div class="drw-foot-pill edit-text">❐ 3Pics</div><div class="drw-foot-pill edit-text">· ㅈ ·</div></div><div class="tw-bottom-label">Top Widgets⁺</div></div>' },
    
    // ✨ 1:1 细节还原：情侣电台 (SVG 连线与纯净控件)
    { id: 'w_couple_music', type: 'widget', size: '4x4', name: '一起听', content: '<div class="w-couple-music"><svg class="w-cm-svg-line" viewBox="0 0 100 50" preserveAspectRatio="none"><path d="M10,40 Q50,-10 90,40" fill="none" stroke="#111" stroke-width="1.5"/><circle cx="10" cy="40" r="2.5" fill="#111"/><circle cx="90" cy="40" r="2.5" fill="#111"/></svg><div class="w-cm-bubbles"><div class="w-cm-bubble edit-text">つw<。</div><div class="w-cm-bubble edit-text">๑θ~θ๑</div></div><div class="w-cm-avatars"><div class="w-cm-av upload-img"></div><div class="w-cm-av upload-img"><div class="w-cm-badge">1</div></div></div><div class="w-cm-text edit-text">总而言之你非常可爱</div><div class="w-cm-player"><div class="w-cmp-top"><div class="w-cmp-title edit-text">同花顺</div><div class="w-cmp-wave"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h4l3-7 4 14 3-7h4"/></svg></div></div><div class="w-cmp-sub edit-text">林俱玉</div><div class="w-cmp-prog"><div class="w-cmp-fill"></div></div><div class="w-cmp-time"><span>1:26</span><span>3:48</span></div><div class="w-cmp-ctrls"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" stroke-width="3"/></svg><svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" stroke-width="3"/></svg><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></div></div><div class="tw-bottom-label">Top Widgets⁺</div></div>' },
    
    // ✨ [4x4] Ins 韩系灰 X-面板 
    { id: 'w_ins_xpanel', type: 'widget', size: '4x4', name: 'Ins 韩系灰 X-面板', content: '<div class="w-xpanel"><div class="w-xpanel-header"><div class="w-xpanel-back">← Edit</div><div class="w-xpanel-time edit-text">23:15</div><svg viewBox="0 0 24 24" width="16" height="16" fill="#111"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></div><div class="w-xpanel-profile"><div class="w-xpanel-av-wrap"><div class="w-xpanel-badge edit-text">zhOuO</div><div class="w-xpanel-av upload-img"></div></div><div class="w-xpanel-stats"><div class="w-xpanel-stat"><span class="edit-text">5月</span><span class="sub">Posts</span></div><div class="w-xpanel-stat"><span class="edit-text">2026年</span><span class="sub">Followers</span></div><div class="w-xpanel-stat"><span class="edit-text">01日</span><span class="sub">Following</span></div></div></div><div class="w-xpanel-link"><span class="w-xpanel-url"><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2.5" fill="none"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg><span class="edit-text">nagano.com</span></span><span class="w-xpanel-date edit-text">2026年05月01日</span></div><div class="w-xpanel-tabs"><div class="w-xpanel-tab">home</div><div class="w-xpanel-tab">message</div><div class="w-xpanel-tab-icon"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#555" stroke-width="2.5"><path d="M5 12.55a11 11 0 0 1 14.08 0"></path><path d="M1.42 9a16 16 0 0 1 21.16 0"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg></div></div><div class="w-xpanel-friends"><div class="w-xpanel-friend"><div class="w-xpanel-fav upload-img"></div><div class="edit-text">冷脸萌</div></div><div class="w-xpanel-friend"><div class="w-xpanel-fav upload-img"></div><div class="edit-text">baby</div></div><div class="w-xpanel-friend"><div class="w-xpanel-fav upload-img"></div><div class="edit-text">ENFP</div></div><div class="w-xpanel-friend"><div class="w-xpanel-fav upload-img"></div><div class="edit-text">白羊座</div></div></div><div class="w-xpanel-msgs"><div class="w-xpanel-msg edit-text">我实在可爱 有点脾气怎么了^v^</div><div class="w-xpanel-msg edit-text">你的可爱和忧郁我照单全收</div></div></div>' },

    // ✨ [4x4] Ins 日记灵动面板
    { id: 'w_ins_diary', type: 'widget', size: '4x4', name: 'Ins 日记灵动面板', content: '<div class="w-diary"><div class="w-diary-header"><div class="w-diary-back">&lt; <span class="edit-text">DorisWorld</span></div><svg viewBox="0 0 24 24" width="16" height="16" fill="#aaa"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg></div><div class="w-diary-station"><div><div class="w-diary-title edit-text">Next Station</div><div class="w-diary-sub edit-text">Shibuya</div></div><div class="w-diary-av upload-img"></div></div><div class="w-diary-quote edit-text">: Do the sky knows everything?<br>-A bird could give you answer<br>@D under 25°celsiu</div><div class="w-diary-meta"><div class="w-diary-tag edit-text">#MyJournal</div><div class="w-diary-date edit-text">✎ 2026-05-01</div></div><div class="w-diary-note edit-text"><div class="w-diary-line"></div>#reflex arc 对于反射弧的基准：\'\'<br>是否传入神经末梢■ (spinal cord/interneuron),</div><div class="w-diary-bottom"><div class="w-diary-pw edit-text">PhotoWall</div><div class="w-diary-pw-sub edit-text">/日常記錄 =ω=...</div><div class="w-diary-grid"><div class="w-diary-img upload-img"></div><div class="w-diary-img upload-img"></div><div class="w-diary-img upload-img"></div><div class="w-diary-img upload-img"></div></div></div></div>' },

    // ✨ [4x4] Ins 桌面相册
    { id: 'w_ins_album_record', type: 'widget', size: '4x4', name: 'Ins 桌面相册', content: '<div class="w-album"><div class="w-album-header"><div class="w-album-btn"><svg viewBox="0 0 24 24" width="14" height="14" stroke="#888" stroke-width="2" fill="none"><path d="M15 18l-6-6 6-6"/></svg></div><div class="w-album-actions"><div class="w-album-btn-text">选择</div><div class="w-album-btn"><svg viewBox="0 0 24 24" width="14" height="14" fill="#888"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></div></div></div><div class="w-album-title-area"><div class="w-album-title edit-text">DorisWorld</div><div class="w-album-count"><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg><span class="edit-text">6个项目</span></div></div><div class="w-album-grid"><div class="w-album-img upload-img"></div><div class="w-album-img upload-img"></div><div class="w-album-img upload-img"></div><div class="w-album-img upload-img"></div><div class="w-album-img upload-img"></div><div class="w-album-add"><svg viewBox="0 0 24 24" width="24" height="24" stroke="#ddd" stroke-width="1.5" fill="none"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></div></div><div class="w-album-footer"><div class="w-album-btn"><svg viewBox="0 0 24 24" width="12" height="12" stroke="#888" stroke-width="2" fill="none"><polyline points="17 1 21 5 17 9"></polyline><line x1="3" y1="5" x2="21" y2="5"></line><polyline points="7 23 3 19 7 15"></polyline><line x1="21" y1="19" x2="3" y2="19"></line></svg></div><div class="w-album-tabs"><div class="w-album-tab active">照片</div><div class="w-album-tab">影片</div></div><div class="w-album-btn"><svg viewBox="0 0 24 24" width="12" height="12" fill="#888"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg></div></div></div>' }
];

/* ==========================================================================
   4. 系统 UI 交互引擎 (删除、组件库、App Store)
   ========================================================================== */

window.deleteItem = function(event, el) {
    event.stopPropagation(); 
    const isDock = el.closest('.dock');
    el.remove();
    saveLayouts();
    
    if (isDock) {
        renderDock();
    } else {
        renderDesktop(); 
    }
    if(navigator.vibrate) navigator.vibrate(50);
}

window.openWidgetPanel = function() {
    let overlay = document.getElementById('widget-panel-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'widget-panel-overlay';
        overlay.className = 'widget-panel-overlay';
        overlay.innerHTML = `
            <div class="widget-panel" id="widget-panel">
                <div class="wp-handle"></div>
                <div class="wp-title-box">
                    <div class="wp-title">添加小组件 ✧</div>
                    <div class="wp-sub">Select widgets to customize your home</div>
                </div>
                <div class="wp-tabs-container">
                    <div class="tab-slider" id="tab-slider"></div>
                    <div class="wp-tab active" onclick="switchTab(0, 'all')">全部</div>
                    <div class="wp-tab" onclick="switchTab(1, '4x4')">大(4x4)</div>
                    <div class="wp-tab" onclick="switchTab(2, '4x2')">中(4x2)</div>
                    <div class="wp-tab" onclick="switchTab(3, '2x2')">小(2x2)</div>
                </div>
                <div class="widget-library-list" id="widget-library-list"></div>
            </div>
        `;
        document.body.appendChild(overlay);
        overlay.onclick = (e) => { if(e.target === overlay) closeWidgetPanel(); };
    }
    
    window.switchTab(0, 'all'); 
    overlay.style.display = 'flex';
    setTimeout(() => document.getElementById('widget-panel').classList.add('active'), 10);
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
};

window.switchTab = function(index, size) {
    const slider = document.getElementById('tab-slider');
    if(slider) slider.style.transform = `translateX(${index * 100}%)`;
    
    document.querySelectorAll('.wp-tab').forEach((t, i) => {
        if(i === index) t.classList.add('active');
        else t.classList.remove('active');
    });

    renderWidgetList(size);
    if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
};

window.renderWidgetList = function(filterSize) {
    const list = document.getElementById('widget-library-list');
    list.innerHTML = '';
    const filtered = widgetTemplates.filter(w => filterSize === 'all' || w.size === filterSize);

    filtered.forEach(w => {
        const card = document.createElement('div');
        card.className = 'wp-item-card';
        let scalerStyle = 'width: 100%; height: 160px;'; 
        if (w.size === '2x2') scalerStyle = 'width: 140px; height: 140px; transform: scale(0.9);';
        if (w.size === '4x4') scalerStyle = 'width: 100%; height: 300px; transform: scale(0.7);';
        if (w.size === '4x2') scalerStyle = 'width: 100%; height: 150px; transform: scale(0.85);';

        card.innerHTML = `
            <div class="wp-preview-container">
                <div class="wp-preview-scaler" style="${scalerStyle}">
                    ${w.content}
                </div>
            </div>
            <div class="wp-info-row">
                <div><div class="wp-name">${w.name}</div><div class="wp-size">${w.size}</div></div>
                <button class="wp-add-btn">＋ 添加</button>
            </div>
        `;
        card.onclick = () => addWidgetToDesktop(w);
        list.appendChild(card);
    });
};

window.closeWidgetPanel = function() {
    document.getElementById('widget-panel').classList.remove('active');
    setTimeout(() => document.getElementById('widget-panel-overlay').style.display = 'none', 400);
}

window.addWidgetToDesktop = function(widgetTemplate) {
    const wrapper = document.getElementById('desktop-wrapper');
    const width = wrapper.clientWidth || window.innerWidth;
    const pageIndex = Math.round(wrapper.scrollLeft / width); 
    
    loadData('desktop_layout', (layout) => {
        const currentLayout = layout || defaultDesktopLayout;
        
        let currentUnits = 0, targetIndex = 0, pIndex = 0;
        for(let i=0; i<currentLayout.length; i++) {
            let units = 1;
            if (currentLayout[i].size === '2x2') units = 4;
            if (currentLayout[i].size === '4x2') units = 8;
            if (currentLayout[i].size === '4x4') units = 16;
            
            if (currentUnits + units > 24) { pIndex++; currentUnits = units; } 
            else { currentUnits += units; }
            if (pIndex === pageIndex) { targetIndex = i; break; }
        }
        if (pIndex < pageIndex) targetIndex = currentLayout.length;

        // ✨ 重点：通过 Date.now() 赋予每个新组件唯一 ID！
        const newWidget = { ...widgetTemplate, id: widgetTemplate.id + '_' + Date.now() };
        currentLayout.splice(targetIndex, 0, newWidget);
        
        saveData('desktop_layout', currentLayout);
        renderDesktop(); 
        
        closeWidgetPanel();
        if(navigator.vibrate) navigator.vibrate(50);
    });
}

// 🛒 App Store 逻辑
window.openAppStore = function() {
    if(isDesktopEditMode) return;
    document.getElementById('app-window-appstore').style.display = 'flex';
    renderAppStore();
    
    const storeWindow = document.getElementById('app-window-appstore');
    if (storeWindow) {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        storeWindow.classList.remove('closing');
        storeWindow.classList.add('opening');
    }
};

window.renderAppStore = function() {
    const asList = document.getElementById('as-list');
    asList.innerHTML = '';
    
    loadData('desktop_layout', (dLayout) => {
        loadData('dock_layout', (dkLayout) => {
            const currentIds = new Set([...(dLayout||defaultDesktopLayout).map(a=>a.id), ...(dkLayout||defaultDockLayout).map(a=>a.id)]);
            
            masterAppRegistry.forEach(app => {
                if (app.id === 'appstore') return; 
                const isInstalled = currentIds.has(app.id);
                
                const el = document.createElement('div');
                el.className = 'as-item';
                el.innerHTML = `
                    <div class="as-icon" style="background-image: ${app.icon}"></div>
                    <div class="as-info">
                        <div class="as-name">${app.name}</div>
                        <div class="as-desc">${app.type === 'app' ? '原生应用' : '实用工具'}</div>
                    </div>
                    <button class="as-btn ${isInstalled ? 'open' : ''}" id="as-btn-${app.id}" onclick="handleAppStoreAction('${app.id}', ${isInstalled})">
                        ${isInstalled ? '打开' : '获取'}
                    </button>
                `;
                asList.appendChild(el);
            });
        });
    });
}

window.handleAppStoreAction = function(appId, isInstalled) {
    if (isInstalled) { openApp(appId); return; }
    
    const btn = document.getElementById(`as-btn-${appId}`);
    btn.innerHTML = ''; btn.classList.add('downloading'); 
    
    setTimeout(() => {
        const appData = masterAppRegistry.find(a => a.id === appId);
        loadData('desktop_layout', (layout) => {
            const currentLayout = layout || defaultDesktopLayout;
            currentLayout.push(appData); 
            saveData('desktop_layout', currentLayout);
            
            btn.classList.remove('downloading'); btn.classList.add('open');
            btn.innerText = '打开';
            btn.onclick = () => handleAppStoreAction(appId, true);
            renderDesktop(); 
        });
    }, 1500); 
}

/* ==========================================================================
   🖼️ 5. 桌面渲染引擎 (带滑动记忆防护)
   ========================================================================== */
function createNewPage() {
    const page = document.createElement('div');
    page.className = 'desktop-page';
    return page;
}

function renderDesktop() {
    const wrapper = document.getElementById('desktop-wrapper');
    if(!wrapper) return;
    
    const savedScrollLeft = wrapper.scrollLeft; 
    
    loadData('desktop_layout', (savedLayout) => {
        wrapper.innerHTML = ''; 
        
        const layout = savedLayout || defaultDesktopLayout;
        let pages = [];
        let currentPage = [];
        let currentUnits = 0;

        layout.forEach(item => {
            let units = 1;
            if (item.size === '2x2') units = 4;
            if (item.size === '4x2') units = 8;
            if (item.size === '4x4') units = 16; 

            if (currentUnits + units > 24) {
                while(currentUnits < 24) {
                    currentPage.push({ id: 'empty_' + Math.random().toString(36).substr(2, 9), type: 'empty', size: '1x1' });
                    currentUnits++;
                }
                pages.push(currentPage);
                currentPage = [];
                currentUnits = 0;
            }
            currentPage.push(item);
            currentUnits += units;
        });

        while(currentUnits < 24) {
            currentPage.push({ id: 'empty_' + Math.random().toString(36).substr(2, 9), type: 'empty', size: '1x1' });
            currentUnits++;
        }
        pages.push(currentPage);

        pages.forEach(pageItems => {
            const pageDiv = createNewPage();
            pageItems.forEach(item => {
                const el = document.createElement('div');
                el.className = `drag-item grid-item-${item.size || '1x1'}`;
                
                if (item.type === 'empty') el.classList.add('empty-slot'); 
                if (item.undeletable) el.classList.add('undeletable');
                
                el.dataset.id = item.id;
                el.dataset.info = JSON.stringify(item);
                
                if (item.type === 'app') {
                    el.innerHTML = `
                        <div class="delete-badge" onclick="deleteItem(event, this.parentElement)"></div>
                        <div class="app-icon" style="background-image: ${item.icon}"></div>
                        <div class="app-name">${item.name || ''}</div>
                    `;
                    el.onclick = () => { if(item.id === 'appstore') openAppStore(); else openApp(item.id); };
                } else if (item.type === 'widget') {
                    el.innerHTML = `<div class="delete-badge" onclick="deleteItem(event, this.parentElement)"></div>` + item.content;
                }
                
                pageDiv.appendChild(el);
            });
            wrapper.appendChild(pageDiv);
        });

        const addPageBtnDiv = document.createElement('div');
        addPageBtnDiv.className = 'add-page-container';
        addPageBtnDiv.innerHTML = `<div class="add-page-btn" onclick="addNewBlankPage()">＋ 新增一页</div>`;
        wrapper.appendChild(addPageBtnDiv);

        wrapper.scrollLeft = savedScrollLeft;

        bindDynamicEvents();
        updateDesktopDots(wrapper);

        if (typeof isDesktopEditMode !== 'undefined' && isDesktopEditMode) {
            document.querySelectorAll('.desktop-page').forEach(el => el.classList.add('edit-mode'));
        }
    });
}

function renderDock() {
    const dock = document.getElementById('dockGrid');
    if (!dock) return;
    dock.innerHTML = ''; 
    
    loadData('dock_layout', (savedLayout) => {
        const layout = savedLayout || defaultDockLayout;
        layout.forEach(item => {
            const el = document.createElement('div');
            el.className = 'app-item drag-item';
            el.style.marginBottom = '0';
            el.dataset.id = item.id;
            el.dataset.info = JSON.stringify(item);
            el.onclick = () => openApp(item.id); 

            el.innerHTML = `
                <div class="delete-badge" onclick="deleteItem(event, this.parentElement)"></div>
                <div class="app-icon" style="background-image: ${item.icon}"></div>
                <div class="app-name">${item.name || ''}</div>
            `;
            dock.appendChild(el);
        });

        if (isDesktopEditMode) {
            dock.classList.add('edit-mode');
        }
    });
}

window.updateDesktopDots = function(element) {
    const scrollLeft = element.scrollLeft;
    const width = element.clientWidth;
    if(width === 0) return;
    const pageIndex = Math.round(scrollLeft / width);

    const pagesCount = document.querySelectorAll('.desktop-page').length;
    
    let footer = document.querySelector('.desktop-footer-controls');
    if(!footer) {
        footer = document.createElement('div');
        footer.className = 'desktop-footer-controls';
        footer.innerHTML = `<div class="desktop-pagination"></div>`;
        document.getElementById('phoneScreen').appendChild(footer);
    }
    
    const paginationDiv = footer.querySelector('.desktop-pagination');

    if (paginationDiv.children.length !== pagesCount) {
        paginationDiv.innerHTML = '';
        for(let i=0; i<pagesCount; i++) {
            const dot = document.createElement('div');
            dot.className = 'd-dot';
            paginationDiv.appendChild(dot);
        }
    }
    
    document.querySelectorAll('.d-dot').forEach((dot, index) => {
        if (index === pageIndex) dot.classList.add('active');
        else dot.classList.remove('active');
    });
}

window.addNewBlankPage = function() {
    const wrapper = document.getElementById('desktop-wrapper');
    const newPage = createNewPage();

    for(let i=0; i<24; i++) {
        const item = { id: 'empty_' + Math.random().toString(36).substr(2, 9), type: 'empty', size: '1x1' };
        const el = document.createElement('div');
        el.className = 'drag-item grid-item-1x1 empty-slot';
        el.dataset.id = item.id;
        el.dataset.info = JSON.stringify(item);
        newPage.appendChild(el);
    }
    
    const addBtnContainer = document.querySelector('.add-page-container');
    wrapper.insertBefore(newPage, addBtnContainer);

    initDesktopDrag(); 

    if (isDesktopEditMode) {
        sortableInstances.forEach(inst => inst.option("disabled", false));
    }

    saveLayouts(); 
    updateDesktopDots(wrapper);
    newPage.scrollIntoView({ behavior: 'smooth' });
}

function saveLayouts() {
    const newDesktopLayout = [];
    let currentUnits = 0; 
    document.querySelectorAll('.desktop-page .drag-item').forEach(el => {
        if (el.dataset.info) {
            const item = JSON.parse(el.dataset.info);
            
            let units = 1;
            if (item.size === '2x2') units = 4;
            if (item.size === '4x2') units = 8;
            if (item.size === '4x4') units = 16;

            if (currentUnits + units > 24) {
                if (item.type === 'empty') return; 
                else {
                    currentUnits = units; 
                    newDesktopLayout.push(item);
                }
            } else {
                currentUnits += units;
                newDesktopLayout.push(item);
            }
        }
    });

    saveData('desktop_layout', newDesktopLayout);

    const newDockLayout = [];
    document.querySelectorAll('.dock .drag-item').forEach(el => {
        if (el.dataset.info) newDockLayout.push(JSON.parse(el.dataset.info));
    });
    saveData('dock_layout', newDockLayout);
}

function bindDynamicEvents() {
    restoreAllMemory();
    setupImageUploads();
    setupTextEditing();
    initDesktopDrag();
    setupLongPressToEdit();
}

/* ==========================================================================
   ⚙️ 6. 系统初始化启动 (DOMContentLoaded)
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    initDB().then(() => {
        renderDesktop();
        renderDock();
    }).catch(err => console.error("数据库初始化失败:", err));

    function updateTime() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const clock = document.getElementById('clock');
        if(clock) clock.innerText = `${hours}:${minutes}`;
    }
    setInterval(updateTime, 1000);
    updateTime();
});

/* ==========================================================================
   🤏 7. 拖拽系统与长按编辑引擎 (SortableJS 驱动)
   ========================================================================== */
let sortableInstances = [];
let longPressTimer;
let isDesktopEditMode = false;
let edgeScrollTimer = null; 

function initDesktopDrag() {
    if (typeof Sortable === 'undefined') return;

    sortableInstances.forEach(inst => inst.destroy());
    sortableInstances = [];

    const baseConfig = {
        animation: 400,        
        easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", 
        swapThreshold: 0.5, 
        invertSwap: true,  
        delay: 500, // 防误触核心
        delayOnTouchOnly: true,
        touchStartThreshold: 5,
        fallbackOnBody: true, 
        scroll: false, 
        ghostClass: 'ios-drag-ghost',
        dragClass: 'ios-drag-chosen',
        disabled: typeof isDesktopEditMode !== 'undefined' ? !isDesktopEditMode : true, 
        
        onStart: function () {
            if(typeof isDesktopEditMode !== 'undefined' && !isDesktopEditMode) enterEditMode();
            document.addEventListener('touchmove', handleEdgeScroll, { passive: false });
        },
        onEnd: function () {
            document.removeEventListener('touchmove', handleEdgeScroll);
            if (typeof edgeScrollTimer !== 'undefined' && edgeScrollTimer) {
                clearTimeout(edgeScrollTimer);
                edgeScrollTimer = null;
            }
            saveLayouts();
            setTimeout(() => {
                if(typeof renderDesktop === 'function') renderDesktop();
                if(typeof renderDock === 'function') renderDock();
            }, 10);
        }
    };
    document.querySelectorAll('.desktop-page').forEach(grid => {
        const config = Object.assign({}, baseConfig);
        config.group = 'desktop-apps';
        sortableInstances.push(new Sortable(grid, config));
    });

    const dock = document.getElementById('dockGrid');
    if (dock) {
        const dockConfig = Object.assign({}, baseConfig);
        dockConfig.group = {
            name: 'desktop-apps',
            put: function (to) {
                const realItems = Array.from(to.el.children).filter(el => 
                    !el.classList.contains('sortable-ghost') && !el.classList.contains('sortable-drag')
                );
                return realItems.length < 4; 
            }
        };
        sortableInstances.push(new Sortable(dock, dockConfig));
    }
}

function handleEdgeScroll(e) {
    const touch = e.touches[0];
    const clientX = touch.clientX;
    const screenWidth = window.innerWidth;
    const wrapper = document.getElementById('desktop-wrapper');
    const scrollAmount = wrapper.clientWidth; 

    const edgeThreshold = 45;

    if (clientX < edgeThreshold) {
        if (!edgeScrollTimer) {
            edgeScrollTimer = setTimeout(() => {
                wrapper.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
            }, 1000); 
        }
    } else if (clientX > screenWidth - edgeThreshold) {
        if (!edgeScrollTimer) {
            edgeScrollTimer = setTimeout(() => {
                wrapper.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            }, 1000); 
        }
    } else {
        if (edgeScrollTimer) {
            clearTimeout(edgeScrollTimer);
            edgeScrollTimer = null;
        }
    }
}

function setupLongPressToEdit() {
    const desktopPages = document.querySelectorAll('.desktop-page, .dock');
    
    desktopPages.forEach(page => {
        page.addEventListener('touchstart', (e) => {
            if(isDesktopEditMode) return; 
            if(e.target.classList.contains('delete-badge')) return;

            if(e.target.closest('.drag-item')) {
                longPressTimer = setTimeout(() => enterEditMode(), 500); 
            }
        }, { passive: true });

        page.addEventListener('touchend', () => clearTimeout(longPressTimer));
        page.addEventListener('touchmove', () => clearTimeout(longPressTimer));
    });
}

window.enterEditMode = function() {
    isDesktopEditMode = true;
    document.getElementById('phoneScreen').classList.add('edit-mode-active');
    document.querySelectorAll('.desktop-page, .dock').forEach(el => el.classList.add('edit-mode'));
    if(navigator.vibrate) navigator.vibrate(50);
    sortableInstances.forEach(inst => inst.option("disabled", false));
};

window.exitEditMode = function() {
    isDesktopEditMode = false;
    document.getElementById('phoneScreen').classList.remove('edit-mode-active');
    document.querySelectorAll('.desktop-page, .dock').forEach(el => el.classList.remove('edit-mode'));
    sortableInstances.forEach(inst => inst.option("disabled", true));

    const wrapper = document.getElementById('desktop-wrapper');
    const pages = document.querySelectorAll('.desktop-page');
    
    pages.forEach(page => {
        const allEmpty = Array.from(page.children).every(child => child.classList.contains('empty-slot'));
        if(allEmpty && document.querySelectorAll('.desktop-page').length > 1) {
            page.remove();
        }
    });
    saveLayouts();
    updateDesktopDots(wrapper);
};

/* ==========================================================================
   8. 记忆恢复与内容编辑系统 (✨ 独立 ID 记忆)
   ========================================================================== */
function getStorageKey(el, prefix) {
    const parent = el.closest('.drag-item');
    if (parent && parent.dataset.id) {
        const siblings = Array.from(parent.querySelectorAll(prefix === 'img' ? '.upload-img' : '.edit-text'));
        const index = siblings.indexOf(el);
        return `${prefix}_${parent.dataset.id}_${index}`;
    } else {
        const siblings = Array.from(document.querySelectorAll(`.${prefix === 'img' ? 'upload-img' : 'edit-text'}`));
        const index = siblings.indexOf(el);
        return `${prefix}_global_${index}`;
    }
}

function restoreAllMemory() {
    loadData('global_wallpaper', (data) => {
        if(!data) return;
        const wallBg = document.getElementById('global-wallpaper-bg');
        if(wallBg) {
            wallBg.style.backgroundImage = `url(${data})`;
            wallBg.style.backgroundColor = 'transparent';
        }
    });
    document.querySelectorAll('.upload-img').forEach((el) => {
        const key = getStorageKey(el, 'img');
        loadData(key, (data) => {
            if(data) { el.style.backgroundImage = `url(${data})`; el.style.backgroundColor = 'transparent'; }
        });
    });

    document.querySelectorAll('.edit-text').forEach((el) => {
        const key = getStorageKey(el, 'txt');
        loadData(key, (data) => {
            if(data) {
                el.innerText = data;
            }
            if (el.innerText.trim() === '') {
                el.innerHTML = '';
            }
        });
    });
}

let globalFileInput = document.getElementById('global-img-upload');
if (!globalFileInput) {
    globalFileInput = document.createElement('input');
    globalFileInput.id = 'global-img-upload';
    globalFileInput.type = 'file';
    globalFileInput.accept = 'image/*';
    globalFileInput.style.display = 'none';
    document.body.appendChild(globalFileInput);

    globalFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && window.currentImgElement) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const base64Data = event.target.result;
                window.currentImgElement.style.backgroundImage = `url(${base64Data})`;
                window.currentImgElement.style.backgroundColor = 'transparent';
                
                if (!window.currentImgElement.closest('#app-window-wechat')) {
                    saveData(window.currentImgKey, base64Data);
                }
            };
            reader.readAsDataURL(file);
        }
        globalFileInput.value = ''; 
    });
}

function setupImageUploads() {
    document.querySelectorAll('.upload-img').forEach((el) => {
        if (el.dataset.hasImgBind) return;
        el.dataset.hasImgBind = 'true';

        el.addEventListener('click', (e) => {
            if(isDesktopEditMode) return; 
            e.stopPropagation();
            window.currentImgElement = el;
            window.currentImgKey = getStorageKey(el, 'img'); 
            document.getElementById('global-img-upload').click();
        });
    });
}

function setupTextEditing() {
    document.querySelectorAll('.edit-text').forEach((el) => {
        if (el.dataset.hasTxtBind) return;
        el.dataset.hasTxtBind = 'true';

        el.addEventListener('click', (e) => {
            if(isDesktopEditMode) return; 
            e.stopPropagation();

            if (el.isContentEditable) return;
            
            el.contentEditable = "true";
            el.focus(); 
            const range = document.createRange();
            const sel = window.getSelection();
            range.selectNodeContents(el);
            range.collapse(false); 
            sel.removeAllRanges(); 
            sel.addRange(range);   
        });
        
        el.addEventListener('blur', () => {
            el.contentEditable = "false";

            if (el.innerText.trim() === '') {
                el.innerHTML = '';
            }

            if (!el.closest('#app-window-wechat')) {
                const key = getStorageKey(el, 'txt'); 
                saveData(key, el.innerText);
            }
        });
        
        el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); el.blur(); }
        });
    });
}

/* ==========================================================================
   📱 9. App 开关与子页面逻辑 (防卡死机制 + 音效动画)
   ========================================================================== */

window.openApp = function(appName) {
    if(isDesktopEditMode) return; 
    const appWindow = document.getElementById(`app-window-${appName}`);
    if (appWindow) {
        if(typeof SoundEngine !== 'undefined') SoundEngine.play('click');
        
        appWindow.style.display = 'flex';
        appWindow.classList.remove('closing');
        appWindow.classList.add('opening');
    }
}

window.closeAllApps = function() {
    const apps = document.querySelectorAll('.app-window');
    let hasOpenApp = false;

    apps.forEach(app => {
        if (window.getComputedStyle(app).display !== 'none' && !app.classList.contains('closing')) {
            hasOpenApp = true;
            
            app.classList.remove('opening');
            app.classList.add('closing');
            
            const forceClose = setTimeout(() => {
                app.style.display = 'none';
                app.classList.remove('closing');
            }, 300);

            app.addEventListener('animationend', function handler() {
                clearTimeout(forceClose); 
                app.style.display = 'none';
                app.classList.remove('closing');
                app.removeEventListener('animationend', handler); 
            });

            if(app.id === 'app-window-settings') {
                document.querySelectorAll('.sub-page').forEach(sub => sub.classList.remove('active'));
            }
        }
    });

    if (hasOpenApp && typeof SoundEngine !== 'undefined') {
        SoundEngine.play('back'); 
    }
}

function switchWxTab(tabName, element) {
    document.getElementById('wx-page-chat').style.display = 'none';
    document.getElementById('wx-page-moments').style.display = 'none';
    document.getElementById('wx-page-me').style.display = 'none';
    
    document.querySelectorAll('.wechat-tab').forEach(t => t.classList.remove('active'));
    document.getElementById(`wx-page-${tabName}`).style.display = 'block';
    element.classList.add('active');
}