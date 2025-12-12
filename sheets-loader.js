// Google Sheets Loader - Usando JSONP para evitar CORS
function loadGoogleSheets(sheetId, callback) {
    const callbackName = 'googleCallback' + Date.now();
    const url = 'https://docs.google.com/spreadsheets/d/' + sheetId + '/gviz/tq?tqx=responseHandler:' + callbackName;
    
    window[callbackName] = function(response) {
        delete window[callbackName];
        if (response.status === 'ok') {
            const data = parseGoogleData(response);
            callback(null, data);
        } else {
            callback(new Error('Error en respuesta'));
        }
    };
    
    const script = document.createElement('script');
    script.src = url;
    script.onerror = function() {
        delete window[callbackName];
        callback(new Error('Error de conexion'));
    };
    document.body.appendChild(script);
}

function parseGoogleData(response) {
    const table = response.table;
    const headers = table.cols.map(col => col.label || col.id);
    const rows = table.rows.map(row => {
        const obj = {};
        row.c.forEach((cell, i) => {
            obj[headers[i]] = cell ? (cell.v !== null ? cell.v : '') : '';
        });
        return obj;
    });
    return { headers: headers, rows: rows };
}

function displayDataModal(data) {
    var existing = document.getElementById('sheets-data-modal');
    if (existing) existing.remove();
    
    var modal = document.createElement('div');
    modal.id = 'sheets-data-modal';
    modal.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#1a1a2e;border:2px solid #4ecca3;border-radius:12px;padding:25px;z-index:9999;max-width:85%;max-height:80%;overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,0.5);';
    
    var html = '<h2 style="color:#4ecca3;margin:0 0 20px 0;">Datos de Google Sheets</h2>';
    html += '<table style="border-collapse:collapse;width:100%;background:#16213e;">';
    
    html += '<thead><tr>';
    data.headers.forEach(function(h) {
        html += '<th style="background:#4ecca3;color:#1a1a2e;padding:12px 15px;text-align:left;">' + h + '</th>';
    });
    html += '</tr></thead>';
    
    html += '<tbody>';
    data.rows.forEach(function(row, i) {
        var bg = i % 2 === 0 ? '#1a1a2e' : '#16213e';
        html += '<tr style="background:' + bg + ';">';
        data.headers.forEach(function(h) {
            html += '<td style="padding:10px 15px;color:#eee;border-bottom:1px solid #333;">' + (row[h] || '-') + '</td>';
        });
        html += '</tr>';
    });
    html += '</tbody></table>';
    
    html += '<div style="margin-top:20px;text-align:right;">';
    html += '<span style="color:#888;margin-right:15px;">' + data.rows.length + ' filas</span>';
    html += '<button id="close-modal-btn" style="padding:10px 25px;background:#4ecca3;color:#1a1a2e;border:none;border-radius:6px;cursor:pointer;">Cerrar</button>';
    html += '</div>';
    
    modal.innerHTML = html;
    document.body.appendChild(modal);
    
    document.getElementById('close-modal-btn').onclick = function() {
        modal.remove();
    };
}

// Nueva funcion de conexion
function connectSheetsNew() {
    var url = document.getElementById('sheets-url').value;
    var status = document.getElementById('sheets-status');
    
    if (!url) {
        status.textContent = 'Ingresa un link de Google Sheets';
        status.style.color = '#e94560';
        return;
    }
    
    var match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) {
        status.textContent = 'Link invalido';
        status.style.color = '#e94560';
        return;
    }
    
    var sheetId = match[1];
    // Guardar el ID del spreadsheet en la variable global
    connectedSpreadsheetId = sheetId;
    
    status.textContent = 'Conectando...';
    status.style.color = '#f39c12';
    
    // Cargar nombres de hojas del documento
    loadSheetNames(sheetId);
    
    // Cargar datos de Hoja 1 (gid=0) automáticamente
    loadGoogleSheetsByGid(sheetId, 0, function(err, data) {
        if (err) {
            status.textContent = 'Error: ' + err.message;
            status.style.color = '#e94560';
        } else {
            sheetsData = data.rows;
            // Guardar datos de Hoja 1 para que otras hojas puedan leerlos
            window.hoja1Data = data;
            status.textContent = 'Conectado! ' + data.rows.length + ' filas';
            status.style.color = '#4ecca3';
            console.log('Datos de Hoja 1:', data);
            displayDataModal(data);
            
            // Disparar evento de conexión exitosa
            document.dispatchEvent(new CustomEvent('sheetsConnected', { 
                detail: { spreadsheetId: sheetId, data: data }
            }));
        }
    });
}

// Cargar datos de una hoja específica por gid
function loadGoogleSheetsByGid(sheetId, gid, callback) {
    const callbackName = 'googleCallback' + Date.now();
    const url = 'https://docs.google.com/spreadsheets/d/' + sheetId + '/gviz/tq?tqx=responseHandler:' + callbackName + '&gid=' + gid;
    
    window[callbackName] = function(response) {
        delete window[callbackName];
        if (response.status === 'ok') {
            const data = parseGoogleData(response);
            callback(null, data);
        } else {
            callback(new Error('Error en respuesta'));
        }
    };
    
    const script = document.createElement('script');
    script.src = url;
    script.onerror = function() {
        delete window[callbackName];
        callback(new Error('Error de conexion'));
    };
    document.body.appendChild(script);
}

