// Background Executor - Sistema de ejecución en tiempo real
// Maneja la comunicación con el Web Worker y la ejecución en segundo plano

class BackgroundExecutor {
    constructor() {
        this.worker = null;
        this.isRunning = false;
        this.callbacks = {
            onNodeExecuting: null,
            onNodeCompleted: null,
            onNodeError: null,
            onWorkflowComplete: null,
            onStatusUpdate: null,
            onLog: null
        };
        this.lastVisibilityState = document.visibilityState;
        this.executionStartTime = null;
        this.backgroundCompensation = {
            enabled: true,
            lastCheck: Date.now(),
            missedExecutions: 0
        };
        
        this.initVisibilityHandler();
        this.initWorker();
    }

    // Inicializar el Web Worker
    initWorker() {
        try {
            this.worker = new Worker('workflow-worker.js');
            this.setupWorkerHandlers();
            this.log('Worker inicializado correctamente');
        } catch (error) {
            this.log('Error al crear Worker: ' + error.message, 'error');
            // Fallback: usar ejecución en el hilo principal
            this.useFallbackExecution = true;
        }
    }

    // Configurar manejadores de mensajes del worker
    setupWorkerHandlers() {
        if (!this.worker) return;

        this.worker.onmessage = (e) => {
            const { type, ...data } = e.data;

            switch (type) {
                case 'ready':
                    this.log('Worker listo: ' + data.message);
                    break;

                case 'started':
                    this.isRunning = true;
                    this.executionStartTime = Date.now();
                    this.log('Workflow iniciado en segundo plano');
                    break;

                case 'stopped':
                    this.isRunning = false;
                    this.log('Workflow detenido');
                    break;

                case 'node-executing':
                    this.log('Ejecutando: ' + data.nodeName);
                    if (this.callbacks.onNodeExecuting) {
                        this.callbacks.onNodeExecuting(data.nodeId, data.nodeName);
                    }
                    this.updateNodeVisual(data.nodeId, 'executing');
                    break;

                case 'node-completed':
                    this.log('Completado: ' + data.nodeName);
                    if (this.callbacks.onNodeCompleted) {
                        this.callbacks.onNodeCompleted(data.nodeId, data.result);
                    }
                    this.updateNodeVisual(data.nodeId, 'completed');
                    break;

                case 'node-error':
                    this.log('Error en ' + data.nodeId + ': ' + data.error, 'error');
                    if (this.callbacks.onNodeError) {
                        this.callbacks.onNodeError(data.nodeId, data.error);
                    }
                    this.updateNodeVisual(data.nodeId, 'error');
                    break;

                case 'workflow-cycle-complete':
                    this.log('Ciclo de workflow completado');
                    if (this.callbacks.onWorkflowComplete) {
                        this.callbacks.onWorkflowComplete(data.finalResult);
                    }
                    break;

                case 'request-sheets-data':
                    this.handleSheetsRequest(data);
                    break;

                case 'request-http':
                    this.handleHttpRequest(data);
                    break;

                case 'request-discord':
                    this.handleDiscordRequest(data);
                    break;

                case 'request-slack':
                    this.handleSlackRequest(data);
                    break;

                case 'request-ai':
                    this.handleAIRequest(data);
                    break;

                case 'heartbeat':
                    this.handleHeartbeat(data);
                    break;

                case 'status':
                    if (this.callbacks.onStatusUpdate) {
                        this.callbacks.onStatusUpdate(data);
                    }
                    break;

                case 'info':
                    this.log(data.message);
                    break;

                case 'error':
                    this.log(data.message, 'error');
                    break;
            }
        };

        this.worker.onerror = (error) => {
            this.log('Error en Worker: ' + error.message, 'error');
        };
    }

    // Iniciar ejecución del workflow
    start(nodes, connections) {
        if (this.worker) {
            this.worker.postMessage({
                type: 'start',
                data: { nodes, connections }
            });
            this.isRunning = true;
            this.updateUIState(true);
        } else if (this.useFallbackExecution) {
            this.startFallbackExecution(nodes, connections);
        }
    }

