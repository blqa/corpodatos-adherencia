// =====================================================================
// OPERACIONES: el OMT Control (Excel) para verlo desde cualquier lado. Entran el supervisor y el team leader (assets/cuentas.js); solo la cuenta del supervisor sube datos.
// El Excel sube cada hoja a Firestore (macro modPagina) al terminar la RUTINA DIARIA; aquí solo se lee.
//   operaciones/indice            { mes, meses, hecho }
//   operaciones/2026-12           { j: {mes, nombre, hecho, inicio, hojas} }
//   operaciones/2026-12~ROL       { j: {c: columnas, f: renglones, m: combinadas, e: estilos} }
// =====================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, doc, getDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { esc, esCel, hoja, mq, quieto, vibrar } from "./cel.js?v=20261231t";
import { entrarPanel, SUPERVISOR_ID } from "./cuentas.js?v=20270101tm";
import { oirReparto } from "./corte-reparte.js?v=20270101co"; // además de avisar cómo va, reparte "Mi corte" a los asesores

const app = initializeApp({ apiKey: "AIzaSyBKYconuZXn53Eb4EJFsHj4rYaO0eK6liQ", projectId: "tratocom-d38e7" });
const db = getFirestore(app), auth = getAuth(app);
const SUPERVISOR = '17620@omt.godsplan.site';
const $ = (id) => document.getElementById(id);
const pag = $('op-page');
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Cómo se acomoda cada hoja. Lo que no está aquí sale con las reglas de siempre.
 *  cab: primer renglón del encabezado (lo de arriba son datos sueltos) · fecha: junta fecha y día y se va a hoy
 *  nombre: columna con el nombre de cada renglón, que se repite en las tablas de al lado · final: abre en la última columna con datos
 *  junta: aunque tenga una columna vacía en medio, es una sola tabla
 *  cel: columnas que no salen en teléfono · ordena: por la primera columna · captura: su amarillo claro es para llenar */
const AJUSTES = {
    HOY: { cel: [1, 2] }, ROL: { cab: 1, fecha: true }, ASISTENCIA: { cab: 1, fecha: true }, GUARDIAS: { cab: 4, captura: true }, DESCANSOS: { cab: 4, cel: [1] }, CATALOGO: { cel: [1] },
    CORTE_SEM: { cel: [1, 2] }, CORTE_QNA: { cel: [1, 2] }, ADH_SEM: { cab: 3, nombre: 3, cel: [1, 2] }, HORAS_EXTRA: { cab: 3, cel: [1, 15] },
    METRICAS: { cel: [1, 2] }, RANKING: { ordena: true, cel: [2] }, SVA_ASESOR: { cel: [2] }, IND_DIA: { cab: 3, final: true }, IND_SEM: { junta: true }, ANUAL: { final: true },
    AYUDA: { ver: 'texto' }, BITACORA: { ver: 'lista' }
};
const ICONOS = { Inicio: 'ph-house', Equipo: 'ph-users', 'Cortes y horas': 'ph-scissors', 'Desempeño': 'ph-ranking', Indicadores: 'ph-chart-line-up', SVA: 'ph-tag', Sistema: 'ph-gear-six' };

let QUIEN = null, indice = null, mes = null, M = null, actual = '', guardadas = new Map(), turno = 0, arrancado = false;

// ---------- Entrada ----------
onAuthStateChanged(auth, async (u) => {
    const c = await entrarPanel(u); if (!c) return; QUIEN = c;
    document.body.classList.remove('auth-pending');
    if (arrancado) return; arrancado = true;
    // Cuando el Excel sube algo nuevo, la página se actualiza sola
    onSnapshot(doc(db, 'operaciones', 'indice'), (s) => {
        if (!s.exists()) return aviso('vacio');
        const antes = indice; indice = s.data();
        if (!antes) { mes = masNuevo(); return cargarMes(); }
        if (antes.hecho === indice.hecho) return;
        const estabaEnUltimo = mes === masNuevo(antes); if (estabaEnUltimo) mes = masNuevo();
        cargarMes(true);
    }, (e) => aviso(e && e.code === 'permission-denied' ? 'regla' : 'red'));
});
window.cerrarSesionSuper = async () => { await signOut(auth); location.replace('../index.html'); };

