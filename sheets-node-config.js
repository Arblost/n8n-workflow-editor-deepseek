// ========================================
// GOOGLE SHEETS NODE CONFIGURATION
// Configuracion extendida con CRUD y creacion de tablas
// ========================================

// Sobrescribir la funcion openNodeConfig para Google Sheets
const originalOpenNodeConfig = typeof openNodeConfig !== 'undefined' ? openNodeConfig : null;

function openNodeConfigExtended(node) {
    if (node.type !== 'google-sheets') {
        // Si no es Google Sheets, usar la funcion original
        if (originalOpenNodeConfig) {
            originalOpenNodeConfig(node);
        }
        return;
    }
    
    const nodeConfig = nodeTypes[node.type];
    modalTitle.textContent = 'Configurar ' + nodeConfig.name;
    
    let html = '';
    html += '<label>Nombre:</label>';
    html += '<input type="text" id="config-name" value="' + node.name + '">';
    
    // Selector de hoja destino
    html += '<label>Hoja destino:</label>';
    html += '<select id="config-target-sheet">';
    html += '<option value="current">Hoja actual</option>';
    if (typeof allSheets !== 'undefined' && allSheets.length > 0) {
        allSheets.forEach(function(sheet) {
            var selected = node.config.targetSheet === sheet ? ' selected' : '';
            html += '<option value="' + sheet + '"' + selected + '>' + sheet + '</option>';
        });
    }
    html += '</select>';
    
    // Operaciones CRUD completas
    html += '<label>Operacion:</label>';
    html += '<select id="config-operation" onchange="updateSheetsOperationFields()">';
    html += '<option value="read"' + (node.config.operation === 'read' || !node.config.operation ? ' selected' : '') + '>📖 Leer datos</option>';
    html += '<option value="read_row"' + (node.config.operation === 'read_row' ? ' selected' : '') + '>📖 Leer fila especifica</option>';
    html += '<option value="search"' + (node.config.operation === 'search' ? ' selected' : '') + '>🔍 Buscar valor</option>';
    html += '<option value="append"' + (node.config.operation === 'append' ? ' selected' : '') + '>➕ Agregar fila (Create)</option>';
    html += '<option value="update_cell"' + (node.config.operation === 'update_cell' ? ' selected' : '') + '>✏️ Actualizar celda</option>';
    html += '<option value="update_row"' + (node.config.operation === 'update_row' ? ' selected' : '') + '>✏️ Actualizar fila</option>';
    html += '<option value="clear_row"' + (node.config.operation === 'clear_row' ? ' selected' : '') + '>🗑️ Limpiar fila</option>';
    html += '<option value="delete_row"' + (node.config.operation === 'delete_row' ? ' selected' : '') + '>❌ Eliminar fila</option>';
    html += '<option value="create_table"' + (node.config.operation === 'create_table' ? ' selected' : '') + '>📋 Crear nueva tabla</option>';
    html += '</select>';
    
    // Contenedor para campos dinamicos
    html += '<div id="sheets-operation-fields"></div>';
    
    modalBody.innerHTML = html;
    modal.classList.add('active');
    
    // Actualizar campos segun operacion
    updateSheetsOperationFields();
    
    // Guardar referencia al nodo actual
    window.currentConfigNode = node;
    
    document.getElementById('save-node-config').onclick = function() {
        saveGoogleSheetsConfig(node);
    };
}