    // Detener ejecución
    stop() {
        if (this.worker) {
            this.worker.postMessage({ type: 'stop' });
        }
        this.isRunning = false;
        this.updateUIState(false);
        
        // Limpiar estados visuales de nodos
        document.querySelectorAll('.workflow-node').forEach(node => {
            node.classList.remove('executing', 'completed', 'error');
        });
    }

    // Actualizar nodos en el worker
    updateNodes(nodes, connections) {
        if (this.worker) {
            this.worker.postMessage({
                type: 'update-nodes',
                data: { nodes, connections }
            });
        }
    }

    // Ejecutar inmediatamente
    triggerNow() {
        if (this.worker && this.isRunning) {
            this.worker.postMessage({ type: 'trigger-now' });
        }
    }

    // Obtener estado
    getStatus() {
        if (this.worker) {
            this.worker.postMessage({ type: 'get-status' });
        }
    }

    // Manejar solicitud de datos de Google Sheets
    async handleSheetsRequest(data) {
        try {
            // Usar los datos ya cargados si están disponibles
            if (typeof sheetsData !== 'undefined' && sheetsData) {
                this.worker.postMessage({
                    type: 'sheets-data-response',
                    data: sheetsData
                });
            }
        } catch (error) {
            this.log('Error obteniendo datos de Sheets: ' + error.message, 'error');
        }
    }

    // Manejar solicitud HTTP
    async handleHttpRequest(data) {
        try {
            const response = await fetch(data.url, {
                method: data.method || 'GET'
            });
            const result = await response.json();
            
            this.worker.postMessage({
                type: 'http-response',
                data: result
            });
        } catch (error) {
            this.log('Error en HTTP request: ' + error.message, 'error');
        }
    }