const masNuevo = (x = indice) => [...(x.meses || [x.mes])].sort().pop();
async function leer(clave) {
    if (guardadas.has(clave)) return guardadas.get(clave);
    const s = await getDoc(doc(db, 'operaciones', clave)); const x = s.exists() ? JSON.parse(s.data().j) : null;
    guardadas.set(clave, x); return x;
}
async function cargarMes(nuevo) {
    const t = ++turno; guardadas = new Map();
    try { const x = await leer(mes); if (t !== turno) return; if (!x) return aviso('vacio'); M = x; } catch (e) { return aviso(e.code === 'permission-denied' ? 'regla' : 'red'); }
    const mm = [...new Set(indice.meses || [mes])].sort().reverse(); $('op-mes').hidden = mm.length < 2;
    $('op-mes-s').innerHTML = mm.map(k => `<option value="${k}" ${k === mes ? 'selected' : ''}>${esc(nombreMes(k))}</option>`).join('');
    pintarSub(); pintarMenu(); await ir(claveDe(location.hash), { mismo: nuevo });
    if (nuevo) decir('Se actualizó con lo que subió el Excel');
}
$('op-mes-s').addEventListener('change', (e) => { mes = e.target.value; cargarMes(); });

// ---------- Textos de arriba ----------
const nombreMes = (k) => { const t = new Date(k + '-15T12:00:00').toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }).replace(' de ', ' '); return t[0].toUpperCase() + t.slice(1); };
const dia = (iso, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(iso + 'T12:00:00').toLocaleDateString('es-MX', o).replace(/\./g, '').replace(',', '').replace(/ de /g, ' ');
function pintarSub() {
    const [f, h] = M.hecho.split('T'), d = Math.round((new Date(new Date().toLocaleDateString('en-CA') + 'T12:00:00') - new Date(f + 'T12:00:00')) / 864e5);
    const varios = !$('op-mes').hidden; // con el selector a la vista ya no hace falta repetir el mes
    $('op-sub').textContent = `${varios ? 'Actualizado' : `${M.nombre || nombreMes(mes)}, actualizado`} ${d <= 0 ? 'hoy' : d === 1 ? 'ayer' : 'el ' + dia(f, { day: 'numeric', month: 'short' })} a las ${h.slice(0, 5).replace(/^0/, '')}`;
}
let apagar = 0;
function decir(m, mal) { const e = $('toast'); e.className = `toast ${mal ? 'toast-error' : ''} fade-in`; e.firstElementChild.className = `ph-fill ${mal ? 'ph-warning-circle' : 'ph-check-circle'}`; e.lastElementChild.textContent = m; clearTimeout(apagar); apagar = setTimeout(() => e.classList.add('hidden'), 4000); }

// ---------- Menú de hojas ----------
const INICIO = ['INICIO', 'Inicio', 'Inicio', 0, 0, 0];
const hojas = () => [INICIO, ...(M ? M.hojas : [])];
const grupos = () => { const g = new Map(); hojas().forEach(h => g.has(h[2]) ? g.get(h[2]).push(h) : g.set(h[2], [h])); return g; };
const claveDe = (hash) => { const k = decodeURIComponent((hash || '').slice(1)).toUpperCase(); return hojas().some(h => h[0] === k) ? k : 'INICIO'; };
const ultima = {}; // la última hoja abierta de cada grupo
function pintarMenu() {
    const h = hojas().find(x => x[0] === actual) || INICIO, g = grupos(); ultima[h[2]] = h[0];
    $('op-tabs').hidden = $('op-elige').hidden = false;
    $('op-grupos').innerHTML = [...g].map(([n, l]) => `<a href="#${esc(l.some(x => x[0] === ultima[n]) ? ultima[n] : l[0][0])}" ${n === h[2] ? 'aria-current="true"' : ''}>${esc(n)}</a>`).join('');
    const l = g.get(h[2]); $('op-hojas').hidden = l.length < 2;
    $('op-hojas').innerHTML = l.map(x => `<a href="#${esc(x[0])}" ${x[0] === h[0] ? 'aria-current="page"' : ''}>${esc(x[1])}</a>`).join('');
    const b = $('op-elige'); b.querySelector('b').textContent = h[1]; b.querySelector('small').textContent = h[0] === 'INICIO' ? `y ${M.hojas.length} hojas más` : h[2];
}
$('op-elige').addEventListener('click', () => {
    vibrar();
    const s = hoja({ titulo: 'Hojas del documento', clase: 'op-lista', html: [...grupos()].map(([n, l]) => `<section><h3><i class="ph-bold ${ICONOS[n] || 'ph-table'}"></i>${esc(n)}</h3><div>${l.map(x => `<a href="#${esc(x[0])}" ${x[0] === actual ? 'aria-current="page"' : ''}>${esc(x[1])}</a>`).join('')}</div></section>`).join('') });
    s.cuerpo.addEventListener('click', (e) => { if (e.target.closest('a')) { vibrar(); s.cerrar(); } });
    const a = s.cuerpo.querySelector('[aria-current]'); if (a) a.scrollIntoView({ block: 'center' });
});
addEventListener('hashchange', () => { if (M) ir(claveDe(location.hash)); });

// ---------- Abrir una hoja ----------
async function ir(k, { mismo } = {}) {
    const t = ++turno, antes = mismo && k === actual ? [pag.scrollLeft, pag.scrollTop, scrollY] : null; actual = k;
    pintarMenu(); const h = hojas().find(x => x[0] === k), raiz = document.documentElement;
    document.title = `${h[1] === 'Inicio' ? 'Operaciones' : h[1]} · Adherencia`;
    if (k === 'INICIO') { raiz.classList.remove('op-h'); pintarInicio(M.inicio); }
    else {
        const gira = setTimeout(() => { if (t === turno) pag.innerHTML = '<div class="op-espera"><span class="spinner-lg"></span></div>'; }, 220);
        let s; try { s = await leer(`${mes}~${k}`); } catch (e) { clearTimeout(gira); if (t === turno) aviso('red'); return; }
        clearTimeout(gira); if (t !== turno) return; raiz.classList.add('op-h'); delete raiz.dataset.e;
        if (s) pintarHoja(h, s, !antes); else pag.innerHTML = `<div class="op-cab"><h2>${esc(h[1])}</h2><p class="pn-nota">Esta hoja no se subió en ${esc(nombreMes(mes).toLowerCase())}.</p></div>`;
    }
    if (antes) { pag.scrollTo(antes[0], antes[1]); scrollTo(0, antes[2]); return; }
    if (k === 'INICIO' || !pag.dataset.fue) { pag.scrollTo(0, 0); scrollTo(0, 0); }
}

// =====================================================================
// INICIO
// =====================================================================
const unidad = (t) => esc(t).replace(/^([$]?[\d,.]+)\s*(%|s)$/, '$1<small>$2</small>');
function pintarInicio(x) {
    const kpi = x.k.map(([n, v, m]) => ({ n, v, m: v ? m : 'Sin datos', e: /fuera/i.test(m) ? 'mal' : /cumple/i.test(m) ? 'bien' : '' })), malos = kpi.filter(k => k.e === 'mal').length;
    // El color de arriba dice cuántos indicadores están fuera de su meta: ninguno verde, hasta dos amarillo, más rojo
    document.documentElement.dataset.e = !kpi.some(k => k.e) ? 'neutro' : malos === 0 ? 'ok' : malos < 3 ? 'warn' : 'danger';
    const viejo = mes !== masNuevo(); // de un mes que ya se cerró no salen los pendientes ni los reportes: eran de ese día
    const hay = new Set(M.hojas.map(h => h[0])), dias = x.dias.filter(d => d[1] || d[2]), rk = dias.length ? [...x.rk].sort((a, b) => a[0] - b[0]) : [];
    const datos = viejo ? '' : x.aviso.split('·').map(t => t.trim()).filter(t => t && !/ctrl/i.test(t)).map(t => t[0].toUpperCase() + t.slice(1)).join('. ');
    pag.innerHTML = `<div class="op-ini">
        <section class="pn-campo op-campo" aria-label="Indicadores del mes">
            ${datos ? `<p class="op-dato">${esc(datos)}.</p>` : ''}
            <dl class="op-kpis">${kpi.map(k => `<div class="op-k" data-e="${k.e}"><dt>${esc(k.n)}</dt><dd${k.v.length > 7 ? ' class="op-ancho"' : ''}>${unidad(k.v) || '–'}</dd><dd class="op-m">${k.e ? `<i class="ph-fill ${k.e === 'mal' ? 'ph-warning' : 'ph-check-circle'}"></i>` : ''}${esc(k.m.replace(' · ', ', '))}</dd></div>`).join('')}</dl>
        </section>
        <div class="pn-abajo">
            ${viejo ? '' : `<section class="pn-sec op-pend"><header><h2>${x.pen.length ? 'Pendientes' : 'Nada pendiente'}</h2>${x.pen.length ? `<b class="op-n">${x.pen.length}</b>` : ''}</header>
                ${x.pen.length ? `<ul>${x.pen.map(([t, h, c]) => { const mal = /^C/i.test(c), i = `<i class="rg-k rg-k-${mal ? 'mal' : 'aviso'}"></i><span>${mal ? '<span class="sr-only">Urgente: </span>' : ''}${esc(t)}</span>`; return `<li>${hay.has(h) ? `<a href="#${h}">${i}<i class="ph-bold ph-arrow-right"></i></a>` : `<p>${i}</p>`}</li>`; }).join('')}</ul>` : '<p class="pn-nota">El Excel no encontró nada por arreglar.</p>'}</section>`}
            ${dias.length ? grafica(x.dias, x.meta, hay.has('IND_DIA')) : ''}
            <div class="op-dos">
                ${rk.length ? `<section class="pn-sec"><header><h2>Ranking del mes</h2>${hay.has('RANKING') ? '<a class="pn-bt" href="#RANKING">Ver detalle</a>' : ''}</header>
                    <ol class="op-rk">${rk.map(([l, n, p, s]) => `<li><b>${l}</b><span>${esc(n)}${/^s/i.test(s) ? '<small>Con sanción</small>' : ''}</span><i><s style="width:${Math.max(0, Math.min(100, p || 0))}%"></s></i><em>${(p || 0).toFixed(1)}</em></li>`).join('')}</ol>
                    <p class="pn-nota">Puntos de 100.</p></section>` : ''}
                ${viejo ? '' : `<section class="pn-sec"><header><h2>Reportes</h2></header>
                    <ul class="op-rep">${x.rep.filter(r => r[0]).map(([n, u, e, a, b]) => { const bien = /al día/i.test(e), nada = /^\d+ este mes/i.test(e); return `<li data-e="${bien ? 'bien' : 'mal'}"><i class="ph-fill ${bien ? 'ph-check-circle' : 'ph-warning-circle'}"></i><span>${esc(n)}<small>${u ? `Hasta el ${dia(u)}` : 'Sin datos'}${!bien && !nada && a && b ? `. Pide ${a === b ? 'el' : `del ${dia(a, { day: 'numeric', month: 'short' })} al`} ${dia(b, { day: 'numeric', month: 'short' })}` : ''}</small></span><b>${esc(e)}</b></li>`; }).join('')}</ul></section>`}
            </div>
        </div></div>`;
    const g = pag.querySelector('.op-graf'); if (g) moverGrafica(g, x.dias);
}

/** Dos gráficas con los mismos días abajo: llamadas (contestadas y abandonadas) y nivel de servicio contra su meta */
function grafica(dias, meta, liga) {
    const tot = dias.map(d => (d[1] || 0) + (d[2] || 0)), top = Math.max(...tot, 1), paso = [10, 20, 25, 50, 100, 200, 250, 500, 1000].find(p => top / p <= 5) || 2000, max = Math.ceil(top / paso) * paso;
    const con = dias.filter(d => d[1] || d[2]), iMax = tot.indexOf(top), ns = con.filter(d => d[3]), peor = ns.reduce((a, d) => !a || d[3] < a[3] ? d : a, null), bajo = meta ? ns.filter(d => d[3] < meta).length : 0;
    const lineas = []; for (let v = 0; v <= max; v += paso) lineas.push(v);
    const pc = (v) => `${Math.round(v * 100)}%`;
    return `<section class="pn-sec"><header><h2>Día por día</h2>${liga ? '<a class="pn-bt" href="#IND_DIA">Ver la tabla</a>' : ''}</header>
        <div class="op-graf" style="--n:${dias.length}">
            <div class="op-gt"><h3>Llamadas</h3><p><span><i class="op-c1"></i>Contestadas</span><span><i class="op-c2"></i>Abandonadas</span></p></div>
            <div class="op-plano op-alto" role="img" aria-label="Llamadas por día. El día con más llamadas fue el ${dias[iMax][0]}, con ${top}.">
                ${lineas.map(v => `<span class="op-l" style="bottom:${v / max * 100}%"><b>${v}</b></span>`).join('')}
                <div class="op-dias">${dias.map((d, i) => `<div data-i="${i}">${i === iMax ? `<b class="op-et" style="bottom:${tot[i] / max * 100}%">${top}</b>` : ''}${d[2] ? `<i class="op-c2" style="height:${d[2] / max * 100}%"></i>` : ''}${d[1] ? `<i class="op-c1" style="height:${d[1] / max * 100}%"></i>` : ''}</div>`).join('')}</div>
            </div>
            <div class="op-gt"><h3>Nivel de servicio</h3><p>${meta ? `<span><i class="op-c1"></i>En meta</span><span><i class="op-c2"></i>Abajo de ${pc(meta)}${bajo ? `: ${bajo} ${bajo === 1 ? 'día' : 'días'}` : ''}</span>` : ''}${peor ? `<span>El más bajo, ${pc(peor[3])} el día ${peor[0]}</span>` : ''}</p></div>
            <div class="op-plano op-bajo" role="img" aria-label="Nivel de servicio por día. ${peor ? `El más bajo fue el ${peor[0]}, con ${pc(peor[3])}.` : ''}">
                ${(meta ? [0, 1] : [0, .5, 1]).map(v => `<span class="op-l" style="bottom:${v * 100}%"><b>${v * 100}%</b></span>`).join('')}
                <div class="op-dias">${dias.map((d, i) => `<div data-i="${i}">${d[3] ? `<i class="${meta && d[3] < meta ? 'op-c2' : 'op-c1'}" style="height:${Math.min(1, d[3]) * 100}%"></i>` : ''}</div>`).join('')}</div>
                ${meta ? `<span class="op-meta" style="bottom:${meta * 100}%"><b>${pc(meta)}</b></span>` : ''}
            </div>
            <div class="op-eje">${dias.map((d, i) => `<span ${d[0] === 1 || d[0] % 5 === 0 ? 'class="op-si"' : ''} data-i="${i}">${d[0]}</span>`).join('')}</div>
            <div class="op-tip" hidden></div>
        </div></section>`;
}
function moverGrafica(g, dias) {
    const tip = g.querySelector('.op-tip'); let ult = -1;
    const poner = (i) => {
        if (i === ult) return; ult = i; g.querySelectorAll('.op-on').forEach(e => e.classList.remove('op-on')); const d = dias[i];
        if (i < 0 || !d || !(d[1] || d[2])) { tip.hidden = true; return; }
        g.querySelectorAll(`[data-i="${i}"]`).forEach(e => e.classList.add('op-on'));
        tip.innerHTML = `<small>${esc(dia(`${mes}-${String(d[0]).padStart(2, '0')}`, { weekday: 'long', day: 'numeric' }))}</small><p><b>${d[1] || 0}</b> contestadas</p><p><b>${d[2] || 0}</b> abandonadas</p>${d[3] ? `<p><b>${(d[3] * 100).toFixed(1)}%</b> nivel de servicio</p>` : ''}`; tip.hidden = false;
        const c = g.querySelector(`.op-dias [data-i="${i}"]`).getBoundingClientRect(), r = g.getBoundingClientRect(), w = tip.offsetWidth, x = c.left + c.width / 2 - r.left;
        tip.style.left = `${Math.max(0, Math.min(r.width - w, x + (x + w + 18 > r.width ? -w - 12 : 12)))}px`;
    };
    const deEv = (e) => { const a = g.querySelector('.op-dias').getBoundingClientRect(); return e.clientX < a.left || e.clientX > a.right ? -1 : Math.min(dias.length - 1, Math.floor((e.clientX - a.left) / a.width * dias.length)); };
    g.addEventListener('pointermove', (e) => poner(deEv(e))); g.addEventListener('pointerdown', (e) => poner(deEv(e)));
    g.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') poner(-1); });
}

// =====================================================================
// UNA HOJA
// =====================================================================
const gris = (h) => { const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); return Math.max(r, g, b) - Math.min(r, g, b) < 14 ? r : -1; };
function pintarHoja(h, s, ajustar) {
    const [k, nombre, , enc, fija] = h, aj = AJUSTES[k] || {}, est = s.e.map(x => { const [b, f, n, a, z] = x.split('|').map((v, i) => i < 2 && !/^[0-9a-f]{6}$/i.test(v) ? '' : v), llenar = b === 'FFF59D' || (aj.captura && b === 'FFF2CC'); return { b: llenar ? '' : b, f: llenar || /^0000[C-F]/.test(f) ? '' : f, n: !!n, a, z: +z || 10 }; });
    const filas = s.f.map(([r, cs, fecha]) => { const o = new Map(); cs.forEach(([c, t, e]) => { const x = est[e]; if (t && !x.b && x.f === 'FFFFFF') { if (r > enc) return; o.set(c, { t, e: { ...x, f: '' } }); return; } o.set(c, { t, e: x }); }); return { r, o, fecha }; });
    const cab = aj.cab ?? enc, tx = (f, c) => f.o.get(c)?.t || '';
    const { pares, notas } = sueltos(filas.filter(f => f.r < cab || (aj.ver && f.r <= enc)));
    let cuerpo = '', cuantos = 0;
    if (aj.ver === 'texto') cuerpo = `<div class="op-texto">${filas.map(f => [...f.o.values()].find(x => x.t)).filter(x => x && x.e.z < 15).map(x => x.e.n ? `<h3>${esc(x.t)}</h3>` : `<p>${esc(x.t)}</p>`).join('')}</div>`;
    else if (aj.ver === 'lista') { const l = filas.filter(f => f.r > enc && f.o.size).reverse(); cuerpo = `<div class="op-bit">${l.map(f => `<article><header><h3>${esc(tx(f, 2))}</h3><time>${esc(tx(f, 1))}</time></header>${esc(tx(f, 3)).split('\n').map(t => `<p ${/ojo:|error|no pude/i.test(t) ? 'class="op-ojo"' : ''}>${t}</p>`).join('')}</article>`).join('')}</div>`; }
    else { const b = tablas({ filas: filas.filter(f => f.r >= cab), cols: s.c.map(([c, w]) => ({ c, w })), comb: s.m, enc, fija, aj }); cuerpo = `<div class="op-bs">${b.html}</div>`; cuantos = aj.fecha || b.partes > 1 ? 0 : b.cuantos; }
    pag.innerHTML = `<div class="op-cab"><h2>${esc(nombre)}</h2>${cuantos > 30 ? '<label class="field op-busca"><i class="ph-bold ph-magnifying-glass"></i><input type="search" class="input" placeholder="Buscar en la hoja" aria-label="Buscar en la hoja"></label>' : ''}
        ${pares.length ? `<dl class="op-pares">${pares.map(p => `<div><dt>${esc(p.l)}</dt><dd>${esc(p.v.join(p.v.length === 2 && p.v.every(x => /^\d+\/\d+\/\d+$/.test(x)) ? ' al ' : ', '))}</dd></div>`).join('')}</dl>` : ''}${notas.filter(n => !/celdas amarillas/i.test(n)).map(n => `<p class="pn-nota">${esc(n)}</p>`).join('')}${k === 'CORTE_SEM' || k === 'CORTE_QNA' ? '<div id="op-reparto" class="pn-nota"></div>' : ''}</div>${cuerpo}`;
    pintarReparto();
    const q = pag.querySelector('.op-busca input'); if (q) q.addEventListener('input', () => { const v = norm(q.value).split(/\s+/).filter(Boolean); pag.querySelectorAll('tbody tr').forEach(r => { r.hidden = !!v.length && (r.classList.contains('op-sep') || !v.every(p => norm(r.textContent).includes(p))); }); });
    // Se abre donde importa: en el día de hoy o en la última columna con datos
    delete pag.dataset.fue; if (!ajustar) return; pag.scrollTo(0, 0); scrollTo(0, 0);
    const hoy = pag.querySelector('tr.op-hoy'); if (hoy) { const alto = hoy.closest('table').tHead?.offsetHeight || 0, y = hoy.offsetTop + hoy.closest('table').offsetTop; if (y + hoy.offsetHeight > pag.clientHeight - 90) { pag.scrollTop = y - alto - hoy.offsetHeight * 3; pag.dataset.fue = 1; } }
    const fin = pag.querySelector('th[data-fin]'); if (fin && fin.offsetLeft + fin.offsetWidth > pag.clientWidth) { pag.scrollLeft = fin.offsetLeft + fin.offsetWidth * 1.4 - pag.clientWidth; pag.dataset.fue = 1; }
}

