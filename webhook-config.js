// Webhook Configuration Module - Based on n8n Webhook Features
// This module extends the webhook node with full functionality

// Extended webhook node type configuration
const webhookNodeTypeExtended = {
    name: 'Webhook',
    icon: '🔗',
    color: '#d4a017',
    inputs: 0,
    outputs: 1,
    config: [
        'path', 'method', 'authentication', 'authType',
        'basicAuthUser', 'basicAuthPassword',
        'headerAuthName', 'headerAuthValue', 'jwtSecret',
        'responseMode', 'allowedOrigins', 'ignoreBots',
        'ipWhitelist', 'rawBody', 'responseCode', 'responseData'
    ]
};

// AI Agent node type configuration
const aiAgentNodeType = {
    name: 'AI Agent',
    icon: '🤖',
    color: '#6366f1',
    inputs: 1,
    outputs: 1,
    config: ['model', 'systemPrompt', 'temperature', 'maxTokens', 'tools']
};

// Respond to Webhook extended configuration
const respondWebhookNodeTypeExtended = {
    name: 'Respond to Webhook',
    icon: '↩️',
    color: '#d4a017',
    inputs: 1,
    outputs: 1,
    config: ['responseCode', 'responseData', 'responseHeaders', 'contentType']
};


// Generate webhook configuration HTML for modal
function generateWebhookConfigHTML(node) {
    let html = '';
    
    // Nombre
    html += '<label>Nombre:</label>';
    html += '<input type="text" id="config-name" value="' + (node.name || 'Webhook') + '">';
    
    // Webhook Path
    html += '<label>Webhook Path:</label>';
    html += '<input type="text" id="config-webhook-path" value="' + (node.config.path || '/webhook/') + '">';
    html += '<small style="color:#888;display:block;margin-bottom:10px;">Path unico para este webhook</small>';
    
    // URLs de Prueba y Produccion
    html += '<div class="webhook-urls" style="background:#1a1a2e;padding:10px;border-radius:5px;margin-bottom:15px;">';
    html += '<label style="color:#4ecca3;">URL de Prueba:</label>';
    html += '<input type="text" id="config-test-url" value="http://localhost:5678/webhook-test' + (node.config.path || '/webhook/') + '" readonly style="background:#0f0f1a;">';
    html += '<label style="color:#f39c12;">URL de Produccion:</label>';
    html += '<input type="text" id="config-prod-url" value="https://tu-dominio.com/webhook' + (node.config.path || '/webhook/') + '" readonly style="background:#0f0f1a;">';
    html += '</div>';
    
    // Metodo HTTP
    html += '<label>Metodo HTTP:</label>';
    html += '<select id="config-webhook-method">';
    var methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];
    methods.forEach(function(method) {
        var selected = node.config.method === method ? ' selected' : '';
        html += '<option value="' + method + '"' + selected + '>' + method + '</option>';
    });
    html += '</select>';
    html += '<small style="color:#888;display:block;margin-bottom:10px;">GET: obtener datos | POST: enviar datos | PUT: reemplazar | PATCH: actualizar parcial | DELETE: eliminar</small>';
    
    // Autenticacion
    html += '<label>Autenticacion:</label>';
    html += '<select id="config-auth-type" onchange="toggleAuthFields()">';
    html += '<option value="none"' + (node.config.authType === 'none' || !node.config.authType ? ' selected' : '') + '>Ninguna</option>';
    html += '<option value="basicAuth"' + (node.config.authType === 'basicAuth' ? ' selected' : '') + '>Basic Auth</option>';
    html += '<option value="headerAuth"' + (node.config.authType === 'headerAuth' ? ' selected' : '') + '>Header Auth</option>';
    html += '<option value="jwt"' + (node.config.authType === 'jwt' ? ' selected' : '') + '>JWT (JSON Web Token)</option>';
    html += '</select>';
    
    // Campos de Basic Auth
    html += '<div id="basic-auth-fields" style="display:' + (node.config.authType === 'basicAuth' ? 'block' : 'none') + ';margin-left:15px;border-left:2px solid #4ecca3;padding-left:10px;">';
    html += '<label>Usuario:</label>';
    html += '<input type="text" id="config-basic-user" value="' + (node.config.basicAuthUser || '') + '">';
    html += '<label>Contrasena:</label>';
    html += '<input type="password" id="config-basic-password" value="' + (node.config.basicAuthPassword || '') + '">';
    html += '</div>';
    
    // Campos de Header Auth
    html += '<div id="header-auth-fields" style="display:' + (node.config.authType === 'headerAuth' ? 'block' : 'none') + ';margin-left:15px;border-left:2px solid #f39c12;padding-left:10px;">';
    html += '<label>Nombre del Header:</label>';
    html += '<input type="text" id="config-header-name" value="' + (node.config.headerAuthName || 'X-API-Key') + '">';
    html += '<label>Valor del Header:</label>';
    html += '<input type="text" id="config-header-value" value="' + (node.config.headerAuthValue || '') + '">';
    html += '</div>';
    
    // Campos de JWT
    html += '<div id="jwt-auth-fields" style="display:' + (node.config.authType === 'jwt' ? 'block' : 'none') + ';margin-left:15px;border-left:2px solid #e94560;padding-left:10px;">';
    html += '<label>JWT Secret:</label>';
    html += '<input type="text" id="config-jwt-secret" value="' + (node.config.jwtSecret || '') + '">';
    html += '</div>';
    
    // Modo de Respuesta
    html += '<label>Modo de Respuesta:</label>';
    html += '<select id="config-response-mode">';
    html += '<option value="immediately"' + (node.config.responseMode === 'immediately' || !node.config.responseMode ? ' selected' : '') + '>Inmediatamente</option>';
    html += '<option value="lastNode"' + (node.config.responseMode === 'lastNode' ? ' selected' : '') + '>Cuando termine el ultimo nodo</option>';
    html += '<option value="responseNode"' + (node.config.responseMode === 'responseNode' ? ' selected' : '') + '>Usando nodo Respond to Webhook</option>';
    html += '<option value="streaming"' + (node.config.responseMode === 'streaming' ? ' selected' : '') + '>Streaming (tiempo real)</option>';
    html += '</select>';
    
    // Opciones Avanzadas
    html += '<details style="margin-top:15px;">';
    html += '<summary style="cursor:pointer;color:#4ecca3;font-weight:bold;">Opciones Avanzadas</summary>';
    html += '<div style="padding:10px;background:#1a1a2e;border-radius:5px;margin-top:10px;">';
    
    // CORS
    html += '<label>Origenes Permitidos (CORS):</label>';
    html += '<input type="text" id="config-allowed-origins" value="' + (node.config.allowedOrigins || '*') + '">';
    
    // Ignore Bots
    html += '<label style="display:flex;align-items:center;gap:10px;">';
    html += '<input type="checkbox" id="config-ignore-bots"' + (node.config.ignoreBots ? ' checked' : '') + '>';
    html += 'Ignorar Bots y Rastreadores';
    html += '</label>';
    
    // IP Whitelist
    html += '<label>Lista Blanca de IPs:</label>';
    html += '<input type="text" id="config-ip-whitelist" value="' + (node.config.ipWhitelist || '') + '">';
    
    // Raw Body
    html += '<label style="display:flex;align-items:center;gap:10px;">';
    html += '<input type="checkbox" id="config-raw-body"' + (node.config.rawBody ? ' checked' : '') + '>';
    html += 'Recibir Body sin procesar (Raw)';
    html += '</label>';
    
    // Response Code
    html += '<label>Codigo de Respuesta HTTP:</label>';
    html += '<select id="config-response-code">';
    var responseCodes = [{code: 200, text: '200 - OK'}, {code: 201, text: '201 - Created'}, {code: 400, text: '400 - Bad Request'}, {code: 401, text: '401 - Unauthorized'}, {code: 500, text: '500 - Server Error'}];
    responseCodes.forEach(function(rc) {
        var selected = node.config.responseCode == rc.code ? ' selected' : '';
        html += '<option value="' + rc.code + '"' + selected + '>' + rc.text + '</option>';
    });
    html += '</select>';
    
    // Response Data
    html += '<label>Datos de Respuesta:</label>';
    html += '<textarea id="config-response-data" rows="3">' + (node.config.responseData || '') + '</textarea>';
    
    html += '</div>';
    html += '</details>';
    
    return html;
}

