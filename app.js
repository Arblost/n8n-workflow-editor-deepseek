// Workflow Editor - Estilo n8n
// Variables globales
let nodes = [];
let connections = [];
let selectedNode = null;
let nodeIdCounter = 0;
let isConnecting = false;
let connectionStart = null;
let sheetsData = null;
let zoom = 1;

// Multi-sheet support variables
let currentSheetId = null;
let currentSheetName = 'Hoja 1';
let allSheets = []; // Array of {id, name} for all sheets in the document
let workspacesBySheet = {}; // Object storing {nodes, connections, nodeIdCounter} per sheet
let connectedSpreadsheetId = null; // ID of the connected Google Spreadsheet

// Elementos del DOM
const canvas = document.getElementById('canvas');
const connectionsSvg = document.getElementById('connections-svg');
const propertiesContent = document.getElementById('properties-content');
const modal = document.getElementById('node-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');

// Configuracion de tipos de nodos
const nodeTypes = {
    'trigger': {
        name: 'Trigger',
        icon: '?',
        color: '#e94560',
        inputs: 0,
        outputs: 1,
        config: ['name', 'schedule']
    },
    'google-sheets': {
        name: 'Google Sheets',
        icon: '??',
        color: '#4ecca3',
        inputs: 1,
        outputs: 1,
        config: ['operation', 'range']
    },
    'http-request': {
        name: 'HTTP Request',
        icon: '??',
        color: '#3498db',
        inputs: 1,
        outputs: 1,
        config: ['method', 'url', 'headers']
    },
    'function': {
        name: 'Function',
        icon: '??',
        color: '#9b59b6',
        inputs: 1,
        outputs: 1,
        config: ['code']
    },
    'if': {
        name: 'IF',
        icon: '??',
        color: '#f39c12',
        inputs: 1,
        outputs: 2,
        config: ['condition']
    },
    'set': {
        name: 'Set',
        icon: '??',
        color: '#1abc9c',
        inputs: 1,
        outputs: 1,
        config: ['values']
    },
    'webhook': {
        name: 'Webhook',
        icon: '?',
        color: '#d4a017',
        inputs: 0,
        outputs: 1,
        config: ['path', 'method', 'authentication', 'responseMode', 'options']
    },
    'respond-webhook': {
        name: 'Respond to Webhook',
        icon: '?',
        color: '#d4a017',
        inputs: 1,
        outputs: 1,
        config: ['responseCode', 'responseData', 'responseHeaders']
    },
    'google-form': {
        name: 'Google Form',
        icon: '??',
        color: '#673ab7',
        inputs: 0,
        outputs: 1,
        config: ['formId']
    },
    'openai': {
        name: 'OpenAI',
        icon: '??',
        color: '#10a37f',
        inputs: 1,
        outputs: 1,
        config: ['model', 'systemPrompt', 'userPrompt']
    },
    'ai-agent': {
        name: 'AI Agent',
        icon: '?',
        color: '#10a37f',
        inputs: 1,
        outputs: 1,
        config: ['model', 'systemPrompt', 'temperature', 'maxTokens']
    },
    'slack': {
        name: 'Slack',
        icon: '??',
        color: '#4a154b',
        inputs: 1,
        outputs: 1,
        config: ['channel', 'message']
    },
    'code': {
        name: 'Code',
        icon: '??',
        color: '#ff6b35',
        inputs: 2,
        outputs: 1,
        config: ['code', 'inputCount']
    },
    'discord': {
        name: 'Discord',
        icon: '??',
        color: '#5865f2',
        inputs: 1,
        outputs: 1,
        config: ['webhookUrl', 'message']
    }
};

// Inicializacion
document.addEventListener('DOMContentLoaded', () => {
    initDragAndDrop();
    initCanvasEvents();
    initToolbar();
    initSheetsConnection();
    initModal();
});

// Drag and Drop desde la paleta
function initDragAndDrop() {
    const nodeItems = document.querySelectorAll('.node-item');

    nodeItems.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('nodeType', item.dataset.type);
        });
    });

    canvas.addEventListener('dragover', (e) => {
        e.preventDefault();
    });

    canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        const nodeType = e.dataTransfer.getData('nodeType');
        if (nodeType) {
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) / zoom;
            const y = (e.clientY - rect.top) / zoom;
            createNode(nodeType, x, y);
        }
    });
}