// ---------- En los cortes: hasta qué día ven el suyo los asesores en su página ----------
let reparto = null; oirReparto(x => { reparto = x; pintarReparto(); });
function pintarReparto() {
    const el = $('op-reparto'); if (!el || !reparto) return; const { e, hasta, avisos } = reparto;
    const t = { listo: `Tus asesores ya ven su corte en su página, con datos hasta el ${hasta ? new Date(hasta + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '') : ''}.`,
        reglas: 'Tus asesores todavía no ven su corte: falta publicar las reglas nuevas en Firebase.', sin: 'No pude sacar el corte de tus asesores con lo que subió el Excel.', error: 'No pude pasarles el corte a tus asesores. Revisa tu internet y vuelve a abrir esta página.' }[e];
    el.innerHTML = (t ? `<p>${esc(t)}</p>` : '') + avisos.map(a => `<p>${esc(a)}</p>`).join('');
}

/** Lo que está arriba de la tabla: los datos con su etiqueta y las notas. Lo que solo sirve para capturar en Excel no sale. */
function sueltos(filas) {
    const pares = [], notas = [];
    filas.forEach(f => {
        if (f.r === 1) return; let u = null;
        [...f.o].sort((a, b) => a[0] - b[0]).forEach(([, x]) => {
            const t = x.t.trim(), valor = t.length <= 30 && (/^[\d$-]/.test(t) || /\d\/\d/.test(t)); if (!t) return;
            if (/^(vacío|vacio|escribe|cualquier día|deja )/i.test(t) && t.length < 90) { u = null; return; }
            if (t.length > 56) { notas.push(t); u = null; return; }
            if (u && !u.v.length && (valor || !x.e.n)) return u.v.push(t);
            if (u && u.v.length && valor && !x.e.n) return u.v.push(t);
            if (valor && !u) return pares.push({ l: '', v: [t] });
            u = { l: t.replace(/\s*\((vacío|cualquier|opcional)[^)]*\)/i, ''), v: [] }; pares.push(u);
        });
    });
    return { pares: pares.filter(p => p.v.length), notas };
}