// Función para que Hoja 2 lea datos de Hoja 1
function getHoja1Data() {
    return window.hoja1Data || null;
}

// Sincronizar datos entre hojas
function syncSheetData(targetSheetName) {
    if (!window.hoja1Data) {
        console.warn('No hay datos de Hoja 1 disponibles');
        return null;
    }
    
    // Si es Hoja 2, devolver datos de Hoja 1
    if (targetSheetName === 'Hoja 2') {
        console.log('Hoja 2 leyendo datos de Hoja 1');
        return window.hoja1Data;
    }
    
    return null;
}

// Cargar nombres de hojas del documento de Google Sheets
function loadSheetNames(sheetId) {
    console.log('Cargando nombres de hojas para:', sheetId);
    
    // Limpiar hojas existentes
    if (typeof allSheets !== 'undefined') {
        allSheets.length = 0;
    }
    
    // Cargar la primera hoja (gid=0) para verificar conexión
    loadSheetByGid(sheetId, 0, true);
    
    // Cargar datos de cada hoja encontrada
    loadAllSheetsData(sheetId);
}

// Almacenar datos de todas las hojas
window.allSheetsData = {};

// Cargar datos de todas las hojas del documento
function loadAllSheetsData(sheetId) {
    // Esperar a que se carguen los nombres de las hojas
    setTimeout(() => {
        if (typeof allSheets !== 'undefined' && allSheets.length > 0) {
            allSheets.forEach((sheet, index) => {
                const sheetName = typeof sheet === 'object' ? sheet.name : sheet;
                const gid = typeof sheet === 'object' ? (sheet.gid !== undefined ? sheet.gid : index) : index;
                
                loadGoogleSheetsByGid(sheetId, gid, function(err, data) {
                    if (!err && data) {
                        window.allSheetsData[sheetName] = data;
                        console.log('Datos cargados para:', sheetName, data.rows.length, 'filas');
                        
                        // Si es Hoja 1, guardar también en hoja1Data
                        if (sheetName === 'Hoja 1' || gid === 0) {
                            window.hoja1Data = data;
                        }
                    }
                });
            });
        }
    }, 2000); // Esperar 2 segundos para que se carguen los nombres
}

// Cargar hoja por gid y detectar si existe
function loadSheetByGid(sheetId, gid, continueSearching = true) {
    const callbackName = 'sheetCallback_' + gid + '_' + Date.now();
    const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=responseHandler:${callbackName}&gid=${gid}&tq=select%20*%20limit%201`;
    
    window[callbackName] = function(response) {
        delete window[callbackName];
        
        if (response.status === 'ok') {
            console.log('Hoja encontrada con gid:', gid);
            
            // Agregar hoja al array
            if (typeof allSheets !== 'undefined') {
                const sheetName = 'Hoja ' + (gid + 1);
                
                // Verificar que no exista ya
                const exists = allSheets.some(s => {
                    const name = typeof s === 'object' ? s.name : s;
                    return name === sheetName;
                });
                
                if (!exists) {
                    allSheets.push({ id: 'gid-' + gid, name: sheetName, gid: gid });
                    console.log('Hoja agregada:', sheetName);
                }
                
                // Actualizar UI
                if (typeof updateSheetTabs === 'function') {
                    updateSheetTabs();
                }
                if (typeof updateSheetSelector === 'function') {
                    updateSheetSelector();
                }
                
                // Actualizar currentSheetName si es la primera hoja
                if (gid === 0 && typeof currentSheetName !== 'undefined') {
                    currentSheetName = sheetName;
                }
            }
            
            // Continuar buscando más hojas
            if (continueSearching && gid < 20) {
                setTimeout(() => loadSheetByGid(sheetId, gid + 1, true), 150);
            }
        } else {
            console.log('No hay hoja con gid:', gid, '- Deteniendo búsqueda');
            // No hay más hojas, detener búsqueda
        }
    };
    
    const script = document.createElement('script');
    script.src = url;
    script.onerror = function() {
        delete window[callbackName];
        console.log('Error cargando hoja gid:', gid);
    };
    document.body.appendChild(script);
    
    // Limpiar script
    setTimeout(() => {
        if (script.parentNode) script.parentNode.removeChild(script);
    }, 10000);
}

// Inicializar listeners de sincronizacion
document.addEventListener('DOMContentLoaded', function() {
    // Escuchar evento de conexion exitosa
    document.addEventListener('sheetsConnected', function(e) {
        console.log('Sheets conectado:', e.detail);
        var status = document.getElementById('sheets-status');
        if (status) {
            status.innerHTML = 'Conectado! ' + e.detail.data.rows.length + ' filas<br><small style="color:#888;">Hoja 2 leera datos de Hoja 1</small>';
        }
    });
    
    // Escuchar cuando Hoja 2 carga datos de Hoja 1
    document.addEventListener('hoja2DataLoaded', function(e) {
        console.log('Hoja 2 cargo datos de Hoja 1:', e.detail);
    });
});
