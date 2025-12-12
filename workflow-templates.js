// ========================================
// WORKFLOW TEMPLATES - Guardar y Cargar Workflows Personalizados
// ========================================

// Storage key para localStorage
const WORKFLOW_TEMPLATES_KEY = 'workflow_templates';

// Inicializar el sistema de templates
function initWorkflowTemplates() {
    createTemplatesUI();
    setupTemplatesEventListeners();
}

// Crear la UI del botón y modal
function createTemplatesUI() {
    // Botón de guardar template (junto al chat IA)
    const saveTemplateBtn = document.createElement('button');
    saveTemplateBtn.className = 'save-template-toggle';
    saveTemplateBtn.id = 'save-template-toggle';
    saveTemplateBtn.innerHTML = `
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/>
        </svg>
        <span class="template-btn-text">Plantillas</span>
    `;
    saveTemplateBtn.title = 'Guardar/Cargar Workflows';
    document.body.appendChild(saveTemplateBtn);

    // Modal de templates
    const templatesModal = document.createElement('div');
    templatesModal.className = 'templates-modal';
    templatesModal.id = 'templates-modal';
    templatesModal.innerHTML = `
        <div class="templates-modal-content">
            <div class="templates-modal-header">
                <h3>📁 Workflows Guardados</h3>
                <button class="templates-close-btn" id="templates-close-btn">×</button>
            </div>
            <div class="templates-modal-body">
                <!-- Sección para guardar nuevo workflow -->
                <div class="save-workflow-section">
                    <h4>💾 Guardar Workflow Actual</h4>
                    <div class="save-workflow-form">
                        <input type="text" id="template-name" placeholder="Nombre del workflow" maxlength="50">
                        <textarea id="template-description" placeholder="Descripción (opcional)" rows="2" maxlength="200"></textarea>
                        <div class="template-tags-input">
                            <input type="text" id="template-tags" placeholder="Etiquetas (separadas por coma)">
                        </div>
                        <button id="save-template-btn" class="save-template-btn">
                            <span>💾</span> Guardar Workflow
                        </button>
                    </div>
                </div>
                
                <!-- Separador -->
                <div class="templates-divider"></div>
                
                <!-- Lista de workflows guardados -->
                <div class="saved-workflows-section">
                    <h4>📂 Mis Workflows</h4>
                    <div class="templates-search">
                        <input type="text" id="templates-search" placeholder="🔍 Buscar workflows...">
                    </div>
                    <div class="templates-list" id="templates-list">
                        <!-- Los templates se cargarán aquí dinámicamente -->
                    </div>
                </div>
                
                <!-- Sección de importar/exportar -->
                <div class="templates-divider"></div>
                <div class="import-export-section">
                    <h4>📤 Importar / Exportar</h4>
                    <div class="import-export-buttons">
                        <button id="export-all-btn" class="export-btn">
                            <span>📤</span> Exportar Todos
                        </button>
                        <button id="import-btn" class="import-btn">
                            <span>📥</span> Importar
                        </button>
                        <input type="file" id="import-file" accept=".json" style="display: none;">
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(templatesModal);
}

// Configurar event listeners
function setupTemplatesEventListeners() {
    // Toggle modal
    document.getElementById('save-template-toggle').addEventListener('click', toggleTemplatesModal);
    document.getElementById('templates-close-btn').addEventListener('click', closeTemplatesModal);
    
    // Cerrar al hacer clic fuera
    document.getElementById('templates-modal').addEventListener('click', (e) => {
        if (e.target.id === 'templates-modal') {
            closeTemplatesModal();
        }
    });
    
    // Guardar template
    document.getElementById('save-template-btn').addEventListener('click', saveCurrentWorkflow);
    
    // Buscar templates
    document.getElementById('templates-search').addEventListener('input', filterTemplates);
    
    // Exportar todos
    document.getElementById('export-all-btn').addEventListener('click', exportAllTemplates);
    
    // Importar
    document.getElementById('import-btn').addEventListener('click', () => {
        document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', importTemplates);
    
    // Enter para guardar
    document.getElementById('template-name').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            saveCurrentWorkflow();
        }
    });
}

// Toggle modal
function toggleTemplatesModal() {
    const modal = document.getElementById('templates-modal');
    if (modal.classList.contains('open')) {
        closeTemplatesModal();
    } else {
        openTemplatesModal();
    }
}

// Abrir modal
function openTemplatesModal() {
    const modal = document.getElementById('templates-modal');
    modal.classList.add('open');
    loadTemplatesList();
    document.getElementById('template-name').focus();
}

// Cerrar modal
function closeTemplatesModal() {
    const modal = document.getElementById('templates-modal');
    modal.classList.remove('open');
    // Limpiar formulario
    document.getElementById('template-name').value = '';
    document.getElementById('template-description').value = '';
    document.getElementById('template-tags').value = '';
}

// Guardar workflow actual
function saveCurrentWorkflow() {
    const name = document.getElementById('template-name').value.trim();
    const description = document.getElementById('template-description').value.trim();
    const tagsInput = document.getElementById('template-tags').value.trim();
    
    if (!name) {
        alert('Por favor, ingresa un nombre para el workflow');
        document.getElementById('template-name').focus();
        return;
    }
    
    // Verificar que hay nodos
    if (!nodes || nodes.length === 0) {
        alert('No hay nodos en el canvas para guardar');
        return;
    }
    
    // Crear objeto del template
    const template = {
        id: generateTemplateId(),
        name: name,
        description: description,
        tags: tagsInput ? tagsInput.split(',').map(t => t.trim()).filter(t => t) : [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        workflow: {
            nodes: JSON.parse(JSON.stringify(nodes)), // Deep copy
            connections: JSON.parse(JSON.stringify(connections)), // Deep copy
            nodeIdCounter: nodeIdCounter,
            // Guardar configuraciones adicionales
            connectedSpreadsheetId: connectedSpreadsheetId || null,
            currentSheetId: currentSheetId || null,
            currentSheetName: currentSheetName || 'Hoja 1'
        },
        metadata: {
            nodeCount: nodes.length,
            connectionCount: connections.length,
            nodeTypes: [...new Set(nodes.map(n => n.type))]
        }
    };
    
    // Obtener templates existentes
    const templates = getStoredTemplates();
    
    // Verificar si ya existe uno con el mismo nombre
    const existingIndex = templates.findIndex(t => t.name.toLowerCase() === name.toLowerCase());
    if (existingIndex !== -1) {
        if (confirm(`Ya existe un workflow llamado "${name}". ¿Deseas reemplazarlo?`)) {
            template.id = templates[existingIndex].id;
            template.createdAt = templates[existingIndex].createdAt;
            templates[existingIndex] = template;
        } else {
            return;
        }
    } else {
        templates.push(template);
    }
    
    // Guardar en localStorage
    saveTemplatesToStorage(templates);
    
    // Actualizar lista
    loadTemplatesList();
    
    // Limpiar formulario
    document.getElementById('template-name').value = '';
    document.getElementById('template-description').value = '';
    document.getElementById('template-tags').value = '';
    
    // Mostrar confirmación
    showTemplateNotification(`✅ Workflow "${name}" guardado correctamente`);
}

// Cargar workflow desde template
function loadWorkflowFromTemplate(templateId) {
    const templates = getStoredTemplates();
    const template = templates.find(t => t.id === templateId);
    
    if (!template) {
        alert('Template no encontrado');
        return;
    }
    
    // Confirmar si hay nodos actuales
    if (nodes && nodes.length > 0) {
        if (!confirm(`¿Deseas cargar el workflow "${template.name}"? Esto reemplazará el workflow actual.`)) {
            return;
        }
    }
    
    // Limpiar canvas actual
    clearCanvasForTemplate();
    
    // Cargar datos del template
    const workflow = template.workflow;
    
    // Restaurar nodos
    nodes = JSON.parse(JSON.stringify(workflow.nodes));
    connections = JSON.parse(JSON.stringify(workflow.connections));
    nodeIdCounter = workflow.nodeIdCounter || nodes.length;
    
    // Restaurar configuraciones adicionales si existen
    if (workflow.connectedSpreadsheetId) {
        connectedSpreadsheetId = workflow.connectedSpreadsheetId;
    }
    if (workflow.currentSheetId) {
        currentSheetId = workflow.currentSheetId;
    }
    if (workflow.currentSheetName) {
        currentSheetName = workflow.currentSheetName;
    }
    
    // Renderizar nodos en el canvas
    renderLoadedNodes();
    
    // Renderizar conexiones
    renderConnections();
    
    // Cerrar modal
    closeTemplatesModal();
    
    // Mostrar confirmación
    showTemplateNotification(`✅ Workflow "${template.name}" cargado correctamente`);
}

// Limpiar canvas para cargar template
function clearCanvasForTemplate() {
    // Limpiar nodos del DOM
    const nodeElements = canvas.querySelectorAll('.workflow-node');
    nodeElements.forEach(el => el.remove());
    
    // Limpiar conexiones SVG
    connectionsSvg.innerHTML = '';
    
    // Resetear variables
    nodes = [];
    connections = [];
    selectedNode = null;
}

// Renderizar nodos cargados
function renderLoadedNodes() {
    nodes.forEach(node => {
        const nodeType = nodeTypes[node.type];
        if (!nodeType) return;
        
        const nodeElement = document.createElement('div');
        nodeElement.className = 'workflow-node';
        nodeElement.id = node.id;
        nodeElement.style.left = node.x + 'px';
        nodeElement.style.top = node.y + 'px';
        nodeElement.style.borderColor = nodeType.color;
        
        nodeElement.innerHTML = `
            <div class="node-header" style="background: ${nodeType.color}">
                <span class="node-icon">${nodeType.icon}</span>
                <span class="node-name">${node.name || nodeType.name}</span>
            </div>
            <div class="node-body">
                ${nodeType.inputs > 0 ? '<div class="node-input"></div>' : ''}
                ${generateOutputs(nodeType.outputs, node.type)}
            </div>
        `;
        
        // Agregar event listeners
        setupNodeEventListeners(nodeElement, node);
        
        canvas.appendChild(nodeElement);
    });
}

// Generar outputs para el nodo
function generateOutputs(count, type) {
    if (count === 0) return '';
    if (count === 1) return '<div class="node-output"></div>';
    if (type === 'if') {
        return `
            <div class="node-output output-true" data-output="0" title="True"></div>
            <div class="node-output output-false" data-output="1" title="False"></div>
        `;
    }
    let outputs = '';
    for (let i = 0; i < count; i++) {
        outputs += `<div class="node-output" data-output="${i}"></div>`;
    }
    return outputs;
}

// Configurar event listeners para nodo cargado
function setupNodeEventListeners(nodeElement, node) {
    // Drag
    nodeElement.addEventListener('mousedown', (e) => {
        if (e.target.classList.contains('node-input') || 
            e.target.classList.contains('node-output')) return;
        startDrag(e, node);
    });
    
    // Doble clic para configurar
    nodeElement.addEventListener('dblclick', () => {
        openNodeConfig(node);
    });
    
    // Clic para seleccionar
    nodeElement.addEventListener('click', (e) => {
        e.stopPropagation();
        selectNode(node, nodeElement);
    });
    
    // Conexiones - Input
    const input = nodeElement.querySelector('.node-input');
    if (input) {
        input.addEventListener('mouseup', (e) => {
            if (isConnecting && connectionStart) {
                completeConnection(node, 'input');
            }
        });
    }
    
    // Conexiones - Outputs
    const outputs = nodeElement.querySelectorAll('.node-output');
    outputs.forEach((output, index) => {
        output.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            startConnection(node, index);
        });
    });
}

// Eliminar template
function deleteTemplate(templateId) {
    const templates = getStoredTemplates();
    const template = templates.find(t => t.id === templateId);
    
    if (!template) return;
    
    if (confirm(`¿Estás seguro de eliminar el workflow "${template.name}"?`)) {
        const newTemplates = templates.filter(t => t.id !== templateId);
        saveTemplatesToStorage(newTemplates);
        loadTemplatesList();
        showTemplateNotification(`🗑️ Workflow "${template.name}" eliminado`);
    }
}

// Exportar template individual
function exportTemplate(templateId) {
    const templates = getStoredTemplates();
    const template = templates.find(t => t.id === templateId);
    
    if (!template) return;
    
    const dataStr = JSON.stringify(template, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-${template.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showTemplateNotification(`📤 Workflow "${template.name}" exportado`);
}

// Exportar todos los templates
function exportAllTemplates() {
    const templates = getStoredTemplates();
    
    if (templates.length === 0) {
        alert('No hay workflows guardados para exportar');
        return;
    }
    
    const exportData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        templates: templates
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflows-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showTemplateNotification(`📤 ${templates.length} workflows exportados`);
}

// Importar templates
function importTemplates(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            let templatesToImport = [];
            
            // Verificar formato
            if (data.templates && Array.isArray(data.templates)) {
                // Formato de exportación múltiple
                templatesToImport = data.templates;
            } else if (data.id && data.workflow) {
                // Formato de template individual
                templatesToImport = [data];
            } else {
                throw new Error('Formato de archivo no válido');
            }
            
            // Obtener templates existentes
            const existingTemplates = getStoredTemplates();
            let imported = 0;
            let skipped = 0;
            
            templatesToImport.forEach(template => {
                // Verificar si ya existe
                const exists = existingTemplates.some(t => t.id === template.id);
                if (exists) {
                    // Generar nuevo ID
                    template.id = generateTemplateId();
                    template.name = template.name + ' (importado)';
                }
                existingTemplates.push(template);
                imported++;
            });
            
            saveTemplatesToStorage(existingTemplates);
            loadTemplatesList();
            
            showTemplateNotification(`📥 ${imported} workflow(s) importado(s)`);
        } catch (error) {
            console.error('Error al importar:', error);
            alert('Error al importar el archivo. Verifica que sea un archivo JSON válido.');
        }
    };
    reader.readAsText(file);
    
    // Limpiar input
    event.target.value = '';
}

// Cargar lista de templates
function loadTemplatesList() {
    const templates = getStoredTemplates();
    const listContainer = document.getElementById('templates-list');
    
    if (templates.length === 0) {
        listContainer.innerHTML = `
            <div class="no-templates">
                <span>📭</span>
                <p>No hay workflows guardados</p>
                <small>Crea tu primer workflow y guárdalo aquí</small>
            </div>
        `;
        return;
    }
    
    // Ordenar por fecha de actualización (más reciente primero)
    templates.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    
    listContainer.innerHTML = templates.map(template => `
        <div class="template-item" data-id="${template.id}">
            <div class="template-info" onclick="loadWorkflowFromTemplate('${template.id}')">
                <div class="template-name">${escapeHtml(template.name)}</div>
                ${template.description ? `<div class="template-description">${escapeHtml(template.description)}</div>` : ''}
                <div class="template-meta">
                    <span>📊 ${template.metadata?.nodeCount || 0} nodos</span>
                    <span>🔗 ${template.metadata?.connectionCount || 0} conexiones</span>
                    <span>📅 ${formatDate(template.updatedAt)}</span>
                </div>
                ${template.tags && template.tags.length > 0 ? `
                    <div class="template-tags">
                        ${template.tags.map(tag => `<span class="template-tag">${escapeHtml(tag)}</span>`).join('')}
                    </div>
                ` : ''}
            </div>
            <div class="template-actions">
                <button class="template-action-btn load-btn" onclick="loadWorkflowFromTemplate('${template.id}')" title="Cargar">
                    📂
                </button>
                <button class="template-action-btn export-btn" onclick="exportTemplate('${template.id}')" title="Exportar">
                    📤
                </button>
                <button class="template-action-btn delete-btn" onclick="deleteTemplate('${template.id}')" title="Eliminar">
                    🗑️
                </button>
            </div>
        </div>
    `).join('');
}

// Filtrar templates
function filterTemplates() {
    const searchTerm = document.getElementById('templates-search').value.toLowerCase();
    const templates = getStoredTemplates();
    const listContainer = document.getElementById('templates-list');
    
    const filtered = templates.filter(t => 
        t.name.toLowerCase().includes(searchTerm) ||
        (t.description && t.description.toLowerCase().includes(searchTerm)) ||
        (t.tags && t.tags.some(tag => tag.toLowerCase().includes(searchTerm)))
    );
    
    if (filtered.length === 0) {
        listContainer.innerHTML = `
            <div class="no-templates">
                <span>🔍</span>
                <p>No se encontraron workflows</p>
                <small>Intenta con otro término de búsqueda</small>
            </div>
        `;
        return;
    }
    
    // Renderizar filtrados
    listContainer.innerHTML = filtered.map(template => `
        <div class="template-item" data-id="${template.id}">
            <div class="template-info" onclick="loadWorkflowFromTemplate('${template.id}')">
                <div class="template-name">${escapeHtml(template.name)}</div>
                ${template.description ? `<div class="template-description">${escapeHtml(template.description)}</div>` : ''}
                <div class="template-meta">
                    <span>📊 ${template.metadata?.nodeCount || 0} nodos</span>
                    <span>🔗 ${template.metadata?.connectionCount || 0} conexiones</span>
                    <span>📅 ${formatDate(template.updatedAt)}</span>
                </div>
            </div>
            <div class="template-actions">
                <button class="template-action-btn load-btn" onclick="loadWorkflowFromTemplate('${template.id}')" title="Cargar">
                    📂
                </button>
                <button class="template-action-btn export-btn" onclick="exportTemplate('${template.id}')" title="Exportar">
                    📤
                </button>
                <button class="template-action-btn delete-btn" onclick="deleteTemplate('${template.id}')" title="Eliminar">
                    🗑️
                </button>
            </div>
        </div>
    `).join('');
}

// Utilidades
function getStoredTemplates() {
    try {
        const stored = localStorage.getItem(WORKFLOW_TEMPLATES_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (e) {
        console.error('Error al leer templates:', e);
        return [];
    }
}

function saveTemplatesToStorage(templates) {
    try {
        localStorage.setItem(WORKFLOW_TEMPLATES_KEY, JSON.stringify(templates));
    } catch (e) {
        console.error('Error al guardar templates:', e);
        alert('Error al guardar. El almacenamiento puede estar lleno.');
    }
}

function generateTemplateId() {
    return 'wf_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Hace un momento';
    if (diff < 3600000) return `Hace ${Math.floor(diff/60000)} min`;
    if (diff < 86400000) return `Hace ${Math.floor(diff/3600000)} horas`;
    if (diff < 604800000) return `Hace ${Math.floor(diff/86400000)} días`;
    
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

function showTemplateNotification(message) {
    // Crear notificación
    const notification = document.createElement('div');
    notification.className = 'template-notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Mostrar
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Ocultar después de 3 segundos
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initWorkflowTemplates);