// Crear nodo en el canvas
function createNode(type, x, y) {
    const nodeConfig = nodeTypes[type];
    if (!nodeConfig) return;

    const nodeId = 'node-' + nodeIdCounter++;
    const node = {
        id: nodeId,
        type: type,
        x: x,
        y: y,
        config: {},
        name: nodeConfig.name
    };

    nodes.push(node);
    renderNode(node);
    selectNode(nodeId);
}

// Renderizar nodo
function renderNode(node) {
    const nodeConfig = nodeTypes[node.type];
    const nodeEl = document.createElement('div');
    nodeEl.className = 'workflow-node';
    nodeEl.id = node.id;
    nodeEl.style.left = node.x + 'px';
    nodeEl.style.top = node.y + 'px';
    nodeEl.style.borderColor = nodeConfig.color;

    nodeEl.innerHTML = `
        <div class="node-header">
            <span class="node-icon">${nodeConfig.icon}</span>
            <span class="node-title">${node.name}</span>
        </div>
        <div class="node-body">${nodeConfig.name}</div>
    `;

    // Puntos de conexion
    if (nodeConfig.inputs > 0) {
        const inputPoint = document.createElement('div');
        inputPoint.className = 'connection-point input';
        inputPoint.dataset.nodeId = node.id;
        inputPoint.dataset.type = 'input';
        nodeEl.appendChild(inputPoint);

        inputPoint.addEventListener('mousedown', startConnection);
        inputPoint.addEventListener('mouseup', endConnection);
    }

    for (let i = 0; i < nodeConfig.outputs; i++) {
        const outputPoint = document.createElement('div');
        outputPoint.className = 'connection-point output';
        outputPoint.dataset.nodeId = node.id;
        outputPoint.dataset.type = 'output';
        outputPoint.dataset.index = i;
        if (nodeConfig.outputs > 1) {
            outputPoint.style.top = (30 + i * 25) + '%';
        }
        nodeEl.appendChild(outputPoint);

        outputPoint.addEventListener('mousedown', startConnection);
        outputPoint.addEventListener('mouseup', endConnection);
    }

    // Eventos del nodo
    nodeEl.addEventListener('mousedown', (e) => {
        if (e.target.classList.contains('connection-point')) return;
        selectNode(node.id);
        startDrag(e, node);
    });

    nodeEl.addEventListener('dblclick', () => {
        openNodeConfig(node);
    });

    canvas.appendChild(nodeEl);
}

// Arrastrar nodos
let draggedNode = null;
let dragOffset = { x: 0, y: 0 };

function startDrag(e, node) {
    draggedNode = node;
    const nodeEl = document.getElementById(node.id);
    dragOffset.x = e.clientX - nodeEl.offsetLeft;
    dragOffset.y = e.clientY - nodeEl.offsetTop;

    document.addEventListener('mousemove', onDrag);
    document.addEventListener('mouseup', stopDrag);
}

function onDrag(e) {
    if (!draggedNode) return;

    const nodeEl = document.getElementById(draggedNode.id);
    const newX = (e.clientX - dragOffset.x) / zoom;
    const newY = (e.clientY - dragOffset.y) / zoom;

    nodeEl.style.left = newX + 'px';
    nodeEl.style.top = newY + 'px';

    draggedNode.x = newX;
    draggedNode.y = newY;

    updateConnections();
}

function stopDrag() {
    draggedNode = null;
    document.removeEventListener('mousemove', onDrag);
    document.removeEventListener('mouseup', stopDrag);
}

// Conexiones entre nodos
function startConnection(e) {
    e.stopPropagation();
    isConnecting = true;
    connectionStart = {
        nodeId: e.target.dataset.nodeId,
        type: e.target.dataset.type,
        index: e.target.dataset.index || 0,
        element: e.target
    };
}