function tablas({ filas, cols, comb, enc, fija, aj }) {
    const t = (f, c) => f.o.get(c)?.t || '';
    const con = (c) => filas.some(f => t(f, c)); let g = null, ant = 0; const B = [];
    cols.forEach(({ c }) => { if (!aj.junta && (!con(c) || (ant && c > ant + 1))) g = null; ant = c; if (!con(c)) return; if (!g) B.push(g = []); g.push(c); });
    // En las que van por día, la fecha y el día son una sola columna
    if (aj.fecha && B[0] && B[0][1] === 2) B[0].splice(1, 1);
    const HOY = new Date().toLocaleDateString('en-CA'); let cuantos = 0;
    const html = B.map((bc, bi) => {
        const nom = bi && aj.nombre ? aj.nombre : 0, textos = (f) => bc.filter(c => t(f, c)), solo = (f) => { const l = textos(f); return l.length === 1 ? f.o.get(l[0]) : null; }, titulos = [], notas = [];
        let F = filas.filter(f => f.r > enc || textos(f).length); const cabezas = F.filter(f => f.r <= enc);
        F = F.filter(f => {
            const x = solo(f), l = textos(f); if (l.length && /\(apoyo\)/i.test(t(f, nom || l[0]))) return false; if (!x) return true;
            if (f.r < enc && f !== cabezas[cabezas.length - 1]) { titulos.push(x.t); return false; }
            if (nom || f.r <= enc) return true; // en las tablas de al lado cada renglón es de alguien: no se quita ninguno
            if (!x.e.n && !x.e.b && x.t.length > 24) { notas.push(x.t); return false; }
            return !(bc.length > 2 && l[0] === bc[0] && /^\d{1,2}$/.test(x.t)); // lugares sin nadie: solo traen su número
        });
        const tiene = (f) => textos(f).length > 0 || (nom && !!t(f, nom)), cinta = cabezas.length ? (f => (f.o.get(textos(f)[0]) || { e: {} }).e.b)(cabezas[cabezas.length - 1]) : ''; while (F.length && !tiene(F[F.length - 1])) F.pop(); while (F.length && !tiene(F[0])) F.shift();
        const R = F.filter((f, i) => tiene(f) || (F[i - 1] && tiene(F[i - 1]) && F[i - 1].r > enc)), ya = new Set(), renglones = R.map(f => f.r), jun = comb.filter(m => bc.includes(m[1]));
        if (aj.ordena) { const c = R.filter(f => f.r > enc && /^\d+$/.test(t(f, bc[0]))), k = R.indexOf(c[0]); c.sort((a, b) => t(a, bc[0]) - t(b, bc[0])).forEach((f, i) => { R[k + i] = f; }); }
        const clase = (c) => [c === fija && !bi ? 'op-fj' : '', (aj.cel || []).includes(c) ? 'op-nocel' : ''].filter(Boolean).join(' ');
        const celda = (f, c, tag, extra = '') => {
            const m = jun.find(m => f.r >= m[0] && f.r <= m[2] && c >= m[1] && c <= m[3]); let sp = '';
            if (m) { if (ya.has(`${f.r}:${c}`)) return ''; const cs = bc.filter(x => x >= c && x <= m[3]).length, rs = renglones.filter(r => r >= f.r && r <= m[2]).length; for (const r of renglones.filter(r => r >= f.r && r <= m[2])) bc.filter(x => x >= c && x <= m[3]).forEach(x => ya.add(`${r}:${x}`)); sp = `${cs > 1 ? ` colspan="${cs}"` : ''}${rs > 1 ? ` rowspan="${rs}"` : ''}`; }
            const x = f.o.get(c); return armar(aj.fecha && x ? { ...x, e: { ...x.e, a: 'c' } } : x, tag, sp + extra, clase(c));
        };
        const fecha = (f) => armar({ t: f.fecha ? dia(f.fecha, { weekday: 'short', day: 'numeric' }) : t(f, 1), e: { ...(f.o.get(1) || { e: {} }).e, a: '', n: true } }, 'td', '', 'op-fj op-fe');
        const esHoy = (f) => aj.fecha && f.fecha === HOY;
        let ult = 0; if (aj.final) R.forEach(f => { if (f.r > enc) bc.slice(0, -1).forEach(c => { if (c > ult && t(f, c) && !/^0?$|^-$/.test(t(f, c))) ult = c; }); });
        const cabeza = R.filter(f => f.r <= enc).map(f => `<tr data-r="${f.r}">${nom ? armar(filas.find(x => x.r === f.r)?.o.get(nom), 'th', '', 'op-fj') : ''}${bc.map(c => aj.fecha && c === 1 && !bi ? armar(f.o.get(1), 'th', '', 'op-fj') : celda(f, c, 'th', c === ult && f.r === enc ? ' data-fin' : '')).join('')}</tr>`).join('');
        const cuerpo = R.filter(f => f.r > enc).map(f => {
            if (!tiene(f)) return `<tr class="op-sep"><td colspan="${bc.length + (nom ? 1 : 0)}"></td></tr>`; cuantos++;
            const llenas = bc.filter(c => t(f, c)); if (!nom && llenas.length === 1 && llenas[0] === bc[0] && bc.length > 2) { const x = f.o.get(bc[0]); if (x.e.b ? x.e.b === cinta : x.e.n && x.t.length > 40) return `<tr class="op-gr" data-r="${f.r}">${armar({ t: x.t, e: { ...x.e, a: '' } }, 'td', ` colspan="${bc.length}"`, 'op-fj')}</tr>`; }
            return `<tr data-r="${f.r}"${esHoy(f) ? ' class="op-hoy"' : ''}>${nom ? armar(f.o.get(nom), 'td', '', 'op-fj') : ''}${bc.map(c => aj.fecha && c === 1 && !bi ? fecha(f) : celda(f, c, 'td')).join('')}</tr>`;
        }).join('');
        return `<div class="op-b">${titulos.map(x => `<h3>${esc(x)}</h3>`).join('')}${R.length ? `<table class="op-t">${cabeza ? `<thead>${cabeza}</thead>` : ''}<tbody>${cuerpo}</tbody></table>` : ''}${R.some(f => f.r > enc) ? '' : '<p class="pn-nota">Sin registros.</p>'}${notas.map(x => `<p class="pn-nota">${esc(x)}</p>`).join('')}</div>`;
    }).join('');
    return { html, cuantos, partes: B.length };
}
function armar(x, tag, extra, clase) {
    if (!x) return `<${tag}${extra}${clase ? ` class="${clase}"` : ''}></${tag}>`;
    const { t, e } = x, c = clase ? [clase] : []; let st = '';
    if (e.b) { c.push('op-f'); st = `--b:#${e.b};--c:#${e.f && e.f !== e.b ? e.f : '000'}`; }
    else if (t && e.f) { const g = gris(e.f); if (g > 48) c.push('op-g'); else if (g < 0) { c.push('op-c'); st = `--c:#${e.f}`; } }
    if (t) { if (e.n) c.push('op-neg'); if (e.a) c.push(e.a === 'c' ? 'op-ce' : 'op-r'); if (t.length > 44 || t.includes('\n')) c.push('op-larga'); if (e.z >= 14) c.push('op-gde'); }
    return `<${tag}${extra}${c.length ? ` class="${c.join(' ')}"` : ''}${st ? ` style="${st}"` : ''}>${esc(t)}</${tag}>`;
}

