// Service Worker para mantener la ejecución de workflows en segundo plano
// Este service worker permite que los workflows continúen ejecutándose
// incluso cuando la pestaña está cerrada o el navegador minimizado

const CACHE_NAME = 'workflow-cache-v1';
const WORKFLOW_CHANNEL = 'workflow-execution';

// Estado del workflow
let workflowState = {
    isRunning: false,
    workflow: null,
    lastExecution: null,
    executionCount: 0
};

// Instalación del Service Worker
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Instalando...');
    self.skipWaiting();
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activado');
    event.waitUntil(clients.claim());
});

// Escuchar mensajes desde la página principal
self.addEventListener('message', (event) => {
    const { type, data } = event.data;
    
    switch (type) {
        case 'START_WORKFLOW':
            startWorkflowExecution(data, event.source);
            break;
        case 'STOP_WORKFLOW':
            stopWorkflowExecution();
            break;
        case 'GET_STATUS':
            sendStatus(event.source);
            break;
        case 'PING':
            event.source.postMessage({ type: 'PONG', timestamp: Date.now() });
            break;
    }
});

// Iniciar ejecución del workflow
function startWorkflowExecution(workflowData, client) {
    workflowState.isRunning = true;
    workflowState.workflow = workflowData;
    workflowState.lastExecution = Date.now();
    workflowState.executionCount = 0;
    
    console.log('[Service Worker] Workflow iniciado');
    
    // Notificar a todos los clientes
    broadcastMessage({
        type: 'WORKFLOW_STARTED',
        timestamp: Date.now()
    });
    
    // Programar ejecución periódica usando Background Sync si está disponible
    if ('sync' in self.registration) {
        self.registration.sync.register('workflow-sync');
    }
}

// Detener ejecución del workflow
function stopWorkflowExecution() {
    workflowState.isRunning = false;
    workflowState.workflow = null;
    
    console.log('[Service Worker] Workflow detenido');
    
    broadcastMessage({
        type: 'WORKFLOW_STOPPED',
        timestamp: Date.now(),
        executionCount: workflowState.executionCount
    });
}

// Enviar estado actual
function sendStatus(client) {
    client.postMessage({
        type: 'STATUS',
        data: {
            isRunning: workflowState.isRunning,
            lastExecution: workflowState.lastExecution,
            executionCount: workflowState.executionCount
        }
    });
}

// Enviar mensaje a todos los clientes conectados
async function broadcastMessage(message) {
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(client => {
        client.postMessage(message);
    });
}

// Background Sync para mantener ejecución
self.addEventListener('sync', (event) => {
    if (event.tag === 'workflow-sync' && workflowState.isRunning) {
        event.waitUntil(executeWorkflowCycle());
    }
});

// Ejecutar un ciclo del workflow
async function executeWorkflowCycle() {
    if (!workflowState.isRunning || !workflowState.workflow) {
        return;
    }
    
    workflowState.executionCount++;
    workflowState.lastExecution = Date.now();
    
    console.log('[Service Worker] Ejecutando ciclo #' + workflowState.executionCount);
    
    // Notificar a los clientes sobre la ejecución
    broadcastMessage({
        type: 'WORKFLOW_CYCLE',
        data: {
            cycleNumber: workflowState.executionCount,
            timestamp: workflowState.lastExecution
        }
    });
    
    // Re-registrar sync para el próximo ciclo
    if (workflowState.isRunning && 'sync' in self.registration) {
        // Esperar un intervalo antes del próximo ciclo
        await new Promise(resolve => setTimeout(resolve, 1000));
        self.registration.sync.register('workflow-sync');
    }
}

// Manejar notificaciones push para despertar el service worker
self.addEventListener('push', (event) => {
    if (workflowState.isRunning) {
        event.waitUntil(executeWorkflowCycle());
    }
});

// Periodic Background Sync (si está disponible)
self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'workflow-periodic' && workflowState.isRunning) {
        event.waitUntil(executeWorkflowCycle());
    }
});

// Fetch handler para interceptar requests si es necesario
self.addEventListener('fetch', (event) => {
    // Por ahora, solo pasar las requests sin modificar
    // Esto mantiene el service worker activo
    event.respondWith(fetch(event.request));
});

console.log('[Service Worker] Script cargado');
