// ========================================
// TABLE MANAGER - Crear tablas y CRUD por hoja
// ========================================

// Variables para gestión de tablas
let availableSheets = [];
let selectedSheetForCrud = null;

// ========================================
// INICIALIZACIÓN
// ========================================

function initTableManager() {
    // Agregar controles al sidebar después de conectar
    const sheetsConfig = document.querySelector('.sheets-config');
    if (!sheetsConfig) return;
    
    // Verificar si ya existen los controles
    if (document.getElementById('sheet-selector-container')) return;
    
    // Crear contenedor de selector de hoja
    const selectorContainer = document.createElement('div');
    selectorContainer.id = 'sheet-selector-container';
    selectorContainer.style.cssText = 'display:none; margin-top:10px;';
    selectorContainer.innerHTML = `
        <label style="color:#4ecca3; font-size:12px; display:block; margin-bottom:5px;">Seleccionar Hoja para CRUD:</label>
        <select id="sheet-selector" style="width:100%; padding:8px; background:#1a1a2e; color:#fff; border:1px solid #4ecca3; border-radius:4px;">
            <option value="">-- Selecciona una hoja --</option>
        </select>
    `;
    sheetsConfig.appendChild(selectorContainer);
    
    // Crear contenedor de botones de gestión
    const managementContainer = document.createElement('div');
    managementContainer.id = 'table-management';
    managementContainer.style.cssText = 'display:none; margin-top:10px;';
    managementContainer.innerHTML = `
        <button id="btn-create-table" style="width:100%; margin-bottom:5px; padding:10px; background:#4ecca3; color:#0d1117; border:none; border-radius:4px; cursor:pointer; font-weight:bold;">
            ➕ Crear Nueva Tabla
        </button>
        <button id="btn-crud-operations" style="width:100%; padding:10px; background:#3498db; color:#fff; border:none; border-radius:4px; cursor:pointer; font-weight:bold;">
            📋 Operaciones CRUD
        </button>
    `;
    sheetsConfig.appendChild(managementContainer);
    
    // Event listeners
    document.getElementById('btn-create-table').onclick = showCreateTableModal;
    document.getElementById('btn-crud-operations').onclick = showCrudModal;
    document.getElementById('sheet-selector').onchange = function() {
        selectedSheetForCrud = this.value;
        console.log('Hoja seleccionada para CRUD:', selectedSheetForCrud);
    };
}

// Mostrar controles después de conectar
function showTableManagementControls() {
    const selectorContainer = document.getElementById('sheet-selector-container');
    const managementContainer = document.getElementById('table-management');
    
    if (selectorContainer) selectorContainer.style.display = 'block';
    if (managementContainer) managementContainer.style.display = 'block';
    
    // Actualizar lista de hojas
    updateSheetSelector();
}