// =====================================================================
// CUANDO NO HAY NADA QUE MOSTRAR
// =====================================================================
const REGLA = `    match /operaciones/{documento} {
      allow read, write: if request.auth != null
        && request.auth.token.email == '${SUPERVISOR}';
    }`;
function aviso(que) {
    document.documentElement.classList.remove('op-h'); delete document.documentElement.dataset.e; $('op-tabs').hidden = $('op-elige').hidden = true;
    const boton = '<button type="button" class="btn btn-primary btn-lg" data-otra><i class="ph-bold ph-arrow-clockwise"></i>Revisar otra vez</button>';
    const jefe = QUIEN?.id === SUPERVISOR_ID;
    pag.innerHTML = `<div class="op-aviso">${!jefe && que !== 'red' ? (que === 'regla' ? `<h2>Todavía no se abre</h2><p>Falta publicar tu permiso en Firebase. Avísale a Luis.</p>${boton}` : `<h2>Todavía no hay nada aquí</h2><p>Aparece cuando Luis sube el OMT Control desde Excel.</p>${boton}`)
        : que === 'regla' ? `<h2>Falta un permiso en Firebase</h2>
            <p>Esta página guarda datos de tu campaña, así que Firebase no la abre hasta que tú lo digas. Se hace una sola vez:</p>
            <ol><li><a href="https://console.firebase.google.com/project/tratocom-d38e7/firestore/rules" target="_blank" rel="noopener">Abre las reglas de Firestore</a>.</li>
            <li>Busca la línea <code>match /databases/{database}/documents {</code> y pega esto justo debajo, sin borrar nada:<pre>${esc(REGLA.replace(/^ {4}/gm, ''))}</pre><button type="button" class="pn-bt" data-copia><i class="ph-bold ph-copy"></i>Copiar</button></li>
            <li>Pulsa <b>Publicar</b>.</li></ol>${boton}`
        : que === 'vacio' ? `<h2>Todavía no hay nada aquí</h2><p>Abre OMT Control en Excel y pulsa <b>Subir a la página</b>, en INICIO. La primera vez te pide tu contraseña de supervisor.</p><p>Después se actualiza sola cada que termina la RUTINA DIARIA.</p>${boton}`
        : `<h2>No se pudo abrir</h2><p>Revisa tu internet y vuelve a intentar.</p>${boton}`}</div>`;
    pag.querySelector('[data-otra]').addEventListener('click', () => location.reload());
    const c = pag.querySelector('[data-copia]'); if (c) c.addEventListener('click', async () => { try { await navigator.clipboard.writeText(REGLA); decir('Copiado'); } catch (e) { decir('No se pudo copiar. Selecciónalo y cópialo a mano.', true); } });
}
mq.addEventListener('change', () => { if (M && actual === 'INICIO') pintarInicio(M.inicio); });
