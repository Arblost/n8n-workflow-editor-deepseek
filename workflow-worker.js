// Web Worker para ejecución de workflows en tiempo real
// Este worker permite que los workflows se ejecuten incluso cuando el navegador está en segundo plano

// Estado del workflow
let workflowState = {
    isRunning: false,
    nodes: [],
    connections: [],
    currentNodeId: null,
    executionQueue: [],
    intervalId: null,
    lastExecutionTime: 0,
    executionInterval: 1000, // 1 segundo por defecto
    triggerSchedule: null,
    cronIntervalId: null
};

// Parsear expresión cron simple (minutos)
function parseCronInterval(cronExpression) {
    // Formato simplificado: "*/5 * * * *" = cada 5 minutos
    // "* * * * *" = cada minuto
    const parts = cronExpression.split(' ');
    if (parts[0].startsWith('*/')) {
        const minutes = parseInt(parts[0].substring(2));
        return minutes * 60 * 1000; // Convertir a milisegundos
    }
    return 60 * 1000; // Por defecto cada minuto
}

// Ejecutar un nodo específico
function executeNode(nodeId, inputData) {
    const node = workflowState.nodes.find(n => n.id === nodeId);
    if (!node) {
        postMessage({
            type: 'error',
            message: 'Nodo no encontrado: ' + nodeId
        });
        return null;
    }

    postMessage({
        type: 'node-executing',
        nodeId: nodeId,
        nodeName: node.name
    });

    let result = inputData;

    try {
        switch (node.type) {
            case 'trigger':
                result = { triggered: true, timestamp: Date.now() };
                break;

            case 'function':
                try {
                    const fn = new Function('items', node.config.code || 'return items;');
                    result = fn(inputData);
                } catch (e) {
                    postMessage({
                        type: 'node-error',
                        nodeId: nodeId,
                        error: 'Error en función: ' + e.message
                    });
                }
                break;

            case 'code':
                try {
                    const code = node.config.code || 'return input1;';
                    const fn = new Function('input1', 'input2', code);
                    result = fn(inputData, inputData);
                } catch (e) {
                    postMessage({
                        type: 'node-error',
                        nodeId: nodeId,
                        error: 'Error en Code: ' + e.message
                    });
                }
                break;

            case 'if':
                try {
                    const condition = node.config.condition || 'true';
                    const evalFn = new Function('data', 'return ' + condition);
                    const conditionResult = evalFn(inputData);
                    result = { ...inputData, conditionResult: conditionResult };
                } catch (e) {
                    postMessage({
                        type: 'node-error',
                        nodeId: nodeId,
                        error: 'Error en condición: ' + e.message
                    });
                }
                break;

            case 'set':
                result = { ...inputData, ...(node.config.values || {}) };
                break;

            case 'google-sheets':
                // Este nodo requiere comunicación con el hilo principal
                postMessage({
                    type: 'request-sheets-data',
                    nodeId: nodeId,
                    operation: node.config.operation,
                    range: node.config.range
                });
                result = inputData; // Se actualizará cuando llegue la respuesta
                break;

            case 'http-request':
                // HTTP requests deben hacerse desde el hilo principal
                postMessage({
                    type: 'request-http',
                    nodeId: nodeId,
                    method: node.config.method || 'GET',
                    url: node.config.url
                });
                result = inputData;
                break;

            case 'discord':
                postMessage({
                    type: 'request-discord',
                    nodeId: nodeId,
                    webhookUrl: node.config.webhookUrl,
                    message: node.config.message
                });
                result = inputData;
                break;

            case 'slack':
                postMessage({
                    type: 'request-slack',
                    nodeId: nodeId,
                    channel: node.config.channel,
                    message: node.config.message
                });
                result = inputData;
                break;

            case 'ai-agent':
            case 'openai':
                postMessage({
                    type: 'request-ai',
                    nodeId: nodeId,
                    config: node.config,
                    inputData: inputData
                });
                result = inputData;
                break;

            default:
                result = inputData;
        }

        postMessage({
            type: 'node-completed',
            nodeId: nodeId,
            nodeName: node.name,
            result: result
        });

    } catch (error) {
        postMessage({
            type: 'node-error',
            nodeId: nodeId,
            error: error.message
        });
    }

    return result;
}

// Encontrar el siguiente nodo en la cadena
function findNextNodes(nodeId) {
    return workflowState.connections
        .filter(c => c.from === nodeId)
        .map(c => c.to);
}

