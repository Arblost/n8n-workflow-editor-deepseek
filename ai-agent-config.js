// AI Agent Configuration Module - DeepSeek R1 Local Integration
// Configurado para usar DeepSeek R1 de forma local via Ollama

// Modelos DeepSeek R1 disponibles localmente
const localAIModels = {
    deepseek: [
        { id: 'deepseek-r1:1.5b', name: 'DeepSeek R1 1.5B (Ligero)', provider: 'Ollama' },
        { id: 'deepseek-r1:7b', name: 'DeepSeek R1 7B (Recomendado)', provider: 'Ollama' },
        { id: 'deepseek-r1:8b', name: 'DeepSeek R1 8B', provider: 'Ollama' },
        { id: 'deepseek-r1:14b', name: 'DeepSeek R1 14B', provider: 'Ollama' },
        { id: 'deepseek-r1:32b', name: 'DeepSeek R1 32B (Avanzado)', provider: 'Ollama' },
        { id: 'deepseek-r1:70b', name: 'DeepSeek R1 70B (Maximo)', provider: 'Ollama' }
    ]
};

// Configuracion del servidor Ollama
const OLLAMA_CONFIG = {
    baseUrl: typeof window !== 'undefined' 
        ? (localStorage.getItem('ollama_url') || 'http://localhost:11434')
        : (process.env.OLLAMA_URL || 'http://localhost:11434'),
    defaultModel: 'deepseek-r1:7b'
};

// AI Agent Tools/Functions configuration
const aiAgentTools = [
    { id: 'calendar', name: 'Calendario', description: 'Gestionar citas y eventos' },
    { id: 'add_contact', name: 'Agregar Contacto', description: 'Agregar nuevo contacto' },
    { id: 'search', name: 'Buscar', description: 'Buscar informacion' },
    { id: 'send_email', name: 'Enviar Email', description: 'Enviar correo electronico' },
    { id: 'http_request', name: 'HTTP Request', description: 'Hacer peticiones HTTP' },
    { id: 'database', name: 'Base de Datos', description: 'Consultar base de datos' },
    { id: 'webhook_response', name: 'Responder Webhook', description: 'Enviar respuesta al webhook' }
];

// Extended AI Agent node type configuration
const aiAgentNodeTypeExtended = {
    name: 'AI Agent',
    icon: '🤖',
    color: '#6366f1',
    inputs: 1,
    outputs: 1,
    config: ['model', 'provider', 'ollamaUrl', 'systemPrompt', 'temperature', 'maxTokens',
        'tools', 'memory', 'memoryType', 'memoryWindowSize',
        'welcomeMessage', 'customMessage', 'speakAfterExecution', 'jsonSchema']
};

// Generate AI Agent configuration HTML for modal
function generateAIAgentConfigHTML(node) {
    let html = '';
    html += '<label>Nombre:</label>';
    html += '<input type="text" id="config-name" value="' + (node.name || 'AI Agent') + '">';
    html += '<div style="background:#1a1a2e;padding:15px;border-radius:8px;margin:15px 0;border:1px solid #4ecca3;">';
    html += '<h4 style="color:#4ecca3;margin-top:0;">DeepSeek R1 Local</h4>';
    html += '<p style="color:#888;font-size:0.85rem;margin-bottom:10px;">IA ejecutandose localmente via Ollama</p>';
    html += '<label>URL de Ollama:</label>';
    html += '<input type="text" id="config-ollama-url" value="' + (node.config.ollamaUrl || OLLAMA_CONFIG.baseUrl) + '">';
    html += '<label>Modelo DeepSeek R1:</label>';
    html += '<select id="config-ai-model">';
    localAIModels.deepseek.forEach(function(model) {
        var selected = node.config.model === model.id ? ' selected' : '';
        if (!node.config.model && model.id === OLLAMA_CONFIG.defaultModel) selected = ' selected';
        html += '<option value="' + model.id + '"' + selected + '>' + model.name + '</option>';
    });
    html += '</select></div>';
    html += '<label>System Prompt:</label>';
    html += '<textarea id="config-ai-system-prompt" rows="4">' + (node.config.systemPrompt || 'Eres un asistente de IA util.') + '</textarea>';
    html += '<label>Mensaje de Bienvenida:</label>';
    html += '<input type="text" id="config-welcome-message" value="' + (node.config.welcomeMessage || 'Hola! Soy DeepSeek R1.') + '">';
    html += '<div style="background:#1a1a2e;padding:10px;border-radius:5px;margin:15px 0;">';
    html += '<h4 style="color:#4ecca3;margin-top:0;">Parametros</h4>';
    html += '<label>Temperatura: <span id="temp-value">' + (node.config.temperature || 0.7) + '</span></label>';
    html += '<input type="range" id="config-ai-temperature" min="0" max="2" step="0.1" value="' + (node.config.temperature || 0.7) + '">';
    html += '<label>Max Tokens:</label>';
    html += '<input type="number" id="config-ai-max-tokens" value="' + (node.config.maxTokens || 2048) + '">';
    html += '</div>';
    html += '<button type="button" onclick="testOllamaConnection()" style="width:100%;padding:10px;background:#4ecca3;border:none;color:#1a1a2e;border-radius:5px;cursor:pointer;font-weight:bold;">Probar Conexion Ollama</button>';
    return html;
}