function endConnection(e) {
    e.stopPropagation();
    if (!isConnecting || !connectionStart) return;

    const endNodeId = e.target.dataset.nodeId;
    const endType = e.target.dataset.type;

    // Validar conexion
    if (connectionStart.nodeId !== endNodeId &&
        connectionStart.type !== endType) {

        const connection = {
            from: connectionStart.type === 'output' ? connectionStart.nodeId : endNodeId,
            to: connectionStart.type === 'input' ? connectionStart.nodeId : endNodeId,
            fromIndex: connectionStart.type === 'output' ? connectionStart.index : 0
        };

        // Evitar duplicados
        const exists = connections.some(c =>
            c.from === connection.from && c.to === connection.to
        );

        if (!exists) {
            connections.push(connection);
            updateConnections();
        }
    }

    isConnecting = false;
    connectionStart = null;
}

function updateConnections() {
    connectionsSvg.innerHTML = '';

    connections.forEach(conn => {
        const fromNode = document.getElementById(conn.from);
        const toNode = document.getElementById(conn.to);

        if (!fromNode || !toNode) return;

        const fromPoint = fromNode.querySelector('.connection-point.output');
        const toPoint = toNode.querySelector('.connection-point.input');

        if (!fromPoint || !toPoint) return;

        const fromRect = fromPoint.getBoundingClientRect();
        const toRect = toPoint.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();

        const x1 = fromRect.left + fromRect.width / 2 - canvasRect.left;
        const y1 = fromRect.top + fromRect.height / 2 - canvasRect.top;
        const x2 = toRect.left + toRect.width / 2 - canvasRect.left;
        const y2 = toRect.top + toRect.height / 2 - canvasRect.top;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const midX = (x1 + x2) / 2;
        path.setAttribute('d', 'M ' + x1 + ' ' + y1 + ' C ' + midX + ' ' + y1 + ', ' + midX + ' ' + y2 + ', ' + x2 + ' ' + y2);
        path.setAttribute('class', 'connection-line');

        path.addEventListener('click', () => {
            if (confirm('Eliminar conexion?')) {
                connections = connections.filter(c => c !== conn);
                updateConnections();
            }
        });

        connectionsSvg.appendChild(path);
    });
}

// Seleccionar nodo
function selectNode(nodeId) {
    document.querySelectorAll('.workflow-node').forEach(n => {
        n.classList.remove('selected');
    });

    const nodeEl = document.getElementById(nodeId);
    if (nodeEl) {
        nodeEl.classList.add('selected');
        selectedNode = nodes.find(n => n.id === nodeId);
        updatePropertiesPanel();
    }
}

function updatePropertiesPanel() {
    if (!selectedNode) {
        propertiesContent.innerHTML = '<p>Selecciona un nodo para ver sus propiedades</p>';
        return;
    }

    const nodeConfig = nodeTypes[selectedNode.type];
    let html = '<h4>' + nodeConfig.icon + ' ' + selectedNode.name + '</h4>';
    html += '<p>Tipo: ' + nodeConfig.name + '</p>';
    html += '<p>ID: ' + selectedNode.id + '</p>';
    html += '<button onclick="openNodeConfig(selectedNode)">Configurar</button>';
    html += '<button onclick="deleteNode(selectedNode.id)" style="background:#e94560;margin-top:10px;">Eliminar</button>';

    propertiesContent.innerHTML = html;
}

// Eliminar nodo
function deleteNode(nodeId) {
    const nodeEl = document.getElementById(nodeId);
    if (nodeEl) {
        nodeEl.remove();
    }
    nodes = nodes.filter(n => n.id !== nodeId);
    connections = connections.filter(c => c.from !== nodeId && c.to !== nodeId);
    updateConnections();
    selectedNode = null;
    updatePropertiesPanel();
}