// Ejecutar el workflow completo
function runWorkflowExecution() {
    if (!workflowState.isRunning) return;

    const trigger = workflowState.nodes.find(n => n.type === 'trigger' || n.type === 'webhook' || n.type === 'google-form');
    
    if (!trigger) {
        postMessage({
            type: 'error',
            message: 'No se encontró un nodo Trigger, Webhook o Google Form'
        });
        return;
    }

    // Ejecutar desde el trigger
    executeWorkflowChain(trigger.id, {});
}

// Ejecutar cadena de nodos
function executeWorkflowChain(startNodeId, initialData) {
    let currentData = initialData;
    let currentNodeId = startNodeId;
    let visited = new Set();

    function processNext() {
        if (!workflowState.isRunning || visited.has(currentNodeId)) {
            postMessage({
                type: 'workflow-cycle-complete',
                timestamp: Date.now()
            });
            return;
        }

        visited.add(currentNodeId);
        currentData = executeNode(currentNodeId, currentData);

        const nextNodes = findNextNodes(currentNodeId);
        
        if (nextNodes.length === 0) {
            postMessage({
                type: 'workflow-cycle-complete',
                timestamp: Date.now(),
                finalResult: currentData
            });
            return;
        }

        // Procesar siguiente nodo después de un pequeño delay
        nextNodes.forEach((nextId, index) => {
            setTimeout(() => {
                currentNodeId = nextId;
                processNext();
            }, 100 * (index + 1));
        });
    }

    processNext();
}

// Iniciar ejecución continua basada en trigger
function startContinuousExecution() {
    const trigger = workflowState.nodes.find(n => n.type === 'trigger');
    
    if (trigger && trigger.config.schedule) {
        const interval = parseCronInterval(trigger.config.schedule);
        workflowState.executionInterval = interval;
        
        postMessage({
            type: 'info',
            message: 'Ejecutando cada ' + (interval / 1000) + ' segundos'
        });

        // Ejecutar inmediatamente
        runWorkflowExecution();

        // Configurar intervalo
        workflowState.cronIntervalId = setInterval(() => {
            if (workflowState.isRunning) {
                runWorkflowExecution();
            }
        }, interval);
    } else {
        // Ejecución única
        runWorkflowExecution();
    }
}

// Manejar mensajes del hilo principal
self.onmessage = function(e) {
    const { type, data } = e.data;

    switch (type) {
        case 'start':
            workflowState.nodes = data.nodes || [];
            workflowState.connections = data.connections || [];
            workflowState.isRunning = true;
            workflowState.lastExecutionTime = Date.now();
            
            postMessage({
                type: 'started',
                message: 'Workflow iniciado en segundo plano'
            });
            
            startContinuousExecution();
            break;

        case 'stop':
            workflowState.isRunning = false;
            if (workflowState.cronIntervalId) {
                clearInterval(workflowState.cronIntervalId);
                workflowState.cronIntervalId = null;
            }
            if (workflowState.intervalId) {
                clearInterval(workflowState.intervalId);
                workflowState.intervalId = null;
            }
            
            postMessage({
                type: 'stopped',
                message: 'Workflow detenido'
            });
            break;

        case 'update-nodes':
            workflowState.nodes = data.nodes || workflowState.nodes;
            workflowState.connections = data.connections || workflowState.connections;
            break;

        case 'sheets-data-response':
            // Recibir datos de Google Sheets
            postMessage({
                type: 'info',
                message: 'Datos de Sheets recibidos: ' + JSON.stringify(data).substring(0, 100)
            });
            break;

        case 'http-response':
            // Recibir respuesta HTTP
            postMessage({
                type: 'info',
                message: 'Respuesta HTTP recibida'
            });
            break;

        case 'trigger-now':
            // Ejecutar inmediatamente
            if (workflowState.isRunning) {
                runWorkflowExecution();
            }
            break;

        case 'get-status':
            postMessage({
                type: 'status',
                isRunning: workflowState.isRunning,
                lastExecution: workflowState.lastExecutionTime,
                nodeCount: workflowState.nodes.length
            });
            break;
    }
};

// Heartbeat para mantener el worker activo
setInterval(() => {
    if (workflowState.isRunning) {
        postMessage({
            type: 'heartbeat',
            timestamp: Date.now(),
            isRunning: workflowState.isRunning
        });
    }
}, 5000);

postMessage({
    type: 'ready',
    message: 'Worker listo para ejecutar workflows'
});
