/* ==========================================================================
   ✧ API & AI 对话核心模块 (活人微操 + 心声备忘录 + 记忆条数 终极融合版) ✧
   ========================================================================== */

const AiModule = {
    async fetchReply(chatData, char, user, history) {
        // 1. 获取基础配置
        const host = localStorage.getItem('api_host') || 'https://api.openai.com/v1';
        const key = localStorage.getItem('api-main-key') || '';
        const model = localStorage.getItem('api_model') || 'gpt-4o-mini';
        const temp = parseFloat(localStorage.getItem('api_temp') || '1.0');

        if (!key) throw new Error("NOT_CONFIGURED");

        // 2. 获取时间与记忆限制
        const now = new Date();
        const currentTime = now.toLocaleString('zh-CN', { hour12: false, hour: '2-digit', minute:'2-digit' });
        
        // 【新增逻辑】读取“朋友圈设置”里的记忆条数限制
        const memoryLimit = parseInt(localStorage.getItem('chat_memory_limit'), 10);
        let processedHistory = [...history];
        
        // 如果填了数字并且大于0，就截取最后的N条记录发给大模型
        if (!isNaN(memoryLimit) && memoryLimit > 0 && processedHistory.length > memoryLimit) {
            processedHistory = processedHistory.slice(-memoryLimit);
        }

        // 3. 构建超强的拟人化 System Prompt
        let systemPrompt = `你正在一个名为“微信”的线上聊天软件中扮演一个角色。请严格遵守以下规则：\n`;
        
        systemPrompt += `【核心规则】\n`;
        systemPrompt += `A. 当前时间：现在是 ${currentTime}。\n`;
        systemPrompt += `B. 纯线上互动：这是一个完全虚拟的线上聊天，你必须始终保持在线角色的身份。\n\n`;

        systemPrompt += `<char_settings>\n1. 你的名字是：${char?.name || '未知'}。\n2. 设定是：${char?.bio || '无'}\n`;
        if (chatData.context) systemPrompt += `3. 故事背景/前情提要：${chatData.context}\n`;
        systemPrompt += `</char_settings>\n\n`;

        systemPrompt += `<user_settings>\n`;
        if (user) {
            systemPrompt += `关于我：名字叫 ${user.name}，设定：${user.bio}。其他参数：${JSON.stringify(user.stats || {})}\n`;
        } else {
            systemPrompt += `用户没有特殊设定，扮演一个旁观者或普通网友。\n`;
        }
        systemPrompt += `</user_settings>\n\n`;

        systemPrompt += `<logic_rules>\n## [PSYCHOLOGY: HEXACO-SCHEMA-ACT]\n> Personality: HEXACO-driven, dynamic traits, inner conflicts required \n> Filter: schema-bias drives emotion; no pure reaction allowed \n> Attachment: secure/insecure logic must govern intimacy \n---\n## [VITALITY]\n+inconsistency +emoflux +splitmotifs +microreact +minddrift\n</logic_rules>\n\n`;

        systemPrompt += `【强制系统指令：JSON格式输出】
你必须且只能返回一段合法的 JSON，格式如下：
{
  "reply": "你发出的聊天消息，多段连发用 [BR] 分隔，为以前的消息贴表情用 [REACT:索引:表情]",
  "mind": {
    "weather": "当前天气和温度，例如：雨 | 24°C",
    "content": "你此刻最真实、最私密的内心独白，可能与嘴上说的话完全相反",
    "tags": ["#标签1", "#标签2"],
    "todos": [{"text": "内心想做的事1", "done": false}, {"text": "已做的事", "done": true}],
    "environment": "你当前所处的环境描写"
  }

注意：【绝对禁止】：你的所有输出必须以 { 开始，以 } 结束！绝对不允许在开头或结尾带有任何圆括号 ()、思考过程或说明文字！
}`;

        const messagesToSend = [ { role: 'system', content: systemPrompt } ];


        let historyToProcess = history;
        const memoryLimitStr = localStorage.getItem('ai_memory_limit');
        
        if (memoryLimitStr && memoryLimitStr.trim() !== '') {
            const limit = parseInt(memoryLimitStr, 10);
            if (!isNaN(limit) && limit > 0) {

                historyToProcess = history.slice(-limit);
            }
        }
        // ==========================================

        let aiMindCount = 0;
        historyToProcess.forEach((m, idx) => {
            if (m.sender === 'system') {
                if (m.type === 'recall') {
                    messagesToSend.push({ role: 'user', content: `[系统提示：用户在此时撤回了消息：“${m.recalledText}”]` });
                } else {
                    messagesToSend.push({ role: 'user', content: `[系统提示：${m.text}]` });
                }
                return;
            }

            let contentWithReactions = m.text;
            if (m.reactions && m.reactions.length > 0) contentWithReactions += ` (收到表情: ${m.reactions.join(' ')})`;
            
            if (m.replyTo) contentWithReactions = `(引用回复了：“${m.replyTo.text}”) \n${contentWithReactions}`;

            // 让 AI 回忆起自己最近的两次内心戏，保持人设一致性
            if (m.sender === 'them' && m.mind && aiMindCount < 2) {
                contentWithReactions += `\n【你当时的内心日记】: ${m.mind.content}`;
                aiMindCount++;
            }

            messagesToSend.push({ role: m.sender === 'me' ? 'user' : 'assistant', content: contentWithReactions });
        });

        // 5. 调用 API
        const response = await fetch(`${host}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
            body: JSON.stringify({
                model: model,
                temperature: temp,
                messages: messagesToSend,
                response_format: { type: "json_object" } 
            })
        });

        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        const data = await response.json();
        
        // 6. 解析并返回 JSON
        let contentStr = data.choices[0].message.content.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(contentStr);
    },

    // ---------------------------------------------------------
    // 场景1：你发送申请，AI 根据设定决定是否同意
    // ---------------------------------------------------------
    async evaluateFriendRequest(char, user, reason) {
        const host = localStorage.getItem('api_host') || 'https://api.openai.com/v1';
        const key = localStorage.getItem('api-main-key') || '';
        const model = localStorage.getItem('api_model') || 'gpt-4o-mini';

        if (!key) throw new Error("NOT_CONFIGURED");

        let sysPrompt = `你正在扮演角色：${char?.name || '未知'}。
你的设定：${char?.bio || '无'}

现有一个名为（${user?.name || '陌生人'}，其设定：${user?.bio || '无'}）的人向你发送了好友申请或互动。
ta的申请理由及前情提要：“${reason}”
请根据你的角色性格决定是否同意。如果对方很不礼貌，你可以拒绝。
你必须严格返回一段 JSON 格式的数据，绝对不要包含其他多余的话语，格式如下：
{
  "approved": true 或者 false,
  "reply": "你同意或拒绝时想对用户说的话"
}`;

        const response = await fetch(`${host}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
            body: JSON.stringify({
                model: model,
                messages: [{ role: 'system', content: sysPrompt }],
                response_format: { type: "json_object" } 
            })
        });

        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        const data = await response.json();

let rawContent = data.choices[0].message.content;
const jsonMatch = rawContent.match(/\{[\s\S]*\}/);

if (!jsonMatch) {
    console.error("【AI输出彻底翻车】未找到JSON结构，原始输出:", rawContent);
    throw new Error("JSON Parse error: 找不到有效的大括号结构");
}

let contentStr = jsonMatch[0];

try {
    return JSON.parse(contentStr);
} catch (e) {
    console.error("【JSON解析失败】提取到的内容:", contentStr);
    throw new Error(`JSON Parse error: 内部格式错误 - ${e.message}`);
}
    },

    // ---------------------------------------------------------
    // 场景2：主动发送申请 OR 面对用户的拒绝作出反应
    // ---------------------------------------------------------
    async generateFriendRequest(char, user, context) {
        const host = localStorage.getItem('api_host') || 'https://api.openai.com/v1';
        const key = localStorage.getItem('api-main-key') || '';
        const model = localStorage.getItem('api_model') || 'gpt-4o-mini';

        if (!key) throw new Error("NOT_CONFIGURED");

        let sysPrompt = `你正在扮演角色：${char?.name || '未知'}。你的设定：${char?.bio || '无'}
互动对象：${user?.name || '陌生人'}，设定：${user?.bio || '无'}
当前情境与前情提要：${context || '无'}

请根据当前情境和你的性格给出回应：
如果是你要主动添加对方为好友，请写一句符合性格的申请语
如果是情境是被对方拒绝，若决定继续纠缠则给出新申请理由，若决定放弃则直接输出 [SILENT]

【绝对禁止】：只能输出你要说的话本身！绝对不允许使用“1.”、“2.”等分点列表格式作答，不要带任何括号或说明。`;

        const response = await fetch(`${host}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
            body: JSON.stringify({ 
                model: model, 
                messages: [{ role: 'system', content: sysPrompt }] 
            })
        });

        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        const data = await response.json();
        return data.choices[0].message.content; 
    }
};
