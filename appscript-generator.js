// ========================================
// APPSCRIPT GENERATOR - Genera código AppScript desde el workflow
// ========================================

// Función principal para generar código AppScript
function generateAppScript() {
    const workflow = { nodes: nodes, connections: connections };
    
    let code = `// ========================================
// CÓDIGO GENERADO AUTOMÁTICAMENTE
// Workflow Editor - ${new Date().toLocaleString()}
// ========================================

// ========================================
// FUNCIONES CRUD PARA TABLAS
// ========================================

/**
 * Crear una nueva hoja/tabla
 * @param {string} tableName - Nombre de la tabla
 * @param {Array} headers - Array con los nombres de las columnas
 */
function crearTabla(tableName, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tableName);
  if (!sheet) {
    sheet = ss.insertSheet(tableName);
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }
  }
  return sheet;
}

/**
 * Ver/Leer datos de una tabla
 * @param {string} tableName - Nombre de la tabla
 * @param {string} range - Rango opcional (ej: "A1:D10")
 */
function verTabla(tableName, range) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tableName);
  if (!sheet) return null;
  
  if (range) {
    return sheet.getRange(range).getValues();
  }
  return sheet.getDataRange().getValues();
}

/**
 * Agregar fila a una tabla
 * @param {string} tableName - Nombre de la tabla
 * @param {Array} rowData - Datos de la fila
 */
function agregarFila(tableName, rowData) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tableName);
  if (!sheet) return false;
  
  sheet.appendRow(rowData);
  return true;
}

/**
 * Editar celda específica
 * @param {string} tableName - Nombre de la tabla
 * @param {string} cell - Celda (ej: "A1")
 * @param {any} value - Nuevo valor
 */
function editarCelda(tableName, cell, value) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tableName);
  if (!sheet) return false;
  
  sheet.getRange(cell).setValue(value);
  return true;
}

/**
 * Editar fila completa
 * @param {string} tableName - Nombre de la tabla
 * @param {number} rowNumber - Número de fila
 * @param {Array} rowData - Nuevos datos
 */
function editarFila(tableName, rowNumber, rowData) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tableName);
  if (!sheet) return false;
  
  sheet.getRange(rowNumber, 1, 1, rowData.length).setValues([rowData]);
  return true;
}

/**
 * Eliminar fila
 * @param {string} tableName - Nombre de la tabla
 * @param {number} rowNumber - Número de fila a eliminar
 */
function eliminarFila(tableName, rowNumber) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tableName);
  if (!sheet) return false;
  
  sheet.deleteRow(rowNumber);
  return true;
}

/**
 * Eliminar tabla/hoja
 * @param {string} tableName - Nombre de la tabla
 */
function eliminarTabla(tableName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tableName);
  if (sheet) {
    ss.deleteSheet(sheet);
    return true;
  }
  return false;
}

/**
 * Buscar en tabla
 * @param {string} tableName - Nombre de la tabla
 * @param {string} searchValue - Valor a buscar
 */
function buscarEnTabla(tableName, searchValue) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(tableName);
  if (!sheet) return [];
  
  var data = sheet.getDataRange().getValues();
  var results = [];
  
  for (var i = 0; i < data.length; i++) {
    for (var j = 0; j < data[i].length; j++) {
      if (String(data[i][j]).toLowerCase().includes(String(searchValue).toLowerCase())) {
        results.push({row: i + 1, col: j + 1, value: data[i][j], rowData: data[i]});
      }
    }
  }
  return results;
}

/**
 * Listar todas las tablas/hojas
 */
function listarTablas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = ss.getSheets();
  return sheets.map(function(sheet) { return sheet.getName(); });
}

// ========================================
// FUNCIONES DEL WORKFLOW
// ========================================

`;

    // Generar funciones para cada nodo
    const sortedNodes = topologicalSort(workflow.nodes, workflow.connections);
    
    sortedNodes.forEach((node, index) => {
        code += generateNodeFunction(node, index);
    });

    // Generar función principal del workflow
    code += generateMainWorkflow(sortedNodes, workflow.connections);

    // Agregar función doPost para webhook
    code += `
// ========================================
// WEB APP - Endpoint para recibir datos
// ========================================

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var result = ejecutarWorkflow(data);
    return ContentService.createTextOutput(JSON.stringify({success: true, result: result}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({success: false, error: error.toString()}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  var result = ejecutarWorkflow(e.parameter || {});
  return ContentService.createTextOutput(JSON.stringify({success: true, result: result}))
    .setMimeType(ContentService.MimeType.JSON);
}

// ========================================
// MENÚ PERSONALIZADO
// ========================================

function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('🔧 Workflow')
    .addItem('▶️ Ejecutar Workflow', 'ejecutarWorkflow')
    .addSeparator()
    .addItem('➕ Crear Tabla', 'menuCrearTabla')
    .addItem('📋 Listar Tablas', 'menuListarTablas')
    .addItem('🗑️ Eliminar Tabla', 'menuEliminarTabla')
    .addToUi();
}

function menuCrearTabla() {
  var ui = SpreadsheetApp.getUi();
  var response = ui.prompt('Crear Tabla', 'Nombre de la tabla:', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() == ui.Button.OK) {
    var tableName = response.getResponseText();
    var headersResponse = ui.prompt('Columnas', 'Headers separados por coma:', ui.ButtonSet.OK_CANCEL);
    if (headersResponse.getSelectedButton() == ui.Button.OK) {
      var headers = headersResponse.getResponseText().split(',').map(function(h) { return h.trim(); });
      crearTabla(tableName, headers);
      ui.alert('Tabla "' + tableName + '" creada exitosamente!');
    }
  }
}

function menuListarTablas() {
  var tablas = listarTablas();
  SpreadsheetApp.getUi().alert('Tablas disponibles:\\n\\n' + tablas.join('\\n'));
}

function menuEliminarTabla() {
  var ui = SpreadsheetApp.getUi();
  var tablas = listarTablas();
  var response = ui.prompt('Eliminar Tabla', 'Tablas: ' + tablas.join(', ') + '\\n\\nNombre de la tabla a eliminar:', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() == ui.Button.OK) {
    var tableName = response.getResponseText();
    if (eliminarTabla(tableName)) {
      ui.alert('Tabla "' + tableName + '" eliminada!');
    } else {
      ui.alert('No se encontró la tabla "' + tableName + '"');
    }
  }
}
`;

    return code;
}