// Generate AI Agent configuration HTML
function generateAIAgentConfigHTML(node) {
    let html = '';
    html += '<label>Nombre:</label>';
    html += '<input type="text" id="config-name" value="' + (node.name || 'AI Agent') + '">';
    
    html += '<label>Modelo:</label>';
    html += '<select id="config-ai-model">';
    var models = [{value: 'gpt-4', text: 'GPT-4'}, {value: 'gpt-4-turbo', text: 'GPT-4 Turbo'}, {value: 'gpt-3.5-turbo', text: 'GPT-3.5 Turbo'}, {value: 'claude-3-opus', text: 'Claude 3 Opus'}, {value: 'gemini-pro', text: 'Gemini Pro'}];
    models.forEach(function(m) {
        var selected = node.config.model === m.value ? ' selected' : '';
        html += '<option value="' + m.value + '"' + selected + '>' + m.text + '</option>';
    });
    html += '</select>';
    
    html += '<label>System Prompt:</label>';
    html += '<textarea id="config-ai-system-prompt" rows="4">' + (node.config.systemPrompt || 'Eres un asistente util.') + '</textarea>';
    
    html += '<label>Temperatura (0-2):</label>';
    html += '<input type="range" id="config-ai-temperature" min="0" max="2" step="0.1" value="' + (node.config.temperature || 0.7) + '">';
    
    html += '<label>Maximo de Tokens:</label>';
    html += '<input type="number" id="config-ai-max-tokens" value="' + (node.config.maxTokens || 1000) + '">';
    
    return html;
}