    // Manejar solicitud de Discord
    async handleDiscordRequest(data) {
        try {
            if (!data.webhookUrl) {
                this.log('Discord: No se configuró webhook URL', 'error');
                return;
            }

            const response = await fetch(data.webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: data.message })
            });

            if (response.ok) {
                this.log('Mensaje enviado a Discord');
            }
        } catch (error) {
            this.log('Error enviando a Discord: ' + error.message, 'error');
        }
    }

    // Manejar solicitud de Slack
    async handleSlackRequest(data) {
        try {
            this.log('Slack: Enviando mensaje a ' + data.channel);
            // Implementar integración con Slack API
        } catch (error) {
            this.log('Error enviando a Slack: ' + error.message, 'error');
        }
    }

    // Manejar solicitud de AI
    async handleAIRequest(data) {
        try {
            this.log('AI: Procesando solicitud');
            // La lógica de AI se maneja en ai-agent-config.js
            if (typeof processAIAgentRequest === 'function') {
                const result = await processAIAgentRequest(data.config, data.inputData);
                this.worker.postMessage({
                    type: 'ai-response',
                    data: result
                });
            }
        } catch (error) {
            this.log('Error en AI request: ' + error.message, 'error');
        }
    }

    // Manejar heartbeat del worker
    handleHeartbeat(data) {
        const now = Date.now();
        const timeSinceLastCheck = now - this.backgroundCompensation.lastCheck;
        
        // Si ha pasado más tiempo del esperado, compensar
        if (timeSinceLastCheck > 10000) { // Más de 10 segundos
            this.log('Compensando por tiempo en segundo plano: ' + Math.round(timeSinceLastCheck/1000) + 's');
            this.backgroundCompensation.missedExecutions++;
        }
        
        this.backgroundCompensation.lastCheck = now;
    }

    // Manejar cambios de visibilidad de la página
    initVisibilityHandler() {
        document.addEventListener('visibilitychange', () => {
            const currentState = document.visibilityState;
            
            if (currentState === 'visible' && this.lastVisibilityState === 'hidden') {
                // La página volvió a ser visible
                this.log('Página visible - verificando estado del workflow');
                this.onPageVisible();
            } else if (currentState === 'hidden') {
                // La página se ocultó
                this.log('Página en segundo plano - workflow continuará ejecutándose');
                this.onPageHidden();
            }
            
            this.lastVisibilityState = currentState;
        });

        // También manejar cuando la ventana pierde/gana foco
        window.addEventListener('blur', () => {
            if (this.isRunning) {
                this.log('Ventana perdió foco - workflow sigue activo');
            }
        });

        window.addEventListener('focus', () => {
            if (this.isRunning) {
                this.log('Ventana recuperó foco - sincronizando estado');
                this.getStatus();
            }
        });
    }

    // Cuando la página vuelve a ser visible
    onPageVisible() {
        if (this.isRunning) {
            // Verificar estado del worker
            this.getStatus();
            
            // Compensar ejecuciones perdidas si es necesario
            if (this.backgroundCompensation.missedExecutions > 0) {
                this.log('Recuperando ' + this.backgroundCompensation.missedExecutions + ' ejecuciones perdidas');
                this.backgroundCompensation.missedExecutions = 0;
            }
        }
    }

    // Cuando la página se oculta
    onPageHidden() {
        this.backgroundCompensation.lastCheck = Date.now();
    }

    // Actualizar visual de un nodo
    updateNodeVisual(nodeId, state) {
        const nodeEl = document.getElementById(nodeId);
        if (nodeEl) {
            nodeEl.classList.remove('executing', 'completed', 'error');
            nodeEl.classList.add(state);
        }
    }

    // Actualizar estado de la UI
    updateUIState(isRunning) {
        const runBtn = document.getElementById('run-workflow');
        const stopBtn = document.getElementById('stop-workflow');
        const statusEl = document.getElementById('workflow-status');

        if (runBtn) runBtn.style.display = isRunning ? 'none' : 'inline-block';
        if (stopBtn) stopBtn.style.display = isRunning ? 'inline-block' : 'none';
        if (statusEl) statusEl.style.display = isRunning ? 'inline-block' : 'none';
    }

    // Logging
    log(message, level = 'info') {
        const timestamp = new Date().toLocaleTimeString();
        const logMessage = '[' + timestamp + '] ' + message;
        
        if (level === 'error') {
            console.error(logMessage);
        } else {
            console.log(logMessage);
        }

        // Enviar al panel de consola si existe
        if (this.callbacks.onLog) {
            this.callbacks.onLog(logMessage, level);
        }

        // Actualizar consola visual si existe
        if (typeof addToConsole === 'function') {
            addToConsole(logMessage, level);
        }
    }

    // Ejecución fallback sin Web Worker
    startFallbackExecution(nodes, connections) {
        this.log('Usando ejecución fallback (sin Worker)');
        this.isRunning = true;
        this.updateUIState(true);
        
        // Implementar ejecución básica sin worker
        const trigger = nodes.find(n => n.type === 'trigger');
        if (trigger) {
            this.executeFallbackChain(trigger.id, nodes, connections, {});
        }
    }

    executeFallbackChain(nodeId, nodes, connections, data) {
        if (!this.isRunning) return;

        const node = nodes.find(n => n.id === nodeId);
        if (!node) return;

        this.updateNodeVisual(nodeId, 'executing');
        this.log('Ejecutando: ' + node.name);

        setTimeout(() => {
            this.updateNodeVisual(nodeId, 'completed');
            
            const nextConn = connections.find(c => c.from === nodeId);
            if (nextConn) {
                this.executeFallbackChain(nextConn.to, nodes, connections, data);
            } else {
                this.log('Workflow completado');
            }
        }, 500);
    }

    // Destruir el executor
    destroy() {
        this.stop();
        if (this.worker) {
            this.worker.terminate();
            this.worker = null;
        }
    }
}

// Crear instancia global
let backgroundExecutor = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    backgroundExecutor = new BackgroundExecutor();
    
    // Exponer funciones globales para compatibilidad
    window.startBackgroundWorkflow = (nodes, connections) => {
        if (backgroundExecutor) {
            backgroundExecutor.start(nodes, connections);
        }
    };
    
    window.stopBackgroundWorkflow = () => {
        if (backgroundExecutor) {
            backgroundExecutor.stop();
        }
    };
});