function toggleMemorySettings() {
    var enabled = document.getElementById('config-memory-enabled').checked;
    document.getElementById('memory-settings').style.display = enabled ? 'block' : 'none';
}

function saveAIAgentConfig(node) {
    node.name = document.getElementById('config-name').value;
    node.config.ollamaUrl = document.getElementById('config-ollama-url').value;
    node.config.model = document.getElementById('config-ai-model').value;
    node.config.provider = 'ollama';
    if (typeof localStorage !== 'undefined' && node.config.ollamaUrl) {
        localStorage.setItem('ollama_url', node.config.ollamaUrl);
    }
    node.config.systemPrompt = document.getElementById('config-ai-system-prompt').value;
    node.config.welcomeMessage = document.getElementById('config-welcome-message').value;
    node.config.temperature = parseFloat(document.getElementById('config-ai-temperature').value);
    node.config.maxTokens = parseInt(document.getElementById('config-ai-max-tokens').value);
}

async function testOllamaConnection() {
    const ollamaUrl = document.getElementById('config-ollama-url').value || OLLAMA_CONFIG.baseUrl;
    try {
        const response = await fetch(ollamaUrl + '/api/tags');
        if (response.ok) {
            const data = await response.json();
            alert('Conexion exitosa! Modelos: ' + (data.models || []).map(m => m.name).join(', '));
        } else {
            alert('Error conectando con Ollama');
        }
    } catch (error) {
        alert('No se pudo conectar con Ollama. Ejecuta: ollama serve');
    }
}

function initAIAgentModule() {
    if (typeof nodeTypes !== 'undefined') {
        nodeTypes['ai-agent'] = aiAgentNodeTypeExtended;
        console.log('AI Agent module initialized with DeepSeek R1 local');
    }
}

if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAIAgentModule);
    } else {
        initAIAgentModule();
    }
}

console.log('AI Agent config loaded - DeepSeek R1 Local via Ollama');

// Chat functions
function createAgentChatPanel() {
    if (document.getElementById('agent-chat-panel')) return;
    const panel = document.createElement('div');
    panel.id = 'agent-chat-panel';
    panel.innerHTML = '<div class="chat-header"><span>DeepSeek R1 Chat</span><button onclick="hideAgentChat()" class="close-chat">X</button></div><div class="chat-messages" id="chat-messages"></div><div class="chat-input-area"><input type="text" id="chat-input" placeholder="Escribe..." onkeypress="if(event.key===\'Enter\')sendAgentMessage()"><button onclick="sendAgentMessage()">Enviar</button></div>';
    panel.style.cssText = 'position:fixed;bottom:20px;right:320px;width:400px;height:500px;background:#16213e;border:2px solid #4ecca3;border-radius:12px;z-index:1001;display:none;flex-direction:column;';
    document.body.appendChild(panel);
}

function showAgentChat() { createAgentChatPanel(); document.getElementById('agent-chat-panel').style.display = 'flex'; }
function hideAgentChat() { var p = document.getElementById('agent-chat-panel'); if(p) p.style.display = 'none'; }

async function sendAgentMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;
    const messages = document.getElementById('chat-messages');
    messages.innerHTML += '<div style="background:#4ecca3;color:#1a1a2e;padding:10px;border-radius:10px;margin:5px;align-self:flex-end;">' + message + '</div>';
    input.value = '';
    const agentNode = typeof nodes !== 'undefined' ? nodes.find(n => n.type === 'ai-agent') : null;
    const ollamaUrl = agentNode?.config?.ollamaUrl || OLLAMA_CONFIG.baseUrl;
    const model = agentNode?.config?.model || OLLAMA_CONFIG.defaultModel;
    messages.innerHTML += '<div id="loading-msg" style="background:#0f3460;color:#fff;padding:10px;border-radius:10px;margin:5px;">Pensando...</div>';
    try {
        const response = await fetch(ollamaUrl + '/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: model, messages: [{ role: 'user', content: message }], stream: false })
        });
        const data = await response.json();
        document.getElementById('loading-msg')?.remove();
        if (data.message) {
            messages.innerHTML += '<div style="background:#0f3460;color:#fff;padding:10px;border-radius:10px;margin:5px;">' + data.message.content + '</div>';
        }
    } catch (error) {
        document.getElementById('loading-msg')?.remove();
        messages.innerHTML += '<div style="background:#e94560;color:#fff;padding:10px;border-radius:10px;margin:5px;">Error: ' + error.message + '</div>';
    }
}

function addAgentChatButton() {
    const toolbar = document.querySelector('.toolbar');
    if (!toolbar || document.getElementById('show-agent-chat')) return;
    const btn = document.createElement('button');
    btn.id = 'show-agent-chat';
    btn.innerHTML = 'Chat IA';
    btn.onclick = showAgentChat;
    btn.style.background = '#6366f1';
    toolbar.appendChild(btn);
}

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function() { setTimeout(addAgentChatButton, 500); });
}
