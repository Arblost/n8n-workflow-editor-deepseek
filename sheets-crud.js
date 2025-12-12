// ========================================
// GOOGLE SHEETS CRUD OPERATIONS
// Operaciones de Crear, Leer, Modificar, Eliminar
// ========================================

// Configuración de la API de Google Sheets
const SHEETS_API_CONFIG = {
    apiKey: '', // Se configura desde la UI
    spreadsheetId: '',
    currentSheet: 'Hoja 1'
};

// Tipos de operaciones disponibles
const CRUD_OPERATIONS = {
    READ: 'read',
    CREATE: 'create', 
    UPDATE: 'update',
    DELETE: 'delete',
    APPEND: 'append',
    CLEAR: 'clear'
};

// ========================================
// FUNCIONES DE LECTURA
// ========================================

// Leer datos de un rango específico usando JSONP para evitar CORS
function readSheetData(spreadsheetId, range, sheetName = 'Hoja 1') {
    return new Promise((resolve) => {
        // Si es Hoja 2, leer datos de Hoja 1
        if (sheetName === 'Hoja 2') {
            console.log('Hoja 2: Leyendo datos desde Hoja 1');
            const hoja1Data = typeof getHoja1Data === 'function' ? getHoja1Data() : window.hoja1Data;
            if (hoja1Data && hoja1Data.rows) {
                // Convertir formato de objeto a array para mantener consistencia
                const rows = hoja1Data.rows.map(row => {
                    return hoja1Data.headers.map(header => row[header] || '');
                });
                resolve({ success: true, data: rows, sourceSheet: 'Hoja 1' });
                return;
            }
        }
        
        // Obtener el gid (índice de hoja) basado en el nombre
        let gid = getSheetGid(sheetName);
        
        const callbackName = 'readCallback_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        
        // Construir URL con JSONP
        let url;
        if (gid !== null) {
            url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=responseHandler:${callbackName}&gid=${gid}&range=${encodeURIComponent(range)}`;
        } else {
            url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=responseHandler:${callbackName}&sheet=${encodeURIComponent(sheetName)}&range=${encodeURIComponent(range)}`;
        }
        
        console.log('Leyendo datos de:', sheetName, 'gid:', gid, 'rango:', range);
        
        // Timeout para manejar errores
        const timeout = setTimeout(() => {
            delete window[callbackName];
            resolve({ success: false, error: 'Tiempo de espera agotado' });
        }, 15000);
        
        // Callback JSONP
        window[callbackName] = function(response) {
            clearTimeout(timeout);
            delete window[callbackName];
            
            console.log('Respuesta recibida:', response);
            
            if (response.status === 'error') {
                resolve({ success: false, error: response.errors?.[0]?.message || 'Error desconocido' });
                return;
            }
            
            if (response.status !== 'ok') {
                resolve({ success: false, error: 'Estado de respuesta: ' + response.status });
                return;
            }
            
            const rows = [];
            if (response.table && response.table.rows) {
                response.table.rows.forEach(row => {
                    const rowData = [];
                    if (row.c) {
                        row.c.forEach(cell => {
                            rowData.push(cell ? (cell.v !== null && cell.v !== undefined ? cell.v : '') : '');
                        });
                    }
                    rows.push(rowData);
                });
            }
            
            console.log('Datos leídos:', rows.length, 'filas');
            resolve({ success: true, data: rows });
        };
        
        // Crear script JSONP
        const script = document.createElement('script');
        script.src = url;
        script.onerror = function() {
            clearTimeout(timeout);
            delete window[callbackName];
            resolve({ success: false, error: 'Error de conexión' });
        };
        document.body.appendChild(script);
        
        // Limpiar script después
        setTimeout(() => {
            if (script.parentNode) script.parentNode.removeChild(script);
        }, 20000);
    });
}