// Configuracion de nodo (modal)
function openNodeConfig(node) {
    const nodeConfig = nodeTypes[node.type];
    modalTitle.textContent = 'Configurar ' + nodeConfig.name;

    let html = '';
    html += '<label>Nombre:</label>';
    html += '<input type="text" id="config-name" value="' + node.name + '">';

    if (node.type === 'google-sheets') {
        html += '<label>Operacion:</label>';
        html += '<select id="config-operation">';
        html += '<option value="read">Leer datos</option>';
        html += '<option value="write">Escribir datos</option>';
        html += '<option value="append">Agregar fila</option>';
        html += '</select>';
        html += '<label>Rango (ej: A1:D10):</label>';
        html += '<input type="text" id="config-range" value="' + (node.config.range || 'A1:Z100') + '">';
    } else if (node.type === 'http-request') {
        html += '<label>Metodo:</label>';
        html += '<select id="config-method">';
        html += '<option value="GET">GET</option>';
        html += '<option value="POST">POST</option>';
        html += '<option value="PUT">PUT</option>';
        html += '<option value="DELETE">DELETE</option>';
        html += '</select>';
        html += '<label>URL:</label>';
        html += '<input type="text" id="config-url" value="' + (node.config.url || '') + '">';
    } else if (node.type === 'function') {
        html += '<label>Codigo JavaScript:</label>';
        html += '<textarea id="config-code" rows="6">' + (node.config.code || 'return items;') + '</textarea>';
    } else if (node.type === 'if') {
        html += '<label>Condicion:</label>';
        html += '<input type="text" id="config-condition" value="' + (node.config.condition || '') + '">';
    } else if (node.type === 'trigger') {
        html += '<label>Programacion (cron):</label>';
        html += '<input type="text" id="config-schedule" value="' + (node.config.schedule || '* * * * *') + '">';
    } else if (node.type === 'webhook') {
                // Usar configuracion extendida de webhook-config.js si esta disponible
                        if (typeof generateWebhookConfigHTML === 'function') {
                                        html += generateWebhookConfigHTML(node);
                        }                                                
    } else if (node.type === 'google-form') {
        html += '<label>Form ID:</label>';
        html += '<input type="text" id="config-form-id" value="' + (node.config.formId || '') + '">';
        html += '<label>Trigger en:</label>';
        html += '<select id="config-form-trigger">';
        html += '<option value="submit"' + (node.config.triggerOn === 'submit' ? ' selected' : '') + '>Nueva respuesta</option>';
        html += '<option value="edit"' + (node.config.triggerOn === 'edit' ? ' selected' : '') + '>Respuesta editada</option>';
        html += '</select>';
    } else if (node.type === 'openai') {
        html += '<label>Modelo:</label>';
        html += '<select id="config-model">';
        html += '<option value="gpt-4"' + (node.config.model === 'gpt-4' ? ' selected' : '') + '>GPT-4</option>';
        html += '<option value="gpt-4-turbo"' + (node.config.model === 'gpt-4-turbo' ? ' selected' : '') + '>GPT-4 Turbo</option>';
        html += '<option value="gpt-3.5-turbo"' + (node.config.model === 'gpt-3.5-turbo' ? ' selected' : '') + '>GPT-3.5 Turbo</option>';
        html += '</select>';
        html += '<label>System Prompt:</label>';
        html += '<textarea id="config-system-prompt" rows="3">' + (node.config.systemPrompt || 'You are a helpful assistant.') + '</textarea>';
        html += '<label>User Prompt:</label>';
        html += '<textarea id="config-user-prompt" rows="3">' + (node.config.userPrompt || '') + '</textarea>';
    } else if (node.type === 'ai-agent') {
        // Usar configuracion extendida de ai-agent-config.js
        if (typeof generateAIAgentConfigHTML === 'function') {
            html += generateAIAgentConfigHTML(node);
        }
    } else if (node.type === 'slack') {
        html += '<label>Canal:</label>';
        html += '<input type="text" id="config-channel" value="' + (node.config.channel || '#general') + '">';
        html += '<label>Mensaje:</label>';
        html += '<textarea id="config-message" rows="4">' + (node.config.message || '') + '</textarea>';
    } else if (node.type === 'code') {
        html += '<label>Numero de entradas:</label>';
        html += '<select id="config-input-count">';
        html += '<option value="1"' + (node.config.inputCount === 1 ? ' selected' : '') + '>1</option>';
        html += '<option value="2"' + ((node.config.inputCount || 2) === 2 ? ' selected' : '') + '>2</option>';
        html += '</select>';
        html += '<label>Codigo JavaScript:</label>';
        html += '<textarea id="config-code" rows="6">' + (node.config.code || 'return input1;') + '</textarea>';
    } else if (node.type === 'discord') {
        html += '<label>Webhook URL:</label>';
        html += '<input type="text" id="config-discord-webhook" value="' + (node.config.webhookUrl || '') + '">';
        html += '<label>Mensaje:</label>';
        html += '<textarea id="config-discord-message" rows="4">' + (node.config.message || '') + '</textarea>';
    }

    modalBody.innerHTML = html;
    modal.classList.add('active');

    document.getElementById('save-node-config').onclick = () => {
        saveNodeConfig(node);
    };
}

