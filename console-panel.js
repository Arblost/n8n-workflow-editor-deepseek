// ========================================
// CONSOLE PANEL - Ver conexiones y debug
// ========================================

// Crear el panel de consola
function createConsolePanel() {
    if (document.getElementById('console-panel')) return;
    
    const panel = document.createElement('div');
    panel.id = 'console-panel';
    panel.innerHTML = `
        <div class="console-header">
            <span>💻 Consola de Conexiones</span>
            <button onclick="hideConsole()" class="close-console">&times;</button>
        </div>
        <div class="console-toolbar">
            <button onclick="logConnections()">🔗 Ver Conexiones</button>
            <button onclick="logNodes()">📦 Ver Nodos</button>
            <button onclick="logWorkspaces()">📄 Ver Hojas</button>
            <button onclick="clearConsole()">🗑️ Limpiar</button>
        </div>
        <div id="console-output"></div>
    `;
    
    // Estilos inline para el panel
    panel.style.cssText = `
        position: fixed;
        bottom: 0;
        left: 250px;
        right: 300px;
        height: 250px;
        background: #0d1117;
        border-top: 2px solid #4ecca3;
        z-index: 1000;
        display: none;
        flex-direction: column;
        font-family: 'Consolas', monospace;
    `;
    
    document.body.appendChild(panel);
    
    // Agregar estilos adicionales
    const style = document.createElement('style');
    style.textContent = `
        .console-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 8px 15px;
            background: #161b22;
            color: #4ecca3;
            font-weight: bold;
        }
        .close-console {
            background: none;
            border: none;
            color: #e94560;
            font-size: 1.5rem;
            cursor: pointer;
        }
        .console-toolbar {
            display: flex;
            gap: 10px;
            padding: 8px 15px;
            background: #1a1a2e;
            border-bottom: 1px solid #333;
        }
        .console-toolbar button {
            padding: 6px 12px;
            background: #0f3460;
            border: none;
            border-radius: 4px;
            color: #fff;
            cursor: pointer;
            font-size: 0.85rem;
        }
        .console-toolbar button:hover {
            background: #4ecca3;
            color: #0d1117;
        }
        #console-output {
            flex: 1;
            overflow-y: auto;
            padding: 15px;
            color: #c9d1d9;
            font-size: 0.9rem;
            line-height: 1.6;
        }
        .log-entry {
            margin-bottom: 10px;
            padding: 8px;
            background: #161b22;
            border-radius: 4px;
            border-left: 3px solid #4ecca3;
        }
        .log-entry.error {
            border-left-color: #e94560;
        }
        .log-entry .timestamp {
            color: #8b949e;
            font-size: 0.8rem;
        }
        .log-entry pre {
            margin-top: 5px;
            white-space: pre-wrap;
            word-break: break-all;
        }
    `;
    document.head.appendChild(style);
}

// Mostrar consola
function showConsole() {
    createConsolePanel();
    const panel = document.getElementById('console-panel');
    panel.style.display = 'flex';
    logConnections();
}

// Ocultar consola
function hideConsole() {
    const panel = document.getElementById('console-panel');
    if (panel) panel.style.display = 'none';
}

// Agregar entrada al log
function addLogEntry(title, data, isError = false) {
    const output = document.getElementById('console-output');
    if (!output) return;
    
    const entry = document.createElement('div');
    entry.className = 'log-entry' + (isError ? ' error' : '');
    entry.innerHTML = `
        <div class="timestamp">${new Date().toLocaleTimeString()} - ${title}</div>
        <pre>${typeof data === 'object' ? JSON.stringify(data, null, 2) : data}</pre>
    `;
    output.appendChild(entry);
    output.scrollTop = output.scrollHeight;
}

// Ver conexiones
function logConnections() {
    const conns = typeof connections !== 'undefined' ? connections : [];
    addLogEntry('🔗 CONEXIONES (' + conns.length + ')', conns);
    
    if (conns.length > 0) {
        conns.forEach((conn, i) => {
            const fromNode = nodes.find(n => n.id === conn.from);
            const toNode = nodes.find(n => n.id === conn.to);
            addLogEntry(`Conexión ${i + 1}`, {
                from: fromNode ? fromNode.name : conn.from,
                to: toNode ? toNode.name : conn.to,
                fromId: conn.from,
                toId: conn.to
            });
        });
    }
}

// Ver nodos
function logNodes() {
    const nodeList = typeof nodes !== 'undefined' ? nodes : [];
    addLogEntry('📦 NODOS (' + nodeList.length + ')', nodeList.map(n => ({
        id: n.id,
        name: n.name,
        type: n.type,
        x: n.x,
        y: n.y
    })));
}

// Ver workspaces por hoja
function logWorkspaces() {
    const workspaces = typeof workspacesBySheet !== 'undefined' ? workspacesBySheet : {};
    const currentSheet = typeof currentSheetName !== 'undefined' ? currentSheetName : 'N/A';
    const sheets = typeof allSheets !== 'undefined' ? allSheets : [];
    
    addLogEntry('📄 HOJAS DISPONIBLES', {
        hojaActual: currentSheet,
        todasLasHojas: sheets,
        workspaces: Object.keys(workspaces)
    });
    
    Object.keys(workspaces).forEach(sheet => {
        const ws = workspaces[sheet];
        addLogEntry(`Hoja: ${sheet}`, {
            nodos: ws.nodes ? ws.nodes.length : 0,
            conexiones: ws.connections ? ws.connections.length : 0
        });
    });
}

// Limpiar consola
function clearConsole() {
    const output = document.getElementById('console-output');
    if (output) output.innerHTML = '';
}

// Agregar botón de consola a la toolbar
function addConsoleButton() {
    const toolbar = document.querySelector('.toolbar');
    if (!toolbar) return;
    
    // Contar botones de consola existentes
    const existingBtns = Array.from(toolbar.querySelectorAll('button')).filter(b => b.textContent.includes('Consola'));
    
    // Si hay más de uno, eliminar todos menos el primero
    if (existingBtns.length > 1) {
        for (let i = 1; i < existingBtns.length; i++) {
            existingBtns[i].remove();
        }
    }
    
    // Si no hay ninguno, agregar uno
    if (existingBtns.length === 0) {
        const btn = document.createElement('button');
        btn.id = 'show-console';
        btn.innerHTML = '💻 Consola';
        btn.onclick = showConsole;
        toolbar.appendChild(btn);
    } else {
        // Asegurar que el existente tenga el onclick correcto
        existingBtns[0].onclick = showConsole;
    }
}

// Inicializar cuando cargue la página - solo una vez
let consoleButtonAdded = false;
document.addEventListener('DOMContentLoaded', () => {
    if (!consoleButtonAdded) {
        // Eliminar cualquier botón de consola existente
        document.querySelectorAll('.toolbar button').forEach(btn => {
            if (btn.textContent.includes('Consola')) btn.remove();
        });
        addConsoleButton();
        consoleButtonAdded = true;
    }
});

console.log('✅ console-panel.js cargado');
