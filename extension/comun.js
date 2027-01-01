// ARCHIVO GENERADO por herramientas/extension.mjs con lo que ya usa la página (assets/). No se edita a mano.
globalThis.OMT = (() => {
// ---------- assets/panel-vivo.js: horas y tiempos con segundos ----------
const pad = (n) => String(n).padStart(2, '0');
// Todo lo que se midió o se calcula de lo medido va con segundos, sin redondear: crono(), hms() y durS().
// hhmm() es solo para lo que se programa en horas y minutos: turnos, comidas, límites y las horas de los ejes.
/** Cuánto duró: 0:12:34 */
const crono = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
/** A qué hora pasó: 08:16:05 */
const hms = (ms) => `${hhmm(ms)}:${pad(new Date(ms).getSeconds())}`;
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/** Con letra, para las frases: 1 h 05 min 09 s · 4 min 05 s · 45 s */
const durS = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60; return s < 60 ? `${r} s` : `${h ? `${h} h ${pad(m)}` : m} min ${pad(r)} s`; };
/** El segundo que marca el reloj: con él, lo que falta y la hora que se ve siempre cuadran */
const enPunto = (ms) => Math.floor(ms / 1000) * 1000;
/** Cuánto lleva algo que sigue corriendo: la hora que marca el reloj menos la hora en que empezó, tal como se ven */
const lleva = (ini, ahora = Date.now()) => Math.max(0, (enPunto(ahora) - enPunto(ini)) / 1000);

// ---------- assets/horarios.js ----------
const horarios = (() => {
// =====================================================================
// Horarios del día: entrada, comida y salida de todos los que trabajan
//  - Los turnos salen de la pestaña ROL (documento hoja/rol). Si una fecha no viene, del horario de Personal.
//  - La hora de comida sale del catálogo (ID, Nombre, Entrada, Salida, Descanso, Comida), que llega en el
//    mismo documento hoja/rol, debajo del rol. Si un día la mueves en el panel, esa excepción se guarda
//    en config/comidas y manda solo ese día.
//  - Quien cubre un turno que no es el suyo toma la comida de la persona a la que cubre.
// Lo usan super/dash.html (editable) e index.html (solo lectura).
// =====================================================================
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const pad = (n) => String(n).padStart(2, '0');
const aMin = (hm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); return m ? +m[1] * 60 + +m[2] : null; };
const deMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const isoDe = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// ---------- Leer el ROL ----------
let ROL = {}, NOMBRES = {};
/** "9 A 17", "GUARDIA 7 A 15", "ENTRA 9:00", "DESCANSO", "VACACIONES"… */
function leerCelda(v) {
    const t = String(v || '').toUpperCase().trim(); if (!t) return null;
    const guardia = t.includes('GUARDIA');
    let m = /(\d{1,2})(?::(\d{2}))?\s*(?:A|-|–)\s*(\d{1,2})(?::(\d{2}))?/.exec(t);
    if (m) { const ini = +m[1] * 60 + +(m[2] || 0); let fin = +m[3] * 60 + +(m[4] || 0); if (fin <= ini) fin += 720; return { ini, fin, guardia }; }
    m = /ENTRA\s*(\d{1,2})(?::(\d{2}))?/.exec(t);
    if (m) { const ini = +m[1] * 60 + +(m[2] || 0); return { ini, fin: ini + 480, guardia, aprox: true }; } // el ROL solo dice a qué hora entra: jornada de 8 h
    return { libre: t.charAt(0) + t.slice(1).toLowerCase() };
}
const plano = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** "9:00", "09:00:00", "3:00 p. m." → minutos */
function leerHora(v) {
    const m = /(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap])?/.exec(plano(v)); if (!m) return null;
    let h = +m[1]; if (m[3] === 'p' && h < 12) h += 12; if (m[3] === 'a' && h === 12) h = 0;
    return h < 24 ? h * 60 + +(m[2] || 0) : null;
}
/** "15:00 a 15:45" → [900, 945] (acepta "a", "-" o "–"; sin final → [900, null]) */
function leerRango(v) {
    const p = plano(v).split(/\s+a\s+|\s*[-–]\s*/), ini = leerHora(p[0]); if (ini === null) return null;
    let fin = p[1] ? leerHora(p[1]) : null; if (fin !== null && fin <= ini) fin += 720;
    return [ini, fin !== null && fin - ini <= 180 ? fin : null];
}
/** ¿Esta fila es el encabezado del catálogo? El orden de las columnas no importa. */
const esCatalogo = (f) => { const c = f.map(plano); return c.includes('entrada') && c.includes('comida'); };
let CAT = {};
function usarRol(filas) {
    ROL = {}; NOMBRES = {}; CAT = {};
    let fechas = null, col = null;
    (filas || []).forEach(f => {
        if (f.filter(c => /^\d{4}-\d{2}-\d{2}$/.test(c)).length > 1) { fechas = f; col = null; return; }
        if (esCatalogo(f)) { const c = f.map(plano), i = (...n) => c.findIndex(x => n.includes(x)); col = { nombre: i('nombre', 'asesor'), entrada: i('entrada'), salida: i('salida'), descanso: i('descanso', 'descansos'), comida: i('comida') }; return; }
        const id = String(f[0] || '').trim(); if (!/^\w{3,}$/.test(id) || !/\d/.test(id)) return;
        if (col) {
            const ini = leerHora(f[col.entrada]), fin = leerHora(f[col.salida]), d = plano(f[col.descanso]);
            CAT[id] = { ini, fin: fin !== null && ini !== null && fin <= ini ? fin + 1440 : fin, descanso: DIAS.filter(x => d.includes(x)), comida: leerRango(f[col.comida]) };
            NOMBRES[id] = NOMBRES[id] || f[col.nombre] || '';
        } else if (fechas) {
            NOMBRES[id] = f[1] || '';
            fechas.forEach((iso, c) => { if (!/^\d{4}-/.test(iso)) return; const t = leerCelda(f[c]); if (t) (ROL[iso] = ROL[iso] || {})[id] = t; });
        }
    });
    return !!fechas;
}
const tieneCatalogo = () => Object.values(CAT).some(c => c.comida);
const fechasRol = () => Object.keys(ROL).sort();
/** Turno de un asesor en una fecha: { ini, fin, guardia } en minutos, { libre: 'Descanso' } o null si no se sabe */
function turnoDe(ag, fecha) {
    const r = ROL[isoDe(fecha)]?.[ag?.id], k = CAT[ag?.id], hay = k && k.ini !== null && k.fin !== null;
    if (r) return r.aprox && hay ? { ...r, fin: r.ini + k.fin - k.ini, aprox: false } : r; // "ENTRA 9:00": la salida se toma del catálogo
    if (hay) return k.descanso.includes(DIAS[fecha.getDay()]) ? { libre: 'Descanso' } : { ini: k.ini, fin: k.fin };
    const h = ag?.horarios?.[DIAS[fecha.getDay()]]; if (!h) return null;
    if (!h.activo) return { libre: 'Descanso' };
    const ini = aMin(h.entrada), fin = aMin(h.salida); if (ini === null) return null;
    return { ini, fin: fin !== null && fin > ini ? fin : ini + 480 };
}
/** Lo mismo, pero en milisegundos del día (para comparar con la hora de conexión) */
function horarioDe(ag, fecha) {
    const t = turnoDe(ag, fecha); if (!t) return null;
    if (t.libre) return { descanso: true, txt: t.libre, entrada: null, salida: null };
    const b = new Date(fecha); b.setHours(0, 0, 0, 0);
    return { descanso: false, txt: deMin(t.ini), entrada: b.getTime() + t.ini * 60000, salida: b.getTime() + t.fin * 60000 };
}

/** Quién cubre a quién ese día: { idQueCubre: idCubierto }. Cubre quien trae en el ROL un turno distinto al suyo del catálogo,
 *  y el cubierto es alguien que normalmente tiene ese turno y ese día no lo trabaja. No se repite el mismo cubierto. */
function coberturas(fecha) {
    const lista = Object.entries(CAT).filter(([, k]) => k.ini !== null && k.fin !== null).map(([id, k]) => ({ id, k, t: turnoDe({ id }, fecha) }));
    const suyo = ({ k, t }) => !!t && !t.libre && t.ini === k.ini && t.fin === k.fin, usados = new Set(), r = {};
    lista.filter(a => a.t && !a.t.libre && !suyo(a)).forEach(a => {
        const c = lista.find(b => b.id !== a.id && b.k.comida && !usados.has(b.id) && !suyo(b) && b.k.ini === a.t.ini && b.k.fin === a.t.fin);
        if (c) { usados.add(c.id); r[a.id] = c.id; }
    });
    return r;
}

// ---------- Acomodar comidas ----------
/** Reparte sin que coman más de `max` a la vez; busca la mitad del turno y respeta lo que ya esté puesto. */
function acomodar(gente, fijas = {}, max = 1) {
    const plan = { ...fijas }, dur = Object.fromEntries(gente.map(g => [g.id, g.dur]));
    const choca = (id, m) => Object.entries(plan).filter(([o, x]) => o !== id && m < x + (dur[o] || 30) && x < m + dur[id]).length >= Math.max(1, max);
    [...gente].filter(g => plan[g.id] === undefined).sort((a, b) => a.ini - b.ini || a.fin - b.fin).forEach(g => {
        const desde = g.ini + 150, hasta = g.fin - 60 - g.dur, ideal = Math.round((g.ini + g.fin - g.dur) / 2 / 5) * 5;
        let mejor = null;
        for (let m = Math.ceil(desde / 5) * 5; m <= hasta; m += 5) if (!choca(g.id, m) && (mejor === null || Math.abs(m - ideal) < Math.abs(mejor - ideal))) mejor = m;
        plan[g.id] = mejor ?? ideal;
    });
    return plan;
}
function choques(gente, plan, max, margen = 0) {
    if (!max) return new Set();
    return new Set(gente.filter(g => plan[g.id] !== undefined && gente.filter(o => o.id !== g.id && plan[o.id] !== undefined &&
        plan[g.id] < plan[o.id] + o.dur - margen && plan[o.id] < plan[g.id] + g.dur - margen).length >= max).map(g => g.id));
}

/** Comida vigente de cada quien: la que moviste ese día en el panel o, si no, la del catálogo. La que no cabe en su turno de ese día no cuenta.
 *  Devuelve { puestas, base }: base es solo lo del catálogo. */
function comidasPuestas(gente, guardado, iso) {
    const del = guardado?.dias?.[iso] || {}, puestas = {}, base = {};
    gente.forEach(g => {
        const cabe = (m) => m !== null && m !== undefined && m >= g.ini && m <= g.fin - g.dur, m = aMin(del[g.id]);
        if (cabe(g.comida)) puestas[g.id] = base[g.id] = g.comida;
        // Lo guardado antes del catálogo (sin v: 2) eran sugerencias: ahí manda el catálogo
        if (cabe(m) && (guardado.v === 2 || base[g.id] === undefined)) puestas[g.id] = m;
    });
    return { puestas, base };
}
/** Del catálogo, quita las que se enciman ese día para que `acomodar` les busque otro lugar */
function sinEncimar(gente, plan, max, margen = 0) {
    const r = {}; if (!max) return { ...plan };
    gente.filter(g => plan[g.id] !== undefined).forEach(g => { const p = { ...r, [g.id]: plan[g.id] }; if (!choques(gente, p, max, margen).size) r[g.id] = plan[g.id]; });
    return r;
}

// ---------- Datos y dibujo ----------
function datosDia(operadores, fecha, { limites, nombre }) {
    const gente = [], libres = [], cubre = coberturas(fecha);
    operadores.forEach(ag => {
        const t = turnoDe(ag, fecha), n = nombre(ag); if (!t) return;
        if (t.libre) { libres.push({ id: ag.id, nombre: n, txt: t.libre }); return; }
        const de = cubre[ag.id], c = CAT[de || ag.id]?.comida, lim = +(ag.limites?.comida || limites.comida || 30);
        gente.push({ id: ag.id, nombre: n, ...t, dur: c && c[1] ? c[1] - c[0] : lim, comida: c ? c[0] : null, cubre: de ? nombreDeRol(de) : '' });
    });
    gente.sort((a, b) => a.ini - b.ini || a.fin - b.fin || a.nombre.localeCompare(b.nombre));
    return { gente, libres: libres.sort((a, b) => a.nombre.localeCompare(b.nombre)) };
}
function htmlPlan({ gente, plan = {}, provisional = new Set(), malos = new Set(), estado = {}, yo = null, hoy = false, editable = false, estrecha = false, puestos = {} }) {
    if (!gente.length) return '<div class="linea-dia"></div>';
    const ahora = new Date(), min = ahora.getHours() * 60 + ahora.getMinutes();
    const a = Math.floor(Math.min(...gente.map(g => g.ini)) / 60) * 60, b = Math.ceil(Math.max(...gente.map(g => g.fin)) / 60) * 60;
    const x = (m) => ((Math.min(Math.max(m, a), b) - a) / (b - a) * 100).toFixed(2), paso = estrecha ? 3 : 1, marcas = [];
    for (let m = a; m <= b; m += paso * 60) marcas.push(m);
    const horas = []; for (let m = a; m < b; m += 60) horas.push(m);
    const fila = (g) => {
        const c = plan[g.id], e = estado[g.id], mia = g.id === yo;
        return `<div class="ld-fila ${mia ? 'pl-mia' : ''}">
            <span class="truncate flex items-center gap-2" title="${esc(g.nombre)}">${e ? `<i class="ph-fill ${e.icon} ${e.c}" title="${esc(e.txt)}"></i>` : ''}<span class="truncate">${mia ? 'Tú' : esc(g.nombre)}${puestos[g.id] ? `<small class="pl-puesto">${esc(puestos[g.id])}</small>` : ''}</span></span>
            <div class="ld-pista">
                <div class="pl-turno ${g.guardia ? 'pl-guardia' : ''}" style="left:${x(g.ini)}%;width:${(x(g.fin) - x(g.ini)).toFixed(2)}%" title="${g.guardia ? 'Guardia · ' : ''}${deMin(g.ini)} a ${deMin(g.fin)}${g.aprox ? ' (salida aproximada)' : ''}${g.cubre ? ` · Cubre a ${esc(g.cubre)}` : ''}"><span>${deMin(g.ini)}</span>${g.guardia && !estrecha ? '<em>Guardia</em>' : ''}<span>${g.aprox ? '≈' : ''}${deMin(g.fin)}</span></div>
                ${c !== undefined ? `<button class="ld-barra pl-comida ${provisional.has(g.id) ? 'pl-prov' : ''} ${malos.has(g.id) ? 'pl-choque' : ''}" data-id="${esc(g.id)}" data-min="${c}" data-ini="${g.ini}" data-fin="${g.fin - g.dur}" data-a0="${a}" data-b0="${b}"
                    style="left:${x(c)}%;width:${(x(c + g.dur) - x(c)).toFixed(2)}%;--c:var(--serie-food)" data-v="${deMin(c)}" data-n="Comida" data-h="${deMin(c)} – ${deMin(c + g.dur)}" data-a="${esc(mia ? 'Tú' : g.nombre)}"
                    data-x="${esc([malos.has(g.id) ? 'Se encima con otra comida' : '', g.cubre ? `Cubre a ${g.cubre}` : '', editable && !malos.has(g.id) ? 'Arrástrala para moverla' : ''].filter(Boolean).join(' · '))}" aria-label="${esc(`Comida de ${g.nombre}: ${deMin(c)}`)}${editable ? '. Usa las flechas para moverla' : ''}"></button>` : ''}
            </div>
            <span class="tnum text-right ${malos.has(g.id) ? 'c-danger font-semibold' : ''}">${c !== undefined ? `<i class="ph-fill ph-fork-knife pl-ico"></i>${deMin(c)}` : '—'}</span></div>`;
    };
    return `<div class="linea-dia ld-plan ${editable ? 'pl-editable' : ''}">
        <div class="ld-eje"><span></span><div class="ld-pista">${marcas.map(m => `<span style="left:${x(m)}%">${m / 60}</span>`).join('')}</div><span class="text-right">Comida</span></div>
        <div class="ld-cuerpo">
            <div class="ld-rejilla"><span></span><div class="ld-pista">${marcas.map(m => `<i style="left:${x(m)}%"></i>`).join('')}${hoy && min >= a && min <= b ? `<b style="left:${x(min)}%"></b>` : ''}</div><span></span></div>
            ${gente.map(fila).join('')}
        </div>
        <div class="ld-eje pl-cubre"><span class="truncate">En turno</span><div class="ld-pista">${horas.map(m => `<span style="left:${x(m + 30)}%" title="${m / 60}:00 a ${m / 60 + 1}:00">${gente.filter(g => g.ini <= m && g.fin >= m + 60).length}</span>`).join('')}</div><span></span></div>
    </div>`;
}
const htmlLibres = (L) => L.length ? `<p class="text-[12.5px] muted px-5 pb-4 leading-relaxed">${Object.entries(L.reduce((o, l) => ((o[l.txt] = o[l.txt] || []).push(l.nombre), o), {})).map(([t, n]) => `<span class="subtle">${esc(t)}:</span> ${n.map(esc).join(', ')}`).join(' &nbsp;·&nbsp; ')}</p>` : '';

/** Arrastrar la comida (o moverla con las flechas). alMover(id, minuto) */
function hacerArrastrable(cont, alMover, alEmpezar, alTerminar) {
    const poner = (b, m) => {
        const a = +b.dataset.a0, z = +b.dataset.b0, h = (+b.dataset.fin) - (+b.dataset.ini);
        m = Math.round(Math.min(Math.max(m, +b.dataset.ini), +b.dataset.ini + h) / 5) * 5;
        b.style.left = ((m - a) / (z - a) * 100) + '%'; b.dataset.min = m;
        const t = document.querySelector('.ld-tip:not([hidden])'); if (t) { t.querySelector('strong').textContent = deMin(m); const r = b.getBoundingClientRect(); t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, r.left + r.width / 2 - t.offsetWidth / 2)) + 'px'; }
        const f = b.closest('.ld-fila').lastElementChild; f.lastChild.textContent = deMin(m);
        return m;
    };
    cont.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.pl-comida'); if (!b || e.button) return;
        e.preventDefault(); b.focus({ preventScroll: true });
        const p = b.parentElement.getBoundingClientRect(), a = +b.dataset.a0, z = +b.dataset.b0, m0 = +b.dataset.min, x0 = e.clientX; let m = m0;
        alEmpezar(); b.classList.add('pl-arrastra'); b.setPointerCapture(e.pointerId);
        const mover = (ev) => { m = poner(b, m0 + (ev.clientX - x0) / p.width * (z - a)); };
        const fin = () => { b.removeEventListener('pointermove', mover); b.classList.remove('pl-arrastra'); alTerminar(); if (m !== m0) alMover(b.dataset.id, m); };
        b.addEventListener('pointermove', mover); b.addEventListener('pointerup', fin, { once: true }); b.addEventListener('pointercancel', fin, { once: true });
    });
    cont.addEventListener('keydown', (e) => {
        const b = e.target.closest('.pl-comida'), d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (!b || !d) return;
        e.preventDefault(); alMover(b.dataset.id, poner(b, +b.dataset.min + d));
    });
}
const nombreDeRol = (id) => { const p = String(NOMBRES[id] || '').trim().split(/\s+/), c = (t) => t ? t[0].toUpperCase() + t.slice(1).toLowerCase() : ''; return p.length >= 3 ? `${c(p[2])} ${c(p[0])}` : p.map(c).join(' '); };
return { usarRol, horarioDe, datosDia, comidasPuestas, isoDe, deMin };
})();

