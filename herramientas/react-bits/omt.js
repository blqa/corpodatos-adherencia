// Entrada: qué pieza va en qué página. Se arma con armar.mjs y queda en assets/rb/.
import './omt.css';
import { cada, vivo, oscuro, conFondos, capa, h, texto, render, angosta, color } from './nucleo.js';
import { alLlegar, brillo, chispas, dock, estrella, fiesta, iman, luz, paleta, proximidad, reluce } from './piezas.js';

const $ = (s) => document.querySelector(s), ruta = location.pathname, libre = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 400));
let fila = new Promise((z) => setTimeout(z, /\/(super|operaciones)\//.test(ruta) ? 1200 : 0)); // en el panel, primero los datos y luego el adorno; de uno en uno: preparar varios fondos juntos trababa la página un momento
const conFondo = (f) => { fila = fila.then(() => new Promise((z) => libre(() => { if (!vivo() || !conFondos()) return z(); import('./fondos.js').then(f).catch(() => {}).then(() => setTimeout(z, 180)); }))); };
const en = (p) => ruta.includes(p);

chispas();

// ---------- Entrada y página del asesor ----------
if ($('#login-view')) {
    const L = $('#login-view');
    proximidad($('.en-preg'), { ola: true, radio: 230, g: 200 });
    cada('.en-ir', (b) => { iman(b, 4, 90); estrella(b); });
    conFondo((F) => { if (L.offsetParent !== null) F.seda(L, 'var(--c-ok)', { op: .6, escala: .62 }); });
    cada('#pc .pc-fondo', (e) => conFondo((F) => F.seda(e, 'var(--campo)', { op: .6, escala: .55, clase: 'rb-lejos' })));
    cada('#cel .cel-fondo', (e) => conFondo((F) => F.seda(e, () => color(`var(--c-${document.getElementById('cel')?.dataset.e || 'neutro'}, var(--c-neutro))`, e), { op: .55, escala: .5 })));
    cada('#pc .pc-sec > h2, #pc .pc-sec > header > h2', (e) => proximidad(e));
    cada('#pc .pc-cab', (e) => dock(e, '.pc-ib, .pc-ini'));
    cada('#pc .pc-doc', (b) => { iman(b); brillo(b); });
    luz('#pc .pc-d:not(:disabled), #pc .pc-cal li:not(.pc-cal-d):not(.pc-cal-v), #pc .pc-chico, #pc .pc-sem > div, .pref-row');
}

// ---------- Panel de supervisor y Operaciones ----------
if (en('/super/') || en('/operaciones/')) {
    cada('.pn-tit h1, .pn-sec > header > h2, .pn-sec > h2', (e) => proximidad(e));
    cada('.sidebar-brand b', (e) => reluce(e, { luz: '#a78bfa' }));
    cada('.pn-cab-d', (e) => dock(e, '.pc-ib'));
    cada('.sidebar', (e) => conFondo((F) => F.hilos(e)));
    cada('#fondo.pn-fondo', (e) => conFondo((F) => F.seda(e, 'var(--campo)', { op: .6, escala: .55, clase: 'rb-lejos rb-baja' })));
    cada('.op-campo', (e) => conFondo((F) => F.seda(e, 'var(--campo)', { op: .6, escala: .5, clase: 'rb-lejos rb-baja' })));
    cada('.pn-gris', (e) => conFondo((F) => F.olas(e, { op: .22 })));
    cada('.btn.btn-primary', (b) => { iman(b, 6, 40); });
    luz('.kpi-btn, .lu-p, .co, .pn-dias button, .fi-rels > div > *, .card, .kpi, .agent-card, .sidebar .nav-item:not(.active)');
    // ElectricBorder: rayo alrededor del reloj grande solo cuando alguien ya se pasó
    cada('#urgente', (e) => import('./rayo.js').then((M) => M.rayo(e.parentNode, () => document.documentElement.dataset.e === 'danger')).catch(() => {}));
}

// ---------- Cursos ----------
if (en('/cursos')) {
    cada('.cu-marca b', (e) => reluce(e, { luz: '#a78bfa' }));
    cada('.cu-lado', (e) => conFondo((F) => F.hilos(e)));
    cada('.campo', (e) => { conFondo((F) => F.olas(e)); if (e.dataset.e === 'ok' && e.querySelector('.num')) setTimeout(() => fiesta(e), 350); });
    cada('.campo h2:not(.num)', (e) => proximidad(e, { ola: true }));
    cada('.campo[data-e] .num', (e) => import('./tablero.js').then((M) => M.tablero(e)));
    cada('.sec > h3, .ca h4, .tit, .ex h3', (e) => proximidad(e));
    cada('.bt-1', (b) => { iman(b); estrella(b); });
    cada('.ca-ideas li', (e) => import('./pixeles.js').then((M) => M.pixeles(e)));
    cada('.sec, .aviso, .at, .cuento li, .ejem, .meta li', (e) => alLlegar(e));
    cada('.ex-o .b:not(.m)', (e) => { if (!e.parentNode.querySelector('.m')) setTimeout(() => fiesta(e), 60); });
    luz('.ex-o button:not(:disabled), .meta a, #menu a:not([aria-current]), .ca');
}

// ---------- Manual, examen y resultados OMT 2027 ----------
if (en('/OMT2027')) {
    cada('.hero', (e) => { e.classList.add('rb-hero'); conFondo(() => import('./telcel.js').then((M) => M.degradado(e))); });
    cada('.auth-wrap', (e) => conFondo(() => import('./telcel.js').then((M) => M.degradado(e, true))));
    cada('#inicio > .hero', (e) => import('./cinta.js').then((M) => M.cinta(e, 'Diagnostica ✦ Resuelve ✦ Documenta ✦ ')));
    cada('.titulo:not([id])', (e) => import('./colores.js').then((M) => M.colores(e)));
    cada('.btn-examen, #btn-empezar', (b) => { iman(b); brillo(b, { color: () => b.matches('.btn-examen') ? '#00a9e0' : '#ffffff' }); });
    cada('.auth-card .btn-primary, #btn-empezar', (b) => estrella(b, { color: () => '#ffffff', estela: () => '#7dd3fc' }));
    cada('.paso', (e) => import('./pixeles.js').then((M) => M.pixeles(e, ['#0033a0', '#0077d4', '#00a9e0'])));
    cada('.reglas10 li, .paso', (e) => alLlegar(e, [...e.parentNode.children].indexOf(e)));
    cada('.contenido .caso, .contenido .regla, .contenido .alerta, .contenido .tabla-wrap, .contenido .script', (e) => alLlegar(e));
    luz('.caso, .script, .reglas10 li, .opcion:not(:disabled), .regla, .indice .nav-item, .surface-2', () => oscuro() ? '#7dd3fc' : '#0047c2');
}

// ---------- Documento OMT ----------
if ($('.seccion') && $('.sec-link')) {
    const panel = document.documentElement.classList.contains('pn');
    if (panel) { cada('.sidebar', (e) => conFondo((F) => F.hilos(e))); }
    cada('#lista-scripts h3, #lista-apps h3', (e) => proximidad(e));
    cada('.app-card', (e) => import('./pixeles.js').then((M) => M.pixeles(e)));
    cada('.btn.btn-primary', (b) => { iman(b, 6, 40); brillo(b); });
    luz('.app-card, #lista-scripts > .card, .sec-link:not(.active)');
}

// ---------- Chat ----------
if ($('#app.ct') || en('/chat')) {
    cada('.ct-cargando', (e) => import('./espera.js').then((M) => M.espera(e)));
    luz('.ct-it:not(.activo)');
}