// Actualizar campos segun operacion seleccionada
function updateSheetsOperationFields() {
    const operation = document.getElementById('config-operation').value;
    const fieldsContainer = document.getElementById('sheets-operation-fields');
    const node = window.currentConfigNode;
    
    if (!fieldsContainer || !node) return;
    
    let html = '';
    
    switch(operation) {
        case 'read':
            html += '<label>Rango (ej: A1:D10):</label>';
            html += '<input type="text" id="config-range" value="' + (node.config.range || 'A1:Z100') + '">';
            break;
            
        case 'read_row':
            html += '<label>Numero de fila:</label>';
            html += '<input type="number" id="config-row-number" value="' + (node.config.rowNumber || '1') + '" min="1">';
            break;
            
        case 'search':
            html += '<label>Valor a buscar:</label>';
            html += '<input type="text" id="config-search-value" value="' + (node.config.searchValue || '') + '">';
            break;
            
        case 'append':
            html += '<label>Datos de la fila (separados por coma):</label>';
            html += '<input type="text" id="config-row-data" value="' + (node.config.rowData || '') + '" placeholder="valor1, valor2, valor3">';
            html += '<label><input type="checkbox" id="config-use-input"' + (node.config.useInput ? ' checked' : '') + '> Usar datos del nodo anterior</label>';
            break;
            
        case 'update_cell':
            html += '<label>Celda (ej: A1, B5):</label>';
            html += '<input type="text" id="config-cell" value="' + (node.config.cell || 'A1') + '">';
            html += '<label>Nuevo valor:</label>';
            html += '<input type="text" id="config-cell-value" value="' + (node.config.cellValue || '') + '">';
            break;
            
        case 'update_row':
            html += '<label>Numero de fila:</label>';
            html += '<input type="number" id="config-row-number" value="' + (node.config.rowNumber || '1') + '" min="1">';
            html += '<label>Nuevos datos (separados por coma):</label>';
            html += '<input type="text" id="config-row-data" value="' + (node.config.rowData || '') + '" placeholder="valor1, valor2, valor3">';
            break;
            
        case 'clear_row':
        case 'delete_row':
            html += '<label>Numero de fila a ' + (operation === 'clear_row' ? 'limpiar' : 'eliminar') + ':</label>';
            html += '<input type="number" id="config-row-number" value="' + (node.config.rowNumber || '1') + '" min="1">';
            break;
            
        case 'create_table':
            html += '<label>Nombre de la nueva tabla:</label>';
            html += '<input type="text" id="config-new-table-name" value="' + (node.config.newTableName || '') + '" placeholder="Ej: Clientes, Productos...">';
            html += '<label>Columnas (separadas por coma):</label>';
            html += '<input type="text" id="config-table-columns" value="' + (node.config.tableColumns || '') + '" placeholder="Nombre, Email, Telefono, Fecha">';
            html += '<label><input type="checkbox" id="config-add-id"' + (node.config.addIdColumn !== false ? ' checked' : '') + '> Agregar columna ID automatica</label>';
            break;
    }
    
    fieldsContainer.innerHTML = html;
}

// Guardar configuracion de Google Sheets
function saveGoogleSheetsConfig(node) {
    node.name = document.getElementById('config-name').value;
    node.config.targetSheet = document.getElementById('config-target-sheet').value;
    node.config.operation = document.getElementById('config-operation').value;
    
    // Guardar campos segun operacion
    const op = node.config.operation;
    
    if (op === 'read') {
        node.config.range = document.getElementById('config-range')?.value || 'A1:Z100';
    } else if (op === 'read_row' || op === 'clear_row' || op === 'delete_row') {
        node.config.rowNumber = document.getElementById('config-row-number')?.value || '1';
    } else if (op === 'update_row') {
        node.config.rowNumber = document.getElementById('config-row-number')?.value || '1';
        node.config.rowData = document.getElementById('config-row-data')?.value || '';
    } else if (op === 'search') {
        node.config.searchValue = document.getElementById('config-search-value')?.value || '';
    } else if (op === 'append') {
        node.config.rowData = document.getElementById('config-row-data')?.value || '';
        node.config.useInput = document.getElementById('config-use-input')?.checked || false;
    } else if (op === 'update_cell') {
        node.config.cell = document.getElementById('config-cell')?.value || 'A1';
        node.config.cellValue = document.getElementById('config-cell-value')?.value || '';
    } else if (op === 'create_table') {
        node.config.newTableName = document.getElementById('config-new-table-name')?.value || '';
        node.config.tableColumns = document.getElementById('config-table-columns')?.value || '';
        node.config.addIdColumn = document.getElementById('config-add-id')?.checked !== false;
    }
    
    // Actualizar visual del nodo
    const nodeEl = document.getElementById(node.id);
    if (nodeEl) {
        nodeEl.querySelector('.node-title').textContent = node.name;
    }
    
    modal.classList.remove('active');
    updatePropertiesPanel();
}