// Obtener el gid (índice) de una hoja basado en su nombre
function getSheetGid(sheetName) {
    if (typeof allSheets === 'undefined' || !allSheets.length) return null;
    
    for (let i = 0; i < allSheets.length; i++) {
        const sheet = allSheets[i];
        const name = typeof sheet === 'object' ? sheet.name : sheet;
        const id = typeof sheet === 'object' ? sheet.id : null;
        const sheetGid = typeof sheet === 'object' ? sheet.gid : null;
        
        if (name === sheetName) {
            // Si tiene gid directo, usarlo
            if (sheetGid !== null && sheetGid !== undefined) {
                return sheetGid;
            }
            // Si el id tiene formato 'gid-X', extraer X
            if (id && id.startsWith('gid-')) {
                return parseInt(id.replace('gid-', ''));
            }
            // Si no, usar el índice del array
            return i;
        }
    }
    
    // Si no se encuentra, intentar extraer número del nombre ("Hoja 1" -> 0)
    const match = sheetName.match(/Hoja\s*(\d+)/i);
    if (match) {
        return parseInt(match[1]) - 1;
    }
    
    return 0; // Por defecto, primera hoja
}

// Leer toda la hoja
async function readEntireSheet(spreadsheetId, sheetName = 'Hoja 1') {
    return await readSheetData(spreadsheetId, 'A1:ZZ1000', sheetName);
}

// Leer una fila específica
async function readRow(spreadsheetId, rowNumber, sheetName = 'Hoja 1') {
    return await readSheetData(spreadsheetId, `A${rowNumber}:ZZ${rowNumber}`, sheetName);
}

// Leer una columna específica
async function readColumn(spreadsheetId, column, sheetName = 'Hoja 1') {
    return await readSheetData(spreadsheetId, `${column}1:${column}1000`, sheetName);
}

// Buscar valor en la hoja
async function searchInSheet(spreadsheetId, searchValue, sheetName = 'Hoja 1') {
    const result = await readEntireSheet(spreadsheetId, sheetName);
    if (!result.success) return result;
    
    const matches = [];
    result.data.forEach((row, rowIndex) => {
        row.forEach((cell, colIndex) => {
            if (String(cell).toLowerCase().includes(String(searchValue).toLowerCase())) {
                matches.push({
                    row: rowIndex + 1,
                    column: colIndex + 1,
                    columnLetter: getColumnLetter(colIndex + 1),
                    value: cell,
                    rowData: row
                });
            }
        });
    });
    
    return { success: true, matches: matches };
}

// ========================================
// FUNCIONES DE ESCRITURA (usando Google Apps Script Web App)
// ========================================

// URL del Web App de Google Apps Script (el usuario debe configurar esto)
let APPS_SCRIPT_URL = localStorage.getItem('apps_script_url') || '';

// Configurar URL del Apps Script
function setAppsScriptUrl(url) {
    APPS_SCRIPT_URL = url;
    localStorage.setItem('apps_script_url', url);
}

