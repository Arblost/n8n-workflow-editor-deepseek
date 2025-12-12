// AI CHAT ASSISTANT - DeepSeek R1 Local via Ollama
// Configuracion solo para DeepSeek R1 local

const AI_CONFIG = {
    provider: 'ollama',
    ollamaUrl: localStorage.getItem('ollama_url') || 'http://localhost:11434',
    model: localStorage.getItem('ai_model') || 'deepseek-r1:7b',
    temperature: 0.7
};

const AI_MODELS = {
    ollama: [
        { id: 'deepseek-r1:1.5b', name: 'DeepSeek R1 1.5B (Ligero)' },
        { id: 'deepseek-r1:7b', name: 'DeepSeek R1 7B (Recomendado)' },
        { id: 'deepseek-r1:8b', name: 'DeepSeek R1 8B' },
        { id: 'deepseek-r1:14b', name: 'DeepSeek R1 14B' },
        { id: 'deepseek-r1:32b', name: 'DeepSeek R1 32B (Avanzado)' },
        { id: 'deepseek-r1:70b', name: 'DeepSeek R1 70B (Maximo)' }
    ]
};

const SYSTEM_PROMPT = `Eres un asistente experto en automatizacion de workflows. Ayudas a crear flujos de trabajo.

Nodos Disponibles:
- Trigger: Inicia el workflow
- Webhook: Recibe datos via HTTP
- Google Sheets: Lee/escribe datos
- HTTP Request: Peticiones HTTP
- Function/Code: Codigo JavaScript
- IF: Bifurca segun condicion
- Slack/Discord: Mensajeria

Responde siempre en espanol. Se conciso y util.`;

let chatMessages = [];
let isTyping = false;

function initAIChat() {
    createChatUI();
    setupEventListeners();
}

function createChatUI() {
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'ai-chat-toggle';
    toggleBtn.id = 'ai-chat-toggle';
    toggleBtn.innerHTML = '🧠';
    toggleBtn.title = 'DeepSeek R1 Chat';
    document.body.appendChild(toggleBtn);

    const chatPanel = document.createElement('div');
    chatPanel.className = 'ai-chat-panel';
    chatPanel.id = 'ai-chat-panel';
    chatPanel.innerHTML = `
        <div class="ai-chat-header">
            <div class="ai-avatar">🧠</div>
            <div class="ai-info">
                <h3>DeepSeek R1 Local</h3>
                <span>via Ollama</span>
            </div>
            <button class="ai-settings-btn" id="ai-settings-btn">⚙️</button>
        </div>
        <div class="ai-chat-messages" id="ai-chat-messages">
            <div class="ai-message assistant">
                Hola! Soy DeepSeek R1 ejecutandose localmente. Puedo ayudarte a crear workflows.
            </div>
        </div>
        <div class="ai-chat-input-container">
            <div class="ai-chat-input-wrapper">
                <textarea class="ai-chat-input" id="ai-chat-input" placeholder="Escribe tu pregunta..." rows="1"></textarea>
                <button class="ai-chat-send" id="ai-chat-send">➤</button>
            </div>
        </div>
        <div class="ai-settings-panel" id="ai-settings-panel">
            <div class="ai-settings-header">
                <button class="ai-settings-back" id="ai-settings-back"></button>
                <h3>Configuracion</h3>
            </div>
            <div class="ai-settings-content">
                <div class="ai-setting-group">
                    <label>URL de Ollama</label>
                    <input type="text" id="ollama-url" value="${AI_CONFIG.ollamaUrl}">
                </div>
                <div class="ai-setting-group">
                    <label>Modelo DeepSeek R1</label>
                    <select id="ai-model-select">
                        ${AI_MODELS.ollama.map(m => `<option value="${m.id}" ${AI_CONFIG.model === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}
                    </select>
                </div>
                <button class="ai-save-settings" id="ai-save-settings">Guardar</button>
            </div>
        </div>
    `;
    document.body.appendChild(chatPanel);
}

function setupEventListeners() {
    document.getElementById('ai-chat-toggle').addEventListener('click', toggleChat);
    document.getElementById('ai-chat-send').addEventListener('click', sendMessage);
    document.getElementById('ai-chat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    });
    document.getElementById('ai-settings-btn').addEventListener('click', () => {
        document.getElementById('ai-settings-panel').classList.add('active');
    });
    document.getElementById('ai-settings-back').addEventListener('click', () => {
        document.getElementById('ai-settings-panel').classList.remove('active');
    });
    document.getElementById('ai-save-settings').addEventListener('click', saveSettings);
}

function toggleChat() {
    document.getElementById('ai-chat-panel').classList.toggle('active');
    document.getElementById('ai-chat-toggle').classList.toggle('active');
}

async function sendMessage() {
    const input = document.getElementById('ai-chat-input');
    const message = input.value.trim();
    if (!message || isTyping) return;
    
    addMessage(message, 'user');
    input.value = '';
    showTyping();
    
    try {
        const response = await callOllama(message);
        hideTyping();
        addMessage(response, 'assistant');
    } catch (error) {
        hideTyping();
        addMessage('Error: ' + error.message + '. Verifica que Ollama este corriendo.', 'system');
    }
}

function addMessage(content, type) {
    const container = document.getElementById('ai-chat-messages');
    const msg = document.createElement('div');
    msg.className = 'ai-message ' + type;
    msg.innerHTML = content.replace(/\n/g, '<br>');
    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
    chatMessages.push({ role: type === 'user' ? 'user' : 'assistant', content });
}

function showTyping() {
    isTyping = true;
    const container = document.getElementById('ai-chat-messages');
    const typing = document.createElement('div');
    typing.className = 'ai-typing';
    typing.id = 'ai-typing-indicator';
    typing.innerHTML = '<span></span><span></span><span></span>';
    container.appendChild(typing);
    container.scrollTop = container.scrollHeight;
}

function hideTyping() {
    isTyping = false;
    document.getElementById('ai-typing-indicator')?.remove();
}

async function callOllama(userMessage) {
    const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...chatMessages.slice(-6),
        { role: 'user', content: userMessage }
    ];
    
    const response = await fetch(AI_CONFIG.ollamaUrl + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: AI_CONFIG.model,
            messages: messages,
            stream: false,
            options: { temperature: AI_CONFIG.temperature }
        })
    });
    
    if (!response.ok) throw new Error('Error conectando con Ollama');
    const data = await response.json();
    return data.message?.content || 'Sin respuesta';
}

function saveSettings() {
    AI_CONFIG.ollamaUrl = document.getElementById('ollama-url').value;
    AI_CONFIG.model = document.getElementById('ai-model-select').value;
    localStorage.setItem('ollama_url', AI_CONFIG.ollamaUrl);
    localStorage.setItem('ai_model', AI_CONFIG.model);
    document.getElementById('ai-settings-panel').classList.remove('active');
    addMessage('Configuracion guardada', 'system');
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAIChat);
} else {
    initAIChat();
}

console.log('AI Chat loaded - DeepSeek R1 Local via Ollama');
