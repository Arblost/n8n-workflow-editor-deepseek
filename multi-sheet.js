// ==========================================
// MULTI-SHEET WORKSPACE MANAGEMENT
// ==========================================

// Save current workspace state to workspacesBySheet
function saveCurrentWorkspace() {
    if (currentSheetName) {
        workspacesBySheet[currentSheetName] = {
            nodes: JSON.parse(JSON.stringify(nodes)),
            connections: JSON.parse(JSON.stringify(connections)),
            nodeIdCounter: nodeIdCounter
        };
    }
}

// Load workspace for a specific sheet
function loadWorkspace(sheetName) {
    // Clear current canvas
    canvas.innerHTML = '';
    connectionsSvg.innerHTML = '';
    
    if (workspacesBySheet[sheetName]) {
        // Load existing workspace
        var workspace = workspacesBySheet[sheetName];
        nodes = JSON.parse(JSON.stringify(workspace.nodes));
        connections = JSON.parse(JSON.stringify(workspace.connections));
        nodeIdCounter = workspace.nodeIdCounter;
        
        // Re-render all nodes
        nodes.forEach(function(node) { renderNode(node); });
        updateConnections();
    } else {
        // Create new empty workspace
        nodes = [];
        connections = [];
        nodeIdCounter = 0;
        workspacesBySheet[sheetName] = {
            nodes: [],
            connections: [],
            nodeIdCounter: 0
        };
    }
    
    selectedNode = null;
    updatePropertiesPanel();
}

// Switch to a different sheet
function switchToSheet(sheetName) {
    if (sheetName === currentSheetName) return;
    
    // Save current workspace
    saveCurrentWorkspace();
    
    // Update current sheet
    currentSheetName = sheetName;
    
    // Load new workspace
    loadWorkspace(sheetName);
    
    // Update tabs UI
    updateSheetTabs();
    
    // Si es Hoja 2, cargar datos de Hoja 1 automáticamente
    if (sheetName === 'Hoja 2' && typeof syncSheetData === 'function') {
        const hoja1Data = syncSheetData('Hoja 2');
        if (hoja1Data) {
            console.log('Hoja 2: Datos sincronizados desde Hoja 1', hoja1Data);
            // Disparar evento para notificar que los datos están disponibles
            document.dispatchEvent(new CustomEvent('hoja2DataLoaded', { 
                detail: { data: hoja1Data, sourceSheet: 'Hoja 1' }
            }));
        }
    }
    
    console.log('Switched to sheet:', sheetName);
}

// Create sheet tabs UI
function createSheetTabsUI() {
    var tabsContainer = document.getElementById('sheet-tabs');
    if (!tabsContainer) {
        tabsContainer = document.createElement('div');
        tabsContainer.id = 'sheet-tabs';
        tabsContainer.className = 'sheet-tabs';
        
        var canvasContainer = document.querySelector('.canvas-container');
        canvasContainer.insertBefore(tabsContainer, canvasContainer.firstChild);
    }
    return tabsContainer;
}

// Update sheet tabs display
function updateSheetTabs() {
    var tabsContainer = createSheetTabsUI();
    tabsContainer.innerHTML = '';
    
    allSheets.forEach(function(sheet) {
        var tab = document.createElement('div');
        // Manejar tanto objetos {id, name} como strings
        var sheetName = typeof sheet === 'object' ? sheet.name : sheet;
        tab.className = 'sheet-tab' + (sheetName === currentSheetName ? ' active' : '');
        tab.textContent = sheetName;
        tab.onclick = function() { switchToSheet(sheetName); };
        tabsContainer.appendChild(tab);
    });
    
    // Add "add sheet" button for local sheets
    var addBtn = document.createElement('div');
    addBtn.className = 'sheet-tab add-sheet';
    addBtn.innerHTML = '+';
    addBtn.title = 'Agregar hoja local';
    addBtn.onclick = addLocalSheet;
    tabsContainer.appendChild(addBtn);
}

// Add a local sheet (not from Google Sheets)
function addLocalSheet() {
    var name = prompt('Nombre de la nueva hoja:', 'Hoja ' + (allSheets.length + 1));
    if (name && name.trim()) {
        var trimmedName = name.trim();
        // Check if name already exists - manejar tanto objetos como strings
        if (allSheets.some(function(s) { 
            var sheetName = typeof s === 'object' ? s.name : s;
            return sheetName === trimmedName; 
        })) {
            alert('Ya existe una hoja con ese nombre');
            return;
        }
        allSheets.push({ id: 'local-' + Date.now(), name: trimmedName });
        switchToSheet(trimmedName);
    }
}

// Initialize default sheet if none exists
function initDefaultSheet() {
    if (allSheets.length === 0) {
        allSheets.push({ id: 'default', name: 'Hoja 1' });
        currentSheetName = 'Hoja 1';
        workspacesBySheet['Hoja 1'] = {
            nodes: [],
            connections: [],
            nodeIdCounter: 0
        };
    }
    updateSheetTabs();
}

// Override saveWorkflow to include multi-sheet data
var originalSaveWorkflow = typeof saveWorkflow === 'function' ? saveWorkflow : null;

function saveWorkflowMultiSheet() {
    // Save current workspace first
    saveCurrentWorkspace();
    
    var workflow = {
        version: 2,
        currentSheet: currentSheetName,
        allSheets: allSheets,
        workspaces: workspacesBySheet
    };
    var json = JSON.stringify(workflow, null, 2);
    var blob = new Blob([json], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'workflow-multisheet.json';
    a.click();
}

// Load workflow with multi-sheet support
function loadWorkflowFromFile() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
        var file = e.target.files[0];
        if (!file) return;
        
        var reader = new FileReader();
        reader.onload = function(event) {
            try {
                var data = JSON.parse(event.target.result);
                
                if (data.version === 2 && data.workspaces) {
                    // Multi-sheet format
                    allSheets = data.allSheets || [];
                    workspacesBySheet = data.workspaces || {};
                    currentSheetName = data.currentSheet || (allSheets[0] ? allSheets[0].name : 'Hoja 1');
                    loadWorkspace(currentSheetName);
                    updateSheetTabs();
                    alert('Workflow cargado con ' + allSheets.length + ' hojas');
                } else {
                    // Legacy single-sheet format
                    nodes = data.nodes || [];
                    connections = data.connections || [];
                    canvas.innerHTML = '';
                    connectionsSvg.innerHTML = '';
                    nodes.forEach(function(node) { renderNode(node); });
                    updateConnections();
                    alert('Workflow legacy cargado');
                }
            } catch (err) {
                alert('Error al cargar el archivo: ' + err.message);
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

// Call initDefaultSheet on page load
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(initDefaultSheet, 100);
});