function saveNodeConfig(node) {
    node.name = document.getElementById('config-name').value;

    if (node.type === 'google-sheets') {
        node.config.operation = document.getElementById('config-operation').value;
        node.config.range = document.getElementById('config-range').value;
    } else if (node.type === 'http-request') {
        node.config.method = document.getElementById('config-method').value;
        node.config.url = document.getElementById('config-url').value;
    } else if (node.type === 'function') {
        node.config.code = document.getElementById('config-code').value;
    } else if (node.type === 'if') {
        node.config.condition = document.getElementById('config-condition').value;
    } else if (node.type === 'trigger') {
        node.config.schedule = document.getElementById('config-schedule').value;
    } else if (node.type === 'webhook') {
        node.config.webhookUrl = document.getElementById('config-webhook-url').value;
        node.config.method = document.getElementById('config-webhook-method').value;
    } else if (node.type === 'google-form') {
        node.config.formId = document.getElementById('config-form-id').value;
        node.config.triggerOn = document.getElementById('config-trigger-on').value;
    } else if (node.type === 'openai') {
        node.config.model = document.getElementById('config-model').value;
        node.config.systemPrompt = document.getElementById('config-system-prompt').value;
        node.config.userPrompt = document.getElementById('config-user-prompt').value;
    } else if (node.type === 'slack') {
        node.config.channel = document.getElementById('config-slack-channel').value;
        node.config.message = document.getElementById('config-slack-message').value;
    } else if (node.type === 'code') {
        node.config.code = document.getElementById('config-code').value;
        node.config.inputCount = parseInt(document.getElementById('config-input-count').value);
    } else if (node.type === 'discord') {
        node.config.webhookUrl = document.getElementById('config-discord-webhook').value;
        node.config.message = document.getElementById('config-discord-message').value;
    } else if (node.type === 'ai-agent') {
        // Usar funcion de guardado de ai-agent-config.js
        if (typeof saveAIAgentConfig === 'function') {
            saveAIAgentConfig(node);
        }
    }

    // Actualizar visual
    const nodeEl = document.getElementById(node.id);
    nodeEl.querySelector('.node-title').textContent = node.name;

    modal.classList.remove('active');
    updatePropertiesPanel();
}

function initModal() {
    document.querySelector('.close-modal').addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
}

// Eventos del canvas
function initCanvasEvents() {
    canvas.addEventListener('click', (e) => {
        if (e.target === canvas) {
            selectedNode = null;
            document.querySelectorAll('.workflow-node').forEach(n => {
                n.classList.remove('selected');
            });
            updatePropertiesPanel();
        }
    });
}

// Toolbar
function initToolbar() {
    document.getElementById('run-workflow').addEventListener('click', runWorkflow);
        document.getElementById('stop-workflow').addEventListener('click', stopWorkflow);
    document.getElementById('save-workflow').addEventListener('click', saveWorkflow);
    document.getElementById('clear-canvas').addEventListener('click', clearCanvas);
    document.getElementById('zoom-in').addEventListener('click', () => {
        zoom = Math.min(zoom + 0.1, 2);
        canvas.style.transform = 'scale(' + zoom + ')';
    });
    document.getElementById('zoom-out').addEventListener('click', () => {
        zoom = Math.max(zoom - 0.1, 0.5);
        canvas.style.transform = 'scale(' + zoom + ')';
    });
}