// Ejecutar operacion de Google Sheets durante el workflow
async function executeGoogleSheetsOperation(node, inputData) {
    const config = node.config;
    const spreadsheetId = connectedSpreadsheetId;
    const sheetName = config.targetSheet === 'current' ? currentSheetName : config.targetSheet;
    
    if (!spreadsheetId) {
        console.error('No hay spreadsheet conectado');
        return { success: false, error: 'No hay spreadsheet conectado' };
    }
    
    let result;
    
    switch(config.operation) {
        case 'read':
            result = await readSheetData(spreadsheetId, config.range || 'A1:Z100', sheetName);
            break;
        case 'read_row':
            result = await readRow(spreadsheetId, parseInt(config.rowNumber), sheetName);
            break;
        case 'search':
            result = await searchInSheet(spreadsheetId, config.searchValue, sheetName);
            break;
        case 'append':
            let appendData;
            if (config.useInput && inputData) {
                appendData = Array.isArray(inputData) ? inputData : Object.values(inputData);
            } else {
                appendData = config.rowData.split(',').map(v => v.trim());
            }
            result = await appendRow(spreadsheetId, appendData, sheetName);
            break;
        case 'update_cell':
            result = await updateCell(spreadsheetId, config.cell, config.cellValue, sheetName);
            break;
        case 'update_row':
            const updateData = config.rowData.split(',').map(v => v.trim());
            result = await updateRow(spreadsheetId, parseInt(config.rowNumber), updateData, sheetName);
            break;
        case 'clear_row':
            result = await clearRow(spreadsheetId, parseInt(config.rowNumber), sheetName);
            break;
        case 'delete_row':
            result = await deleteRow(spreadsheetId, parseInt(config.rowNumber), sheetName);
            break;
        case 'create_table':
            result = await createNewTableFromNode(config);
            break;
        default:
            result = await readSheetData(spreadsheetId, 'A1:Z100', sheetName);
    }
    
    return result;
}

// Crear nueva tabla desde el nodo
async function createNewTableFromNode(config) {
    if (!APPS_SCRIPT_URL) {
        return { success: false, error: 'Configura la URL del Apps Script primero' };
    }
    
    const tableName = config.newTableName;
    if (!tableName) {
        return { success: false, error: 'Nombre de tabla requerido' };
    }
    
    let columns = [];
    if (config.addIdColumn) {
        columns.push('ID');
    }
    
    if (config.tableColumns) {
        const userColumns = config.tableColumns.split(',').map(c => c.trim()).filter(c => c);
        columns = columns.concat(userColumns);
    }
    
    if (columns.length === 0) {
        return { success: false, error: 'Agrega al menos una columna' };
    }
    
    try {
        const response = await fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'createSheet',
                sheetName: tableName,
                headers: columns
            })
        });
        
        // Actualizar lista de hojas
        if (typeof allSheets !== 'undefined') {
            allSheets.push(tableName);
            if (typeof updateSheetSelector === 'function') {
                updateSheetSelector();
            }
            if (typeof renderSheetTabs === 'function') {
                renderSheetTabs();
            }
        }
        
        return { success: true, message: 'Tabla "' + tableName + '" creada con columnas: ' + columns.join(', ') };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Sobrescribir la funcion openNodeConfig
if (typeof window !== 'undefined') {
    window.openNodeConfigOriginal = window.openNodeConfig;
    window.openNodeConfig = openNodeConfigExtended;
}

console.log('✅ sheets-node-config.js cargado - Configuracion CRUD de Google Sheets disponible');