// Generate Respond to Webhook configuration HTML
function generateRespondWebhookConfigHTML(node) {
    let html = '';
    html += '<label>Nombre:</label>';
    html += '<input type="text" id="config-name" value="' + (node.name || 'Respond to Webhook') + '">';
    
    html += '<label>Codigo de Respuesta HTTP:</label>';
    html += '<select id="config-respond-code">';
    var codes = [{code: 200, text: '200 - OK'}, {code: 201, text: '201 - Created'}, {code: 400, text: '400 - Bad Request'}, {code: 401, text: '401 - Unauthorized'}, {code: 500, text: '500 - Server Error'}];
    codes.forEach(function(rc) {
        var selected = node.config.responseCode == rc.code ? ' selected' : '';
        html += '<option value="' + rc.code + '"' + selected + '>' + rc.text + '</option>';
    });
    html += '</select>';
    
    html += '<label>Content-Type:</label>';
    html += '<select id="config-content-type">';
    var types = ['application/json', 'text/plain', 'text/html', 'application/xml'];
    types.forEach(function(ct) {
        var selected = node.config.contentType === ct ? ' selected' : '';
        html += '<option value="' + ct + '"' + selected + '>' + ct + '</option>';
    });
    html += '</select>';
    
    html += '<label>Headers de Respuesta (JSON):</label>';
    html += '<textarea id="config-respond-headers" rows="2">' + (node.config.responseHeaders || '{}') + '</textarea>';
    
    html += '<label>Datos de Respuesta:</label>';
    html += '<textarea id="config-respond-data" rows="4">' + (node.config.responseData || '{"success": true}') + '</textarea>';
    
    return html;
}

// Toggle authentication fields visibility
function toggleAuthFields() {
    var authType = document.getElementById('config-auth-type').value;
    document.getElementById('basic-auth-fields').style.display = authType === 'basicAuth' ? 'block' : 'none';
    document.getElementById('header-auth-fields').style.display = authType === 'headerAuth' ? 'block' : 'none';
    document.getElementById('jwt-auth-fields').style.display = authType === 'jwt' ? 'block' : 'none';
}

// Save webhook configuration
function saveWebhookConfig(node) {
    node.name = document.getElementById('config-name').value;
    node.config.path = document.getElementById('config-webhook-path').value;
    node.config.method = document.getElementById('config-webhook-method').value;
    node.config.authType = document.getElementById('config-auth-type').value;
    
    if (node.config.authType === 'basicAuth') {
        node.config.basicAuthUser = document.getElementById('config-basic-user').value;
        node.config.basicAuthPassword = document.getElementById('config-basic-password').value;
    } else if (node.config.authType === 'headerAuth') {
        node.config.headerAuthName = document.getElementById('config-header-name').value;
        node.config.headerAuthValue = document.getElementById('config-header-value').value;
    } else if (node.config.authType === 'jwt') {
        node.config.jwtSecret = document.getElementById('config-jwt-secret').value;
    }
    
    node.config.responseMode = document.getElementById('config-response-mode').value;
    node.config.allowedOrigins = document.getElementById('config-allowed-origins').value;
    node.config.ignoreBots = document.getElementById('config-ignore-bots').checked;
    node.config.ipWhitelist = document.getElementById('config-ip-whitelist').value;
    node.config.rawBody = document.getElementById('config-raw-body').checked;
    node.config.responseCode = document.getElementById('config-response-code').value;
    node.config.responseData = document.getElementById('config-response-data').value;
}

// Save AI Agent configuration
function saveAIAgentConfig(node) {
    node.name = document.getElementById('config-name').value;
    node.config.model = document.getElementById('config-ai-model').value;
    node.config.systemPrompt = document.getElementById('config-ai-system-prompt').value;
    node.config.temperature = parseFloat(document.getElementById('config-ai-temperature').value);
    node.config.maxTokens = parseInt(document.getElementById('config-ai-max-tokens').value);
}

// Save Respond to Webhook configuration
function saveRespondWebhookConfig(node) {
    node.name = document.getElementById('config-name').value;
    node.config.responseCode = document.getElementById('config-respond-code').value;
    node.config.contentType = document.getElementById('config-content-type').value;
    node.config.responseHeaders = document.getElementById('config-respond-headers').value;
    node.config.responseData = document.getElementById('config-respond-data').value;
}

// Update the nodeTypes object with extended configurations
function extendNodeTypes() {
    if (typeof nodeTypes !== 'undefined') {
        nodeTypes['webhook'] = webhookNodeTypeExtended;
        nodeTypes['respond-webhook'] = respondWebhookNodeTypeExtended;
        nodeTypes['ai-agent'] = aiAgentNodeType;
        console.log('Node types extended with webhook features');
    }
}

// Initialize on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', extendNodeTypes);
} else {
    extendNodeTypes();
}

console.log('Webhook configuration module loaded');