function runWorkflow() {
    console.log('Ejecutando workflow...');
        
    console.log('Nodos:', nodes);
    console.log('Conexiones:', connections);

    // Encontrar nodo trigger
    const trigger = nodes.find(n => n.type === 'trigger');
    if (!trigger) {
        alert('Necesitas un nodo Trigger para iniciar el workflow');
        return;
    }

        // Mostrar estado de ejecucion (solo despues de validar que hay trigger)
            document.getElementById('run-workflow').style.display = 'none';
                document.getElementById('stop-workflow').style.display = 'inline-block';
                    document.getElementById('workflow-status').style.display = 'inline-block';

        // Usar el ejecutor en segundo plano si está disponible
        if (typeof backgroundExecutor !== 'undefined' && backgroundExecutor) {
            const workflowData = {
                nodes: nodes,
                connections: connections,
                sheetsData: sheetsData
            };
            backgroundExecutor.start(nodes, connections);
        } else {
            // Fallback: ejecutar de forma tradicional
            executeNode(trigger.id, {});
        }
}

async function executeNode(nodeId, data) {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

        // Agregar clase de ejecucion al nodo
        const nodeEl = document.getElementById(nodeId);
        if (nodeEl) {
            nodeEl.classList.add('executing');
            nodeEl.classList.remove('completed', 'error');
        }

    console.log('Ejecutando nodo:', node.name, data);

    let result = data;

    // Procesar segun tipo
    if (node.type === 'google-sheets' && sheetsData) {
        if (node.config.operation === 'read') {
            result = { data: sheetsData };
        }
    } else if (node.type === 'function') {
        try {
            const fn = new Function('items', node.config.code || 'return items;');
            result = fn(data);
        } catch (e) {
            console.error('Error en funcion:', e);
        }
    } else if (node.type === "code") {
        try {
            const inputs = { input1: data, input2: data };
            const code = node.config.code || "return input1;";
            const fn = new Function("input1", "input2", code);
            result = fn(inputs.input1, inputs.input2);
        } catch (e) {
            console.error("Error en Code:", e);
        }
    }


        // Marcar nodo como completado
        if (nodeEl) {
            nodeEl.classList.remove('executing');
            nodeEl.classList.add('completed');
        }
        
        // Esperar un momento para ver la animacion
        await new Promise(resolve => setTimeout(resolve, 500));
    // Buscar siguiente nodo
    const nextConn = connections.find(c => c.from === nodeId);
    if (nextConn) {
        executeNode(nextConn.to, result);
    } else {
        console.log('Workflow completado. Resultado:', result);
        alert('Workflow ejecutado! Ver consola para resultados.');
                // Restaurar botones
                document.getElementById('run-workflow').style.display = 'inline-block';
                document.getElementById('stop-workflow').style.display = 'none';
                document.getElementById('workflow-status').style.display = 'none';
    }
}

function saveWorkflow() {
    const workflow = {
        nodes: nodes,
        connections: connections
    };
    const json = JSON.stringify(workflow, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow-multisheet.json';
    a.click();
}

function clearCanvas() {
    if (confirm('Limpiar todo el canvas?')) {
        canvas.innerHTML = '';
        connectionsSvg.innerHTML = '';
        nodes = [];
        connections = [];
        selectedNode = null;
        updatePropertiesPanel();
    }
}

// Conexion con Google Sheets
function initSheetsConnection() {
    document.getElementById('connect-sheets').addEventListener('click', connectToSheets);
}

async function connectToSheets() {
    const url = document.getElementById('sheets-url').value;
    const status = document.getElementById('sheets-status');

    if (!url) {
        status.textContent = 'Por favor ingresa un link de Google Sheets';
        status.style.color = '#e94560';
        return;
    }

    // Extraer ID del sheet
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) {
        status.textContent = 'Link invalido. Usa el formato de Google Sheets';
        status.style.color = '#e94560';
        return;
    }

    const sheetId = match[1];
    status.textContent = 'Conectando...';
    status.style.color = '#f39c12';

    try {
        // Usar la API publica de Google Sheets (requiere que el sheet sea publico)
        const apiUrl = 'https://docs.google.com/spreadsheets/d/' + sheetId + '/gviz/tq?tqx=out:json';

        const response = await fetch(apiUrl);
        const text = await response.text();

        // Parsear respuesta
        const jsonStr = text.match(/google.visualization.Query.setResponse\((.*)\);/);
        if (jsonStr) {
            const data = JSON.parse(jsonStr[1]);
            sheetsData = parseGoogleSheetsData(data);
            status.textContent = 'Conectado! ' + sheetsData.length + ' filas cargadas';
            status.style.color = '#4ecca3';
            console.log('Datos de Google Sheets:', sheetsData);
        }
    } catch (error) {
        console.error('Error conectando:', error);
        status.textContent = 'Error: Asegurate que el sheet sea publico';
        status.style.color = '#e94560';
    }
}