// Ordenar nodos topológicamente
function topologicalSort(nodes, connections) {
    const sorted = [];
    const visited = new Set();
    
    // Encontrar nodos iniciales (sin inputs)
    const startNodes = nodes.filter(n => {
        const nodeConfig = nodeTypes[n.type];
        return nodeConfig && nodeConfig.inputs === 0;
    });
    
    function visit(nodeId) {
        if (visited.has(nodeId)) return;
        visited.add(nodeId);
        
        const node = nodes.find(n => n.id === nodeId);
        if (node) sorted.push(node);
        
        // Encontrar nodos conectados
        connections.filter(c => c.from === nodeId).forEach(conn => {
            visit(conn.to);
        });
    }
    
    startNodes.forEach(n => visit(n.id));
    
    // Agregar nodos no visitados
    nodes.forEach(n => {
        if (!visited.has(n.id)) sorted.push(n);
    });
    
    return sorted;
}

// Generar función para cada tipo de nodo
function generateNodeFunction(node, index) {
    const funcName = `node_${node.type.replace(/-/g, '_')}_${index}`;
    let code = '';
    
    switch(node.type) {
        case 'webhook':
            code = `
function ${funcName}(input) {
  // Webhook: ${node.name}
  // Recibe datos externos
  return input;
}
`;
            break;
            
        case 'google-sheets':
            const op = node.config.operation || 'read';
            const range = node.config.range || 'A1:Z100';
            code = `
function ${funcName}(input) {
  // Google Sheets: ${node.name}
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  ${op === 'read' ? `return sheet.getRange("${range}").getValues();` : ''}
  ${op === 'write' ? `sheet.getRange("${range}").setValues(input); return input;` : ''}
  ${op === 'append' ? `sheet.appendRow(Array.isArray(input) ? input : [input]); return input;` : ''}
}
`;
            break;
            
        case 'function':
        case 'code':
            const userCode = (node.config.code || 'return input;').replace(/`/g, '\\`');
            code = `
function ${funcName}(input) {
  // Code: ${node.name}
  var items = input;
  var input1 = input;
  var input2 = input;
  ${userCode}
}
`;
            break;
            
        case 'if':
            const condition = node.config.condition || 'true';
            code = `
function ${funcName}(input) {
  // IF: ${node.name}
  if (${condition}) {
    return {branch: 'true', data: input};
  } else {
    return {branch: 'false', data: input};
  }
}
`;
            break;
            
        case 'openai':
            code = `
function ${funcName}(input) {
  // OpenAI: ${node.name}
  // Nota: Requiere configurar API key
  var apiKey = PropertiesService.getScriptProperties().getProperty('OPENAI_API_KEY');
  var model = "${node.config.model || 'gpt-3.5-turbo'}";
  var systemPrompt = "${(node.config.systemPrompt || '').replace(/"/g, '\\"')}";
  var userPrompt = "${(node.config.userPrompt || '').replace(/"/g, '\\"')}";
  
  if (!apiKey) return {error: 'API Key no configurada'};
  
  var payload = {
    model: model,
    messages: [
      {role: "system", content: systemPrompt},
      {role: "user", content: userPrompt || JSON.stringify(input)}
    ]
  };
  
  var options = {
    method: "post",
    contentType: "application/json",
    headers: {"Authorization": "Bearer " + apiKey},
    payload: JSON.stringify(payload)
  };
  
  var response = UrlFetchApp.fetch("https://api.openai.com/v1/chat/completions", options);
  var json = JSON.parse(response.getContentText());
  return json.choices[0].message.content;
}
`;
            break;
            
        case 'http-request':
            code = `
function ${funcName}(input) {
  // HTTP Request: ${node.name}
  var url = "${node.config.url || ''}";
  var method = "${node.config.method || 'GET'}";
  
  var options = {method: method.toLowerCase()};
  if (method !== 'GET' && input) {
    options.contentType = 'application/json';
    options.payload = JSON.stringify(input);
  }
  
  var response = UrlFetchApp.fetch(url, options);
  return JSON.parse(response.getContentText());
}
`;
            break;
            
        case 'slack':
            code = `
function ${funcName}(input) {
  // Slack: ${node.name}
  var webhookUrl = PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK');
  var message = "${(node.config.message || '').replace(/"/g, '\\"')}" || JSON.stringify(input);
  
  if (!webhookUrl) return {error: 'Slack webhook no configurado'};
  
  UrlFetchApp.fetch(webhookUrl, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({text: message})
  });
  return input;
}
`;
            break;
            
        case 'discord':
            code = `
function ${funcName}(input) {
  // Discord: ${node.name}
  var webhookUrl = "${node.config.webhookUrl || ''}";
  var message = "${(node.config.message || '').replace(/"/g, '\\"')}" || JSON.stringify(input);
  
  if (!webhookUrl) return {error: 'Discord webhook no configurado'};
  
  UrlFetchApp.fetch(webhookUrl, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({content: message})
  });
  return input;
}
`;
            break;
            
        default:
            code = `
function ${funcName}(input) {
  // ${node.type}: ${node.name}
  return input;
}
`;
    }
    
    return code;
}

// Generar función principal del workflow
function generateMainWorkflow(sortedNodes, connections) {
    let code = `
// ========================================
// FUNCIÓN PRINCIPAL DEL WORKFLOW
// ========================================

function ejecutarWorkflow(inputData) {
  var data = inputData || {};
  Logger.log('Iniciando workflow...');
  
`;
    
    sortedNodes.forEach((node, index) => {
        const funcName = `node_${node.type.replace(/-/g, '_')}_${index}`;
        code += `  // Ejecutar: ${node.name}\n`;
        code += `  data = ${funcName}(data);\n`;
        code += `  Logger.log('${node.name}: ' + JSON.stringify(data));\n\n`;
    });
    
    code += `  Logger.log('Workflow completado!');\n`;
    code += `  return data;\n`;
    code += `}\n`;
    
    return code;
}

// Mostrar modal con código generado
function showAppScriptModal() {
    const code = generateAppScript();
    
    const modal = document.createElement('div');
    modal.id = 'appscript-modal';
    modal.innerHTML = `
        <div class="appscript-modal-content">
            <div class="appscript-modal-header">
                <h3>📜 Código AppScript Generado</h3>
                <button onclick="closeAppScriptModal()" class="close-btn">&times;</button>
            </div>
            <div class="appscript-modal-body">
                <p>Copia este código y pégalo en Google Apps Script (Extensiones > Apps Script)</p>
                <textarea id="appscript-code" readonly>${code}</textarea>
            </div>
            <div class="appscript-modal-footer">
                <button onclick="copyAppScriptCode()" class="btn-copy">📋 Copiar Código</button>
                <button onclick="downloadAppScriptCode()" class="btn-download">💾 Descargar .gs</button>
                <button onclick="closeAppScriptModal()" class="btn-close">Cerrar</button>
            </div>
        </div>
    `;
    
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 2000;
    `;
    
    document.body.appendChild(modal);
    
    // Agregar estilos
    const style = document.createElement('style');
    style.id = 'appscript-modal-styles';
    style.textContent = `
        .appscript-modal-content {
            background: #1a1a2e;
            border-radius: 10px;
            width: 80%;
            max-width: 900px;
            max-height: 80vh;
            display: flex;
            flex-direction: column;
            border: 2px solid #4ecca3;
        }
        .appscript-modal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px 20px;
            background: #0f3460;
            border-radius: 8px 8px 0 0;
        }
        .appscript-modal-header h3 {
            margin: 0;
            color: #4ecca3;
        }
        .appscript-modal-header .close-btn {
            background: none;
            border: none;
            color: #e94560;
            font-size: 1.5rem;
            cursor: pointer;
        }
        .appscript-modal-body {
            padding: 20px;
            flex: 1;
            overflow: hidden;
            display: flex;
            flex-direction: column;
        }
        .appscript-modal-body p {
            color: #c9d1d9;
            margin-bottom: 10px;
        }
        #appscript-code {
            flex: 1;
            background: #0d1117;
            color: #4ecca3;
            border: 1px solid #333;
            border-radius: 5px;
            padding: 15px;
            font-family: 'Consolas', monospace;
            font-size: 12px;
            resize: none;
            min-height: 400px;
        }
        .appscript-modal-footer {
            padding: 15px 20px;
            background: #161b22;
            border-radius: 0 0 8px 8px;
            display: flex;
            gap: 10px;
            justify-content: flex-end;
        }
        .appscript-modal-footer button {
            padding: 10px 20px;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            font-weight: bold;
        }
        .btn-copy {
            background: #4ecca3;
            color: #0d1117;
        }
        .btn-download {
            background: #3498db;
            color: white;
        }
        .btn-close {
            background: #6c757d;
            color: white;
        }
    `;
    document.head.appendChild(style);
}

function closeAppScriptModal() {
    const modal = document.getElementById('appscript-modal');
    const style = document.getElementById('appscript-modal-styles');
    if (modal) modal.remove();
    if (style) style.remove();
}

function copyAppScriptCode() {
    const textarea = document.getElementById('appscript-code');
    textarea.select();
    document.execCommand('copy');
    alert('✅ Código copiado al portapapeles!');
}

function downloadAppScriptCode() {
    const code = document.getElementById('appscript-code').value;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow-code.gs';
    a.click();
    URL.revokeObjectURL(url);
}

// Agregar botón a la toolbar
function addAppScriptButton() {
    const toolbar = document.querySelector('.toolbar');
    if (!toolbar) return;
    
    // Verificar si ya existe
    if (document.getElementById('generate-appscript')) return;
    
    const btn = document.createElement('button');
    btn.id = 'generate-appscript';
    btn.innerHTML = '📜 AppScript';
    btn.onclick = showAppScriptModal;
    btn.title = 'Generar código AppScript del workflow';
    
    // Insertar después del botón de consola
    const consoleBtn = document.getElementById('show-console');
    if (consoleBtn) {
        consoleBtn.after(btn);
    } else {
        toolbar.appendChild(btn);
    }
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(addAppScriptButton, 500);
});

console.log('✅ appscript-generator.js cargado');