// Escribir datos en un rango
async function writeSheetData(spreadsheetId, range, values, sheetName = 'Hoja 1') {
    if (!APPS_SCRIPT_URL) {
        return { 
            success: false, 
            error: 'Configura la URL del Apps Script primero. Ve a Configuración > Google Sheets API' 
        };
    }
    
    try {
        const response = await fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'write',
                spreadsheetId: spreadsheetId,
                sheetName: sheetName,
                range: range,
                values: values
            })
        });
        
        return { success: true, message: 'Datos enviados correctamente' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Agregar fila al final
async function appendRow(spreadsheetId, rowData, sheetName = 'Hoja 1') {
    if (!APPS_SCRIPT_URL) {
        return { 
            success: false, 
            error: 'Configura la URL del Apps Script primero' 
        };
    }
    
    try {
        const response = await fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'append',
                spreadsheetId: spreadsheetId,
                sheetName: sheetName,
                values: [rowData]
            })
        });
        
        return { success: true, message: 'Fila agregada correctamente' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Actualizar celda específica
async function updateCell(spreadsheetId, cell, value, sheetName = 'Hoja 1') {
    return await writeSheetData(spreadsheetId, cell, [[value]], sheetName);
}

// Actualizar fila completa
async function updateRow(spreadsheetId, rowNumber, rowData, sheetName = 'Hoja 1') {
    const range = `A${rowNumber}`;
    return await writeSheetData(spreadsheetId, range, [rowData], sheetName);
}

// Eliminar fila (limpiar contenido)
async function clearRow(spreadsheetId, rowNumber, sheetName = 'Hoja 1') {
    if (!APPS_SCRIPT_URL) {
        return { success: false, error: 'Configura la URL del Apps Script primero' };
    }
    
    try {
        const response = await fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'clearRow',
                spreadsheetId: spreadsheetId,
                sheetName: sheetName,
                rowNumber: rowNumber
            })
        });
        
        return { success: true, message: 'Fila eliminada correctamente' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Eliminar fila completamente (mover filas hacia arriba)
async function deleteRow(spreadsheetId, rowNumber, sheetName = 'Hoja 1') {
    if (!APPS_SCRIPT_URL) {
        return { success: false, error: 'Configura la URL del Apps Script primero' };
    }
    
    try {
        const response = await fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'deleteRow',
                spreadsheetId: spreadsheetId,
                sheetName: sheetName,
                rowNumber: rowNumber
            })
        });
        
        return { success: true, message: 'Fila eliminada completamente' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// ========================================
// UTILIDADES
// ========================================

// Convertir número de columna a letra
function getColumnLetter(colNum) {
    let letter = '';
    while (colNum > 0) {
        const remainder = (colNum - 1) % 26;
        letter = String.fromCharCode(65 + remainder) + letter;
        colNum = Math.floor((colNum - 1) / 26);
    }
    return letter;
}

// Convertir letra de columna a número
function getColumnNumber(colLetter) {
    let num = 0;
    for (let i = 0; i < colLetter.length; i++) {
        num = num * 26 + (colLetter.charCodeAt(i) - 64);
    }
    return num;
}

// Extraer ID del spreadsheet desde URL
function extractSpreadsheetId(url) {
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : null;
}

// ========================================
// UI PARA CONFIGURACIÓN DE NODO GOOGLE SHEETS
// ========================================

function createSheetsNodeConfigUI() {
    return `
        <div class="sheets-config-panel">
            <h4>⚙️ Configuración Google Sheets</h4>
            
            <div class="config-section">
                <label>Operación:</label>
                <select id="sheets-operation" onchange="updateOperationFields()">
                    <option value="read">📖 Leer datos</option>
                    <option value="read_row">📖 Leer fila específica</option>
                    <option value="read_column">📖 Leer columna específica</option>
                    <option value="search">🔍 Buscar valor</option>
                    <option value="append">➕ Agregar fila</option>
                    <option value="update_cell">✏️ Actualizar celda</option>
                    <option value="update_row">✏️ Actualizar fila</option>
                    <option value="clear_row">🗑️ Limpiar fila</option>
                    <option value="delete_row">❌ Eliminar fila</option>
                </select>
            </div>
            
            <div class="config-section">
                <label>Hoja:</label>
                <select id="sheets-target-sheet">
                    <option value="current">Hoja actual</option>
                </select>
            </div>
            
            <div id="operation-fields">
                <!-- Campos dinámicos según operación -->
            </div>
            
            <div class="config-section">
                <button onclick="testSheetsOperation()" class="btn-test">
                    🧪 Probar operación
                </button>
            </div>
            
            <div id="sheets-result" class="result-panel"></div>
        </div>
    `;
}

// Actualizar campos según operación seleccionada
function updateOperationFields() {
    const operation = document.getElementById('sheets-operation').value;
    const fieldsContainer = document.getElementById('operation-fields');
    
    let fieldsHTML = '';
    
    switch(operation) {
        case 'read':
            fieldsHTML = `
                <div class="config-section">
                    <label>Rango (ej: A1:D10):</label>
                    <input type="text" id="sheets-range" placeholder="A1:ZZ1000" value="A1:ZZ1000">
                </div>
            `;
            break;
            
        case 'read_row':
            fieldsHTML = `
                <div class="config-section">
                    <label>Número de fila:</label>
                    <input type="number" id="sheets-row-number" placeholder="1" min="1">
                </div>
            `;
            break;
            
        case 'read_column':
            fieldsHTML = `
                <div class="config-section">
                    <label>Columna (ej: A, B, C):</label>
                    <input type="text" id="sheets-column" placeholder="A" maxlength="3">
                </div>
            `;
            break;
            
        case 'search':
            fieldsHTML = `
                <div class="config-section">
                    <label>Valor a buscar:</label>
                    <input type="text" id="sheets-search-value" placeholder="Texto a buscar...">
                </div>
            `;
            break;
            
        case 'append':
            fieldsHTML = `
                <div class="config-section">
                    <label>Datos de la fila (separados por coma):</label>
                    <input type="text" id="sheets-row-data" placeholder="valor1, valor2, valor3">
                </div>
                <div class="config-section">
                    <label>O usar datos del nodo anterior:</label>
                    <input type="checkbox" id="sheets-use-input"> Usar entrada
                </div>
            `;
            break;
            
        case 'update_cell':
            fieldsHTML = `
                <div class="config-section">
                    <label>Celda (ej: A1, B5):</label>
                    <input type="text" id="sheets-cell" placeholder="A1">
                </div>
                <div class="config-section">
                    <label>Nuevo valor:</label>
                    <input type="text" id="sheets-cell-value" placeholder="Nuevo valor">
                </div>
            `;
            break;
            
        case 'update_row':
            fieldsHTML = `
                <div class="config-section">
                    <label>Número de fila:</label>
                    <input type="number" id="sheets-row-number" placeholder="1" min="1">
                </div>
                <div class="config-section">
                    <label>Nuevos datos (separados por coma):</label>
                    <input type="text" id="sheets-row-data" placeholder="valor1, valor2, valor3">
                </div>
            `;
            break;
            
        case 'clear_row':
        case 'delete_row':
            fieldsHTML = `
                <div class="config-section">
                    <label>Número de fila a ${operation === 'clear_row' ? 'limpiar' : 'eliminar'}:</label>
                    <input type="number" id="sheets-row-number" placeholder="1" min="1">
                </div>
            `;
            break;
    }
    
    fieldsContainer.innerHTML = fieldsHTML;
}

// Probar operación
async function testSheetsOperation() {
    const operation = document.getElementById('sheets-operation').value;
    const resultPanel = document.getElementById('sheets-result');
    const spreadsheetId = connectedSpreadsheetId || extractSpreadsheetId(document.getElementById('sheets-url')?.value || '');
    
    if (!spreadsheetId) {
        resultPanel.innerHTML = '<div class="error">❌ Primero conecta un Google Sheet</div>';
        return;
    }
    
    const sheetSelect = document.getElementById('sheets-target-sheet');
    const sheetName = sheetSelect.value === 'current' ? (currentSheetName || 'Hoja 1') : sheetSelect.value;
    
    resultPanel.innerHTML = '<div class="loading">⏳ Ejecutando operación...</div>';
    
    let result;
    
    try {
        switch(operation) {
            case 'read':
                const range = document.getElementById('sheets-range').value || 'A1:ZZ1000';
                result = await readSheetData(spreadsheetId, range, sheetName);
                break;
                
            case 'read_row':
                const rowNum = parseInt(document.getElementById('sheets-row-number').value);
                result = await readRow(spreadsheetId, rowNum, sheetName);
                break;
                
            case 'read_column':
                const column = document.getElementById('sheets-column').value.toUpperCase();
                result = await readColumn(spreadsheetId, column, sheetName);
                break;
                
            case 'search':
                const searchValue = document.getElementById('sheets-search-value').value;
                result = await searchInSheet(spreadsheetId, searchValue, sheetName);
                break;
                
            case 'append':
                const appendData = document.getElementById('sheets-row-data').value.split(',').map(v => v.trim());
                result = await appendRow(spreadsheetId, appendData, sheetName);
                break;
                
            case 'update_cell':
                const cell = document.getElementById('sheets-cell').value.toUpperCase();
                const cellValue = document.getElementById('sheets-cell-value').value;
                result = await updateCell(spreadsheetId, cell, cellValue, sheetName);
                break;
                
            case 'update_row':
                const updateRowNum = parseInt(document.getElementById('sheets-row-number').value);
                const updateData = document.getElementById('sheets-row-data').value.split(',').map(v => v.trim());
                result = await updateRow(spreadsheetId, updateRowNum, updateData, sheetName);
                break;
                
            case 'clear_row':
                const clearRowNum = parseInt(document.getElementById('sheets-row-number').value);
                result = await clearRow(spreadsheetId, clearRowNum, sheetName);
                break;
                
            case 'delete_row':
                const deleteRowNum = parseInt(document.getElementById('sheets-row-number').value);
                result = await deleteRow(spreadsheetId, deleteRowNum, sheetName);
                break;
        }
        
        if (result.success) {
            if (result.data) {
                resultPanel.innerHTML = `
                    <div class="success">✅ Operación exitosa</div>
                    <div class="data-preview">
                        <strong>Datos (${result.data.length} filas):</strong>
                        <pre>${JSON.stringify(result.data.slice(0, 10), null, 2)}</pre>
                        ${result.data.length > 10 ? '<em>... y más filas</em>' : ''}
                    </div>
                `;
            } else if (result.matches) {
                resultPanel.innerHTML = `
                    <div class="success">✅ Encontrados ${result.matches.length} resultados</div>
                    <div class="data-preview">
                        <pre>${JSON.stringify(result.matches.slice(0, 5), null, 2)}</pre>
                    </div>
                `;
            } else {
                resultPanel.innerHTML = `<div class="success">✅ ${result.message || 'Operación completada'}</div>`;
            }
        } else {
            resultPanel.innerHTML = `<div class="error">❌ Error: ${result.error}</div>`;
        }
    } catch (error) {
        resultPanel.innerHTML = `<div class="error">❌ Error: ${error.message}</div>`;
    }
}

// Guardar configuración del nodo
function saveSheetsNodeConfig(nodeId) {
    const config = {
        operation: document.getElementById('sheets-operation')?.value,
        targetSheet: document.getElementById('sheets-target-sheet')?.value,
        range: document.getElementById('sheets-range')?.value,
        rowNumber: document.getElementById('sheets-row-number')?.value,
        column: document.getElementById('sheets-column')?.value,
        searchValue: document.getElementById('sheets-search-value')?.value,
        rowData: document.getElementById('sheets-row-data')?.value,
        cell: document.getElementById('sheets-cell')?.value,
        cellValue: document.getElementById('sheets-cell-value')?.value,
        useInput: document.getElementById('sheets-use-input')?.checked
    };
    
    // Guardar en el nodo
    const node = nodes.find(n => n.id === nodeId);
    if (node) {
        node.sheetsConfig = config;
    }
    
    return config;
}

// Cargar configuración del nodo
function loadSheetsNodeConfig(nodeId) {
    const node = nodes.find(n => n.id === nodeId);
    if (node && node.sheetsConfig) {
        const config = node.sheetsConfig;
        
        if (document.getElementById('sheets-operation')) {
            document.getElementById('sheets-operation').value = config.operation || 'read';
            updateOperationFields();
        }
        
        setTimeout(() => {
            if (config.range && document.getElementById('sheets-range')) {
                document.getElementById('sheets-range').value = config.range;
            }
            if (config.rowNumber && document.getElementById('sheets-row-number')) {
                document.getElementById('sheets-row-number').value = config.rowNumber;
            }
            if (config.column && document.getElementById('sheets-column')) {
                document.getElementById('sheets-column').value = config.column;
            }
            if (config.searchValue && document.getElementById('sheets-search-value')) {
                document.getElementById('sheets-search-value').value = config.searchValue;
            }
            if (config.rowData && document.getElementById('sheets-row-data')) {
                document.getElementById('sheets-row-data').value = config.rowData;
            }
            if (config.cell && document.getElementById('sheets-cell')) {
                document.getElementById('sheets-cell').value = config.cell;
            }
            if (config.cellValue && document.getElementById('sheets-cell-value')) {
                document.getElementById('sheets-cell-value').value = config.cellValue;
            }
        }, 100);
    }
}

// Ejecutar operación del nodo durante el flujo
async function executeSheetsNodeOperation(nodeId, inputData) {
    const node = nodes.find(n => n.id === nodeId);
    if (!node || !node.sheetsConfig) {
        return { success: false, error: 'Nodo no configurado' };
    }
    
    const config = node.sheetsConfig;
    const spreadsheetId = connectedSpreadsheetId;
    const sheetName = config.targetSheet === 'current' ? currentSheetName : config.targetSheet;
    
    let result;
    
    switch(config.operation) {
        case 'read':
            result = await readSheetData(spreadsheetId, config.range || 'A1:ZZ1000', sheetName);
            break;
        case 'read_row':
            result = await readRow(spreadsheetId, parseInt(config.rowNumber), sheetName);
            break;
        case 'read_column':
            result = await readColumn(spreadsheetId, config.column, sheetName);
            break;
        case 'search':
            const searchVal = config.searchValue.includes('{{') ? 
                replaceVariables(config.searchValue, inputData) : config.searchValue;
            result = await searchInSheet(spreadsheetId, searchVal, sheetName);
            break;
        case 'append':
            let appendData;
            if (config.useInput && inputData) {
                appendData = Array.isArray(inputData) ? inputData : [inputData];
            } else {
                appendData = config.rowData.split(',').map(v => v.trim());
            }
            result = await appendRow(spreadsheetId, appendData, sheetName);
            break;
        case 'update_cell':
            const cellVal = config.cellValue.includes('{{') ? 
                replaceVariables(config.cellValue, inputData) : config.cellValue;
            result = await updateCell(spreadsheetId, config.cell, cellVal, sheetName);
            break;
        case 'update_row':
            let updateData;
            if (config.useInput && inputData) {
                updateData = Array.isArray(inputData) ? inputData : [inputData];
            } else {
                updateData = config.rowData.split(',').map(v => v.trim());
            }
            result = await updateRow(spreadsheetId, parseInt(config.rowNumber), updateData, sheetName);
            break;
        case 'clear_row':
            result = await clearRow(spreadsheetId, parseInt(config.rowNumber), sheetName);
            break;
        case 'delete_row':
            result = await deleteRow(spreadsheetId, parseInt(config.rowNumber), sheetName);
            break;
    }
    
    return result;
}

// Reemplazar variables en texto
function replaceVariables(text, data) {
    return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
        return data[key] !== undefined ? data[key] : match;
    });
}

// Actualizar selector de hojas disponibles
function updateSheetSelector() {
    const selector = document.getElementById('sheets-target-sheet');
    if (!selector) return;
    
    selector.innerHTML = '<option value="current">Hoja actual</option>';
    
    if (typeof allSheets !== 'undefined' && allSheets.length > 0) {
        allSheets.forEach(sheet => {
            const option = document.createElement('option');
            // Manejar tanto objetos {id, name} como strings
            const sheetName = typeof sheet === 'object' ? sheet.name : sheet;
            option.value = sheetName;
            option.textContent = sheetName;
            selector.appendChild(option);
        });
    }
}

console.log('✅ sheets-crud.js cargado - Operaciones CRUD disponibles');