function parseGoogleSheetsData(data) {
    const table = data.table;
    const cols = table.cols.map(c => c.label || c.id);
    const rows = table.rows.map(row => {
        const obj = {};
        row.c.forEach((cell, i) => {
            obj[cols[i]] = cell ? cell.v : null;
        });
        return obj;
    });
    return rows;
}

// Keyboard shortcuts - Delete node with Delete/Backspace key
document.addEventListener('keydown', function(e) {
    // Check if Delete or Backspace key is pressed
    if (e.key === 'Delete' || e.key === 'Backspace') {
        // Don't delete if user is typing in an input field
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
            return;
        }
        
        // Delete selected node if one is selected
        if (selectedNode) {
            e.preventDefault();
            deleteNode(selectedNode.id);
        }
    }
    
    // Escape key to deselect node
    if (e.key === 'Escape') {
        if (selectedNode) {
            document.querySelectorAll('.workflow-node').forEach(n => {
                n.classList.remove('selected');
            });
            selectedNode = null;
            updatePropertiesPanel();
        }
        // Close modal if open
        if (modal && modal.style.display === 'flex') {
            modal.style.display = 'none';
        }
    }
});

// Funcion para detener workflow y refrescar datos
function stopWorkflow() {
    console.log('Deteniendo workflow...');

        // Detener el ejecutor en segundo plano si está activo
        if (typeof backgroundExecutor !== 'undefined' && backgroundExecutor) {
            backgroundExecutor.stop();
        }
    
    // Ocultar estado y mostrar boton ejecutar
    document.getElementById('run-workflow').style.display = 'inline-block';
    document.getElementById('stop-workflow').style.display = 'none';
    document.getElementById('workflow-status').style.display = 'none';
    
    // Refrescar datos en segundo plano
    if (connectedSpreadsheetId) {
        loadSheetData(connectedSpreadsheetId).then(() => {
            console.log('Datos actualizados');
        });
    }
    
    alert('Workflow detenido. Datos actualizados.');
}

// Funcion para hacer el modal arrastrable
function initDraggableModal() {
    const modal = document.getElementById('node-modal');
    const modalContent = modal.querySelector('.modal-content');
    const header = document.getElementById('modal-header');
    
    let isDragging = false;
    let currentX, currentY, initialX, initialY;
    let xOffset = 0, yOffset = 0;
    
    header.addEventListener('mousedown', dragStart);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', dragEnd);
    
    function dragStart(e) {
        initialX = e.clientX - xOffset;
        initialY = e.clientY - yOffset;
        if (e.target === header || header.contains(e.target)) {
            isDragging = true;
        }
    }
    
    function drag(e) {
        if (isDragging) {
            e.preventDefault();
            currentX = e.clientX - initialX;
            currentY = e.clientY - initialY;
            xOffset = currentX;
            yOffset = currentY;
            modalContent.style.transform = 'translate(' + currentX + 'px, ' + currentY + 'px)';
        }
    }
    
    function dragEnd() {
        isDragging = false;
    }
    
    // Resetear posicion cuando se abre el modal
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            xOffset = 0;
            yOffset = 0;
            modalContent.style.transform = 'translate(0, 0)';
        }
    });
}

// Inicializar modal arrastrable
document.addEventListener('DOMContentLoaded', initDraggableModal);











