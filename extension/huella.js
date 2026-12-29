// =====================================================================
// huella.js: vive en la Lanzadera de la intranet (Shuttle, "Difusor")
//  - Solo hace algo si la página es del supervisor (17620) y en la lista de personas está elegido él mismo.
//  - Lee de la tabla de asistencia su fecha, su entrada y su salida de huella (InBiometric / OutBiometric).
//  - Se las pasa a background.js, que las guarda con su tiempo para que salgan en "Mi tiempo".
//  - De nadie más se lee nada: si eliges a otra persona en la lista, no se toca la tabla.
// =====================================================================
(() => {
if (globalThis.__huellaVivo) return; globalThis.__huellaVivo = true;
const SUPER = '17620';
const vivo = () => !!chrome.runtime?.id;
const val = (sel) => document.querySelector(sel)?.value?.trim() || '';

/** ¿La tabla que se ve es la tuya? La lista de personas (cboUserWin) tiene que estar en 17620, y si la página dice quién entró, también debe ser 17620 */
function esMia() {
    const yo = val('#txtIdUserDG'), elegido = val('#cboUserWin');
    return elegido === SUPER && (!yo || yo === SUPER);
}
const hora = (t) => { const m = (t || '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/); return m ? `${m[1].padStart(2, '0')}:${m[2]}:${m[3] || '00'}` : null; };
const celda = (tr, col) => (tr.querySelector(`td[aria-describedby="TablaGrid_${col}"]`)?.textContent || '').replace(/\u00a0/g, ' ').trim();

/** [{ dia: 'AAAA-MM-DD', asiste, entrada: 'HH:MM:SS', salida }] de los días con entrada de huella */
function leer() {
    const filas = document.querySelectorAll('#TablaGrid tr.jqgrow'), dias = [];
    filas.forEach(tr => {
        const f = celda(tr, 'Fecha').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!f) return;
        const entrada = hora(celda(tr, 'EntradaTarj')); if (!entrada) return;
        let salida = hora(celda(tr, 'SalidaTarj')); if (salida === entrada) salida = null; // misma hora: solo checó una vez
        dias.push({ dia: `${f[3]}-${f[2].padStart(2, '0')}-${f[1].padStart(2, '0')}`, asiste: celda(tr, 'EstatusXDia').slice(0, 2), entrada, salida });
    });
    return dias;
}

let ultimo = '';
function revisar() {
    if (!vivo()) return parar();
    if (!esMia()) return;
    const dias = leer(); if (!dias.length) return;
    const firma = JSON.stringify(dias); if (firma === ultimo) return; ultimo = firma;
    chrome.runtime.sendMessage({ action: 'HUELLAS', agenteId: SUPER, dias }).catch(() => { ultimo = ''; });
}
// La tabla llega después de cargar la página (y cambia si eliges otro mes o persona): se revisa cuando cambia algo y cada 5 segundos
let t = null; const pronto = () => { clearTimeout(t); t = setTimeout(revisar, 800); };
const obs = new MutationObserver(pronto); obs.observe(document.documentElement, { childList: true, subtree: true });
const cada = setInterval(revisar, 5000);
document.addEventListener('change', (e) => { if (e.target?.id === 'cboUserWin') { ultimo = ''; pronto(); } }, true);
function parar() { obs.disconnect(); clearInterval(cada); clearTimeout(t); }
pronto();
})();