// ---------- assets/panel-vivo.js: cuentas y desconexiones ----------
const Regresos = { ver: () => null, poner() {} }; // en la extensión la hora de regreso ya queda registrada
const enPausa = (ses) => !!(ses && ses.estadoActivo && ses.estadoActivo !== 'null');
function cuentas(ag, ses, cfg, ahora = Date.now()) {
    const t = ses?.tiemposAcumulados || {};
    const usado = { bath: t.bath || 0, food: t.food || 0, quality: t.quality || 0 };
    const activo = enPausa(ses) ? ses.estadoActivo : null;
    const corre = activo && ses.tiempoInicioEstado ? lleva(ses.tiempoInicioEstado, ahora) : 0;
    if (activo && usado[activo] !== undefined) usado[activo] += corre;
    const lim = { bath: (ag.limites?.bano || cfg.limites.bano) * 60, food: (ag.limites?.comida || cfg.limites.comida) * 60, quality: 0 };
    const exc = { bath: usado.bath >= lim.bath, food: usado.food >= lim.food, quality: false };
    const resta = activo && lim[activo] ? lim[activo] - usado[activo] : null;
    return { usado, lim, exc, activo, corre, resta, excede: exc.bath || exc.food, noListo: usado.bath + usado.food + usado.quality,
        vuelve: resta !== null ? (ses.tiempoInicioEstado ? ses.tiempoInicioEstado + (lim[activo] - (t[activo] || 0)) * 1000 : ahora + resta * 1000) : null }; // desde que salió, para que la hora no brinque
}
const NORM = { 'Baño': 'bath', 'Comida': 'food', 'Calidad': 'quality', bath: 'bath', food: 'food', quality: 'quality' };
const catDe = (r) => NORM[r.estado] || null;
const finDe = (r) => r.fin || r.fecha.toDate().getTime();
const sinEcos = (r) => /-\d{13}-/.test(r.id || ''); // los que manda la extensión 1.8 (se llaman ID-hora-…): ya no repite la salida al cerrar la pestaña
function desconexiones(regs, { ses = null, dentro = false, hoy = false, salida = null, ahora = Date.now() } = {}) {
    const L = [], falsas = new Set(regs.map(r => r.sin_salir).filter(Boolean)), orden = regs.filter(r => !r.sin_salir).sort((a, b) => finDe(a) - finDe(b));
    orden.forEach((r, i) => {
        const ini = finDe(r), cat = catDe(r); if (falsas.has(ini) && (r.pausa_sigue || r.tipo_evento === 'LOGOUT_MANUAL')) return;
        if (r.pausa_sigue) {
            const d = { id: r.id, origen: r.origen || null, ini, cat, tipo: r.tipo_evento === 'EXPULSION_SISTEMA' ? 'expulsion' : 'enPausa', fin: null };
            const regreso = orden.slice(i + 1).find(x => !x.pausa_sigue && x.tras_desconexion && catDe(x) === cat);
            if (regreso) d.fin = finDe(regreso);
            else if (hoy && enPausa(ses) && ses.desconectadoEn && !dentro) d.sigue = true;
            L.push(d); return;
        }
        if (cat || (r.tipo_evento !== 'LOGOUT_MANUAL' && r.tipo_evento !== 'EXPULSION_SISTEMA')) return;
        if ((!r.duracion_segundos || r.duracion_segundos < 3) && !sinEcos(r)) return; // eco: cerró la pestaña después de cerrar sesión
        const d = { id: r.id, origen: r.origen || null, ini, cat: null, tipo: 'logout', fin: null };
        const sig = orden.slice(i + 1).find(x => x.tipo_evento === 'REGRESO' || (finDe(x) > ini + 3000 && (x.duracion_segundos || 0) >= 3));
        if (sig?.tipo_evento === 'REGRESO') { // desde la extensión 1.8 queda registrado a qué hora volvió
            d.fin = finDe(sig); d.regreso = sig.id;
            d.dudosa = !r.antes && !sig.antes && (orden.some(x => catDe(x) && x.tipo_evento !== 'PAUSA_NO_PERMITIDA' && x.inicio === d.fin) || (enPausa(ses) && ses.tiempoInicioEstado === d.fin));
        }
        else if (sig) { if (!catDe(sig) && sig.inicio > ini) d.fin = sig.inicio; } // si lo siguiente fue una pausa, no se sabe a qué hora volvió
        else if (!hoy) d.salida = true;
        else if (ses && !enPausa(ses) && ses.tiempoInicioEstado > ini) { d.fin = ses.tiempoInicioEstado; Regresos.poner(r.asesor_id, ini, d.fin); }
        else if (!dentro && !enPausa(ses)) { d.sigue = true; if (salida && ini >= salida - 600000) d.salida = true; }
        if (!d.fin && !d.sigue && !d.salida) d.fin = Regresos.ver(r.asesor_id, ini);
        L.push(d);
    });
    return L.map(d => ({ ...d, seg: d.fin ? Math.floor((d.fin - d.ini) / 1000) : (d.sigue && !d.salida ? lleva(d.ini, ahora) : null) }))
        .filter(d => d.seg === null || d.seg >= 30); // menos de medio minuto es una recarga
}