// Actualizar selector de hojas
function updateSheetSelector() {
    const selector = document.getElementById('sheet-selector');
    if (!selector) return;
    
    selector.innerHTML = '<option value="">-- Selecciona una hoja --</option>';
    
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

// ========================================
// MODAL CREAR TABLA
// ========================================

function showCreateTableModal() {
    // Remover modal existente si hay
    const existingModal = document.getElementById('create-table-modal');
    if (existingModal) existingModal.remove();
    
    const modal = document.createElement('div');
    modal.id = 'create-table-modal';
    modal.innerHTML = `
        <div class="table-modal-content">
            <div class="table-modal-header">
                <h3>➕ Crear Nueva Tabla</h3>
                <button onclick="closeCreateTableModal()" class="close-btn">&times;</button>
            </div>
            <div class="table-modal-body">
                <div class="form-group">
                    <label>Nombre de la Tabla (Hoja):</label>
                    <input type="text" id="new-table-name" placeholder="Ej: Clientes, Productos, Ventas...">
                </div>
                <div class="form-group">
                    <label>Columnas (Headers):</label>
                    <div id="column-inputs">
                        <div class="column-input-row">
                            <input type="text" class="column-name" placeholder="Nombre columna 1">
                            <button onclick="removeColumnInput(this)" class="btn-remove-col">✕</button>
                        </div>
                    </div>
                    <button onclick="addColumnInput()" class="btn-add-column">+ Agregar Columna</button>
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="add-id-column" checked>
                        Agregar columna ID automática
                    </label>
                </div>
            </div>
            <div class="table-modal-footer">
                <button onclick="createNewTable()" class="btn-create">✅ Crear Tabla</button>
                <button onclick="closeCreateTableModal()" class="btn-cancel">Cancelar</button>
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
    addTableModalStyles();
}

function closeCreateTableModal() {
    const modal = document.getElementById('create-table-modal');
    if (modal) modal.remove();
}

function addColumnInput() {
    const container = document.getElementById('column-inputs');
    const newRow = document.createElement('div');
    newRow.className = 'column-input-row';
    newRow.innerHTML = `
        <input type="text" class="column-name" placeholder="Nombre columna">
        <button onclick="removeColumnInput(this)" class="btn-remove-col">✕</button>
    `;
    container.appendChild(newRow);
}

function removeColumnInput(btn) {
    const rows = document.querySelectorAll('.column-input-row');
    if (rows.length > 1) {
        btn.parentElement.remove();
    }
}

async function createNewTable() {
    const tableName = document.getElementById('new-table-name').value.trim();
    const addIdColumn = document.getElementById('add-id-column').checked;
    const columnInputs = document.querySelectorAll('.column-name');
    
    if (!tableName) {
        alert('Por favor ingresa un nombre para la tabla');
        return;
    }
    
    // Recopilar nombres de columnas
    let columns = [];
    if (addIdColumn) {
        columns.push('ID');
    }
    
    columnInputs.forEach(input => {
        const colName = input.value.trim();
        if (colName) {
            columns.push(colName);
        }
    });
    
    if (columns.length === 0 || (columns.length === 1 && addIdColumn)) {
        alert('Por favor agrega al menos una columna');
        return;
    }
    
    // Crear la tabla usando Apps Script
    if (!APPS_SCRIPT_URL) {
        alert('Primero configura la URL del Apps Script para poder crear tablas');
        return;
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
        
        alert(`✅ Tabla "${tableName}" creada con columnas: ${columns.join(', ')}`);
        closeCreateTableModal();
        
        // Actualizar lista de hojas
        if (typeof allSheets !== 'undefined') {
            allSheets.push(tableName);
            updateSheetSelector();
            if (typeof renderSheetTabs === 'function') {
                renderSheetTabs();
            }
        }
    } catch (error) {
        alert('Error al crear la tabla: ' + error.message);
    }
}

// ========================================
// MODAL CRUD OPERATIONS
// ========================================

function showCrudModal() {
    const selectedSheet = document.getElementById('sheet-selector')?.value;
    
    if (!selectedSheet) {
        alert('Por favor selecciona una hoja primero');
        return;
    }
    
    // Remover modal existente
    const existingModal = document.getElementById('crud-modal');
    if (existingModal) existingModal.remove();
    
    const modal = document.createElement('div');
    modal.id = 'crud-modal';
    modal.innerHTML = `
        <div class="table-modal-content" style="max-width:600px;">
            <div class="table-modal-header">
                <h3>📋 CRUD - Hoja: ${selectedSheet}</h3>
                <button onclick="closeCrudModal()" class="close-btn">&times;</button>
            </div>
            <div class="table-modal-body">
                <div class="crud-tabs">
                    <button class="crud-tab active" onclick="showCrudTab('read')">📖 Leer</button>
                    <button class="crud-tab" onclick="showCrudTab('create')">➕ Agregar</button>
                    <button class="crud-tab" onclick="showCrudTab('update')">✏️ Editar</button>
                    <button class="crud-tab" onclick="showCrudTab('delete')">🗑️ Eliminar</button>
                </div>
                
                <div id="crud-content">
                    <!-- Contenido dinámico -->
                </div>
                
                <div id="crud-result" class="crud-result"></div>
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
    addTableModalStyles();
    showCrudTab('read');
}

function closeCrudModal() {
    const modal = document.getElementById('crud-modal');
    if (modal) modal.remove();
}

function showCrudTab(tab) {
    // Actualizar tabs activos
    document.querySelectorAll('.crud-tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    
    const content = document.getElementById('crud-content');
    const selectedSheet = document.getElementById('sheet-selector')?.value || 'Hoja 1';
    
    switch(tab) {
        case 'read':
            content.innerHTML = `
                <div class="form-group">
                    <label>Rango (opcional):</label>
                    <input type="text" id="crud-range" placeholder="A1:Z100 (dejar vacío para todo)">
                </div>
                <button onclick="executeCrudRead('${selectedSheet}')" class="btn-execute">📖 Leer Datos</button>
            `;
            break;
            
        case 'create':
            content.innerHTML = `
                <div class="form-group">
                    <label>Datos de la fila (separados por coma):</label>
                    <input type="text" id="crud-row-data" placeholder="valor1, valor2, valor3...">
                </div>
                <button onclick="executeCrudCreate('${selectedSheet}')" class="btn-execute">➕ Agregar Fila</button>
            `;
            break;
            
        case 'update':
            content.innerHTML = `
                <div class="form-group">
                    <label>Número de fila a editar:</label>
                    <input type="number" id="crud-row-num" placeholder="Ej: 2" min="1">
                </div>
                <div class="form-group">
                    <label>Nuevos datos (separados por coma):</label>
                    <input type="text" id="crud-update-data" placeholder="valor1, valor2, valor3...">
                </div>
                <button onclick="executeCrudUpdate('${selectedSheet}')" class="btn-execute">✏️ Actualizar Fila</button>
            `;
            break;
            
        case 'delete':
            content.innerHTML = `
                <div class="form-group">
                    <label>Número de fila a eliminar:</label>
                    <input type="number" id="crud-delete-row" placeholder="Ej: 2" min="1">
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="crud-delete-shift">
                        Eliminar fila completamente (mover filas hacia arriba)
                    </label>
                </div>
                <button onclick="executeCrudDelete('${selectedSheet}')" class="btn-execute btn-danger">🗑️ Eliminar Fila</button>
            `;
            break;
    }
}

// Funciones de ejecución CRUD
async function executeCrudRead(sheetName) {
    const range = document.getElementById('crud-range')?.value || 'A1:Z100';
    const resultDiv = document.getElementById('crud-result');
    resultDiv.innerHTML = '<div class="loading">⏳ Cargando datos...</div>';
    
    try {
        const result = await readSheetData(connectedSpreadsheetId, range, sheetName);
        if (result.success) {
            resultDiv.innerHTML = `
                <div class="success">✅ ${result.data.length} filas encontradas</div>
                <pre style="max-height:200px; overflow:auto;">${JSON.stringify(result.data.slice(0, 20), null, 2)}</pre>
            `;
        } else {
            resultDiv.innerHTML = `<div class="error">❌ Error: ${result.error}</div>`;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error">❌ Error: ${error.message}</div>`;
    }
}

async function executeCrudCreate(sheetName) {
    const rowData = document.getElementById('crud-row-data')?.value;
    const resultDiv = document.getElementById('crud-result');
    
    if (!rowData) {
        resultDiv.innerHTML = '<div class="error">❌ Ingresa los datos de la fila</div>';
        return;
    }
    
    const data = rowData.split(',').map(v => v.trim());
    resultDiv.innerHTML = '<div class="loading">⏳ Agregando fila...</div>';
    
    try {
        const result = await appendRow(connectedSpreadsheetId, data, sheetName);
        if (result.success) {
            resultDiv.innerHTML = '<div class="success">✅ Fila agregada correctamente</div>';
        } else {
            resultDiv.innerHTML = `<div class="error">❌ Error: ${result.error}</div>`;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error">❌ Error: ${error.message}</div>`;
    }
}

async function executeCrudUpdate(sheetName) {
    const rowNum = document.getElementById('crud-row-num')?.value;
    const updateData = document.getElementById('crud-update-data')?.value;
    const resultDiv = document.getElementById('crud-result');
    
    if (!rowNum || !updateData) {
        resultDiv.innerHTML = '<div class="error">❌ Completa todos los campos</div>';
        return;
    }
    
    const data = updateData.split(',').map(v => v.trim());
    resultDiv.innerHTML = '<div class="loading">⏳ Actualizando fila...</div>';
    
    try {
        const result = await updateRow(connectedSpreadsheetId, parseInt(rowNum), data, sheetName);
        if (result.success) {
            resultDiv.innerHTML = '<div class="success">✅ Fila actualizada correctamente</div>';
        } else {
            resultDiv.innerHTML = `<div class="error">❌ Error: ${result.error}</div>`;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error">❌ Error: ${error.message}</div>`;
    }
}

async function executeCrudDelete(sheetName) {
    const rowNum = document.getElementById('crud-delete-row')?.value;
    const deleteShift = document.getElementById('crud-delete-shift')?.checked;
    const resultDiv = document.getElementById('crud-result');
    
    if (!rowNum) {
        resultDiv.innerHTML = '<div class="error">❌ Ingresa el número de fila</div>';
        return;
    }
    
    if (!confirm(`¿Estás seguro de eliminar la fila ${rowNum}?`)) return;
    
    resultDiv.innerHTML = '<div class="loading">⏳ Eliminando fila...</div>';
    
    try {
        const result = deleteShift ? 
            await deleteRow(connectedSpreadsheetId, parseInt(rowNum), sheetName) :
            await clearRow(connectedSpreadsheetId, parseInt(rowNum), sheetName);
            
        if (result.success) {
            resultDiv.innerHTML = '<div class="success">✅ Fila eliminada correctamente</div>';
        } else {
            resultDiv.innerHTML = `<div class="error">❌ Error: ${result.error}</div>`;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error">❌ Error: ${error.message}</div>`;
    }
}

// ========================================
// ESTILOS
// ========================================

function addTableModalStyles() {
    if (document.getElementById('table-modal-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'table-modal-styles';
    style.textContent = `
        .table-modal-content {
            background: #1a1a2e;
            border-radius: 10px;
            width: 90%;
            max-width: 500px;
            max-height: 80vh;
            overflow-y: auto;
            border: 2px solid #4ecca3;
        }
        .table-modal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px 20px;
            background: #0f3460;
            border-radius: 8px 8px 0 0;
        }
        .table-modal-header h3 {
            margin: 0;
            color: #4ecca3;
        }
        .table-modal-header .close-btn {
            background: none;
            border: none;
            color: #e94560;
            font-size: 1.5rem;
            cursor: pointer;
        }
        .table-modal-body {
            padding: 20px;
        }
        .table-modal-footer {
            padding: 15px 20px;
            background: #161b22;
            border-radius: 0 0 8px 8px;
            display: flex;
            gap: 10px;
            justify-content: flex-end;
        }
        .form-group {
            margin-bottom: 15px;
        }
        .form-group label {
            display: block;
            color: #c9d1d9;
            margin-bottom: 5px;
            font-size: 14px;
        }
        .form-group input[type="text"],
        .form-group input[type="number"] {
            width: 100%;
            padding: 10px;
            background: #0d1117;
            border: 1px solid #333;
            border-radius: 4px;
            color: #fff;
            box-sizing: border-box;
        }
        .column-input-row {
            display: flex;
            gap: 10px;
            margin-bottom: 8px;
        }
        .column-input-row input {
            flex: 1;
        }
        .btn-remove-col {
            background: #e94560;
            border: none;
            color: white;
            padding: 8px 12px;
            border-radius: 4px;
            cursor: pointer;
        }
        .btn-add-column {
            background: #0f3460;
            border: none;
            color: #4ecca3;
            padding: 8px 15px;
            border-radius: 4px;
            cursor: pointer;
            width: 100%;
            margin-top: 5px;
        }
        .btn-create {
            background: #4ecca3;
            color: #0d1117;
            border: none;
            padding: 10px 20px;
            border-radius: 4px;
            cursor: pointer;
            font-weight: bold;
        }
        .btn-cancel {
            background: #6c757d;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 4px;
            cursor: pointer;
        }
        .crud-tabs {
            display: flex;
            gap: 5px;
            margin-bottom: 15px;
        }
        .crud-tab {
            flex: 1;
            padding: 10px;
            background: #0f3460;
            border: none;
            color: #fff;
            cursor: pointer;
            border-radius: 4px;
        }
        .crud-tab.active {
            background: #4ecca3;
            color: #0d1117;
        }
        .btn-execute {
            width: 100%;
            padding: 12px;
            background: #4ecca3;
            color: #0d1117;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-weight: bold;
            margin-top: 10px;
        }
        .btn-danger {
            background: #e94560 !important;
            color: white !important;
        }
        .crud-result {
            margin-top: 15px;
            padding: 10px;
            background: #0d1117;
            border-radius: 4px;
            min-height: 50px;
        }
        .crud-result .success { color: #4ecca3; }
        .crud-result .error { color: #e94560; }
        .crud-result .loading { color: #f39c12; }
        .crud-result pre {
            background: #161b22;
            padding: 10px;
            border-radius: 4px;
            color: #c9d1d9;
            font-size: 12px;
            margin-top: 10px;
        }
    `;
    document.head.appendChild(style);
}

// ========================================
// INICIALIZACIÓN AUTOMÁTICA
// ========================================

// Sobrescribir función de conexión para mostrar controles
const originalConnectSheetsNew = typeof connectSheetsNew !== 'undefined' ? connectSheetsNew : null;

if (originalConnectSheetsNew) {
    window.connectSheetsNewOriginal = originalConnectSheetsNew;
    window.connectSheetsNew = async function() {
        await window.connectSheetsNewOriginal();
        initTableManager();
        setTimeout(showTableManagementControls, 500);
    };
}

// Inicializar cuando cargue la página
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        initTableManager();
        // Si ya está conectado, mostrar controles
        if (typeof connectedSpreadsheetId !== 'undefined' && connectedSpreadsheetId) {
            showTableManagementControls();
        }
    }, 1000);
});

console.log('✅ table-manager.js cargado - Gestión de tablas disponible');