// ---------- assets/jornada.js ----------
const jornada = (() => {
// =====================================================================
// JORNADA DE 8 HORAS: lo que falta, hora de salida, tiempo extra y lo que se pasó de comida y baño
// Es la misma cuenta del corte semanal (CORTE_SEM de OMT Control), que es la que vale:
//     lo que debe = (8 h − tiempo conectado) + baño de más + comida de más
//  - Lo que le falta conectado lo completa quedándose. El baño y la comida de más se suman aparte: quedarse no los paga.
//  - Antes de las 7:00 y después de las 22:00 no cuenta (apertura y cierre de la campaña).
//  - El tiempo fuera de Touchpoint no es tiempo conectado, tampoco si se salió en plena pausa.
//  - Se perdona 1 minuto.
//  - Va al segundo y sin redondear: lo que falta, lo extra y la hora de salida cuadran con la hora que marca el reloj.
// Solo cálculos y texto. Lo usan index.html (computadora y teléfono) y super/dash.html.
// =====================================================================


const MIN = 60000;
const JORNADA = 480 * MIN, ABRE = 7, CIERRA = 22, PERDONA = 60;
const aLas = (ms, h) => new Date(ms).setHours(h, 0, 0, 0);

/**
 * entro: primera conexión (ms) · h: su turno { entrada, salida } o null · c: cuentas() · desc: desconexiones() de hoy
 * sigue: está conectado o en pausa · ultimo: última vez que se le vio (ms), por si apagó la computadora sin cerrar sesión
 */
function jornadaDe({ entro, h = null, c, desc = [], sigue = true, ultimo = 0, ahora = Date.now() }) {
    if (!entro) return null;
    entro = enPunto(entro); ahora = enPunto(ahora);
    const turno = h?.entrada && h?.salida > h.entrada ? h : null;
    const desde = Math.max(entro, aLas(entro, ABRE)), salida = turno ? turno.salida : desde + JORNADA, cierra = Math.max(aLas(entro, CIERRA), salida);
    // ¿Ya se fue? Cerró sesión al terminar su turno (o después) y no ha vuelto
    const ult = sigue ? null : desc.find(d => d.sigue && !d.cat), seFue = !sigue && (!!ult?.salida || !turno || ahora >= turno.salida);
    const fin = !seFue ? ahora : enPunto(ult ? ult.ini : Math.min(ahora, Math.max(ultimo, desde)));

    // En segundos. Lo que pasó fuera de Touchpoint es tiempo sin conectar, también a media pausa; de más solo cuenta lo que se pasó estando dentro. Así lo mide el Excel.
    const cuentan = desc.filter(d => d.seg && !d.salida && !(seFue && d === ult));
    const fueraEn = (cat) => cuentan.filter(d => (d.cat || null) === cat).reduce((s, d) => s + d.seg, 0);
    let fuera = fueraEn(null);
    const deMas = (k) => {
        const sin = fueraEn(k); fuera += sin;
        return Math.max(0, (c.usado[k] || 0) - sin - (c.lim[k] || Infinity));
    };
    const bano = deMas('bath'), comida = deMas('food'); deMas('quality');
    const tarde = turno ? Math.max(0, (desde - turno.entrada) / 1000) : 0;

    const completa = desde + JORNADA + fuera * 1000;                 // a esta hora junta sus 8 h conectado
    const sobra = (completa - salida) / 1000, debe = sobra > PERDONA ? sobra : 0;
    const antes = turno ? (turno.entrada - desde) / MIN : 0;
    const noCabe = (completa - cierra) / 1000 > PERDONA ? (completa - cierra) / 1000 : 0;
    // Quien entra desde antes para hacer extra las junta antes de su salida; por unos minutos, se espera a la salida
    const meta = debe || antes >= 30 ? completa : salida;
    const tope = Math.min(fin, cierra), cumplio = tope >= meta;
    return {
        desde, salida, cierra, fin: tope, seFue, antes, tarde, bano, comida, fuera, debe, noCabe, completa,
        sinHora: desc.filter(d => !d.salida && d.seg === null).length,
        sale: noCabe ? cierra : (debe ? completa : salida),
        cubierto: fuera > PERDONA && !debe,                          // le faltaba, pero lo cubre lo que entró antes
        cumplio,
        extra: cumplio ? Math.max(0, Math.floor((tope - completa) / 1000)) : 0,
        falta: cumplio ? 0 : Math.max(0, Math.round((completa - tope) / 1000))
    };
}

/** Por qué no completa sus 8 horas a su hora: ["4 min 43 s fuera de Touchpoint", "entraste 3 min 17 s después", …] */
function partes(J, tu = true) {
    const L = [], T = durS; // con letra: "0:10:00" aquí se confunde con una hora
    if (J.fuera >= 1) L.push(`${T(J.fuera)} fuera de Touchpoint`);
    if (J.tarde >= 1) L.push(`${tu ? 'entraste' : 'entró'} ${T(J.tarde)} después`);
    if (J.sinHora) L.push(`${J.sinHora === 1 ? 'una desconexión' : `${J.sinHora} desconexiones`} sin hora de regreso`);
    return L;
}

/** Lo que se pasó de comida y baño, o ''. Va aparte porque no cambia su hora de salida */
function deMasTxt(J, tu = true) {
    const L = [[J?.comida, 'comida'], [J?.bano, 'baño']].filter(x => x[0] >= 1).map(([s, t]) => `<b>${durS(s)}</b> de ${t}`);
    return L.length ? `${tu ? 'Te pasaste' : 'Se pasó'} ${L.join(' y ')}. Se suma a ${tu ? 'tu' : 'su'} corte aunque ${tu ? 'te quedes' : 'se quede'} más tiempo` : '';
}

/** El renglón chico del asesor: qué le falta y a qué hora lo completa. null = no hay nada que decir. */
function renglonJornada(J, { enPausa = false, ahora = Date.now() } = {}) {
    if (!J) return null;
    ahora = enPunto(ahora);
    const det = partes(J);
    if (J.cumplio && enPausa && J.extra >= 1) return { tono: 'ok', icono: 'ph-check-circle', t: `Ya cumpliste tus 8 horas y llevas <b>${durS(J.extra)}</b> extra`, det: [] };
    if (J.cumplio) return J.fuera > PERDONA ? { tono: 'ok', icono: 'ph-check-circle', t: 'Ya completaste tus 8 horas', det } : null;
    if (J.seFue || ahora >= J.cierra) return J.falta > PERDONA ? { tono: 'warn', icono: 'ph-hourglass-medium', t: `Te faltaron <b>${durS(J.falta)}</b> para tus 8 horas`, det } : null;
    if (J.noCabe) return { tono: 'warn', icono: 'ph-hourglass-medium', t: `Te van a faltar <b>${durS(J.noCabe)}</b> para tus 8 horas: a las ${hhmm(J.cierra)} es el cierre`, det };
    if (J.debe) return { tono: 'warn', icono: 'ph-hourglass-medium', t: `Para completar tus 8 horas deberías salir a las <b>${hms(J.sale).replace(/^0/, '')}</b>${ahora >= J.salida ? `, en ${durS((J.sale - ahora) / 1000)}` : ''}`, det };
    if (J.cubierto) return { tono: 'ok', icono: 'ph-check-circle', t: 'Completas tus 8 horas a tu salida porque entraste antes', det };
    return null;
}
return { jornadaDe, renglonJornada, partes, deMasTxt };
})();

/** Todo lo de hoy de un asesor a partir de lo que guarda la extensión en esta PC. dentro: se ve su sesión de Touchpoint */
const miDia = (m, dentro, ahora = Date.now()) => {
    const ses = m.ses || {}, c = cuentas(m.ag, ses, m.cfg, ahora), enP = enPausa(ses);
    const desc = ses.primeraConexion ? desconexiones(m.regs, { ses, hoy: true, ahora, dentro, salida: m.turno?.salida }) : [];
    const J = jornada.jornadaDe({ entro: ses.primeraConexion, h: m.turno, c, desc, ahora, sigue: dentro || enP, ultimo: Math.max(ses.ultimaDesconexion || 0, m.visto || 0) });
    return { ses, c, enP, desc, J };
};

/** Lo que hay ahora mismo en la carpeta de donde Chrome lee la extensión: { version, completa }. null si no se alcanza. */
const leerCarpeta = async (f) => { const r = await fetch(chrome.runtime.getURL(f), { cache: 'no-store' }); if (!r.ok) throw new Error(f); return new Uint8Array(await r.arrayBuffer()); };
const huella = async (f, b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', /\.(js|json|html)$/.test(f) ? b.filter(x => x !== 13) : b))].map(x => x.toString(16).padStart(2, '0')).join('');
async function carpeta() {
    const json = async (f) => JSON.parse(new TextDecoder().decode(await leerCarpeta(f))); let version;
    try { version = (await json('manifest.json')).version; } catch (e) { return null; }
    try {
        const l = await json('lista.json'); if (l.version !== version) return { version, completa: false };
        for (const [f, h] of Object.entries(l.archivos)) if (await huella(f, await leerCarpeta(f)) !== h) return { version, completa: false };
        return { version, completa: true };
    } catch (e) { return { version, completa: false }; } // se está copiando
}
return { carpeta, crono, hms, hhmm, durS, enPunto, lleva, enPausa, cuentas, desconexiones, miDia, ...horarios, ...jornada };
})();
