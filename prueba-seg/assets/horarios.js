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
export const aMin = (hm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); return m ? +m[1] * 60 + +m[2] : null; };
export const deMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const isoDe = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// ---------- Leer el ROL ----------
let ROL = {}, NOMBRES = {};
/** "9 A 17", "GUARDIA 7 A 15", "ENTRA 9:00", "DESCANSO", "VACACIONES"… */
export function leerCelda(v) {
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
export function leerHora(v) {
    const m = /(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap])?/.exec(plano(v)); if (!m) return null;
    let h = +m[1]; if (m[3] === 'p' && h < 12) h += 12; if (m[3] === 'a' && h === 12) h = 0;
    return h < 24 ? h * 60 + +(m[2] || 0) : null;
}
/** "15:00 a 15:45" → [900, 945] (acepta "a", "-" o "–"; sin final → [900, null]) */
export function leerRango(v) {
    const p = plano(v).split(/\s+a\s+|\s*[-–]\s*/), ini = leerHora(p[0]); if (ini === null) return null;
    let fin = p[1] ? leerHora(p[1]) : null; if (fin !== null && fin <= ini) fin += 720;
    return [ini, fin !== null && fin - ini <= 180 ? fin : null];
}
/** ¿Esta fila es el encabezado del catálogo? El orden de las columnas no importa. */
export const esCatalogo = (f) => { const c = f.map(plano); return c.includes('entrada') && c.includes('comida'); };
let CAT = {};
export function usarRol(filas) {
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
export const tieneCatalogo = () => Object.values(CAT).some(c => c.comida);
export const fechasRol = () => Object.keys(ROL).sort();
/** Turno de un asesor en una fecha: { ini, fin, guardia } en minutos, { libre: 'Descanso' } o null si no se sabe */
export function turnoDe(ag, fecha) {
    const r = ROL[isoDe(fecha)]?.[ag?.id], k = CAT[ag?.id], hay = k && k.ini !== null && k.fin !== null;
    if (r) return r.aprox && hay ? { ...r, fin: r.ini + k.fin - k.ini, aprox: false } : r; // "ENTRA 9:00": la salida se toma del catálogo
    if (hay) return k.descanso.includes(DIAS[fecha.getDay()]) ? { libre: 'Descanso' } : { ini: k.ini, fin: k.fin };
    const h = ag?.horarios?.[DIAS[fecha.getDay()]]; if (!h) return null;
    if (!h.activo) return { libre: 'Descanso' };
    const ini = aMin(h.entrada), fin = aMin(h.salida); if (ini === null) return null;
    return { ini, fin: fin !== null && fin > ini ? fin : ini + 480 };
}
/** Lo mismo, pero en milisegundos del día (para comparar con la hora de conexión) */
export function horarioDe(ag, fecha) {
    const t = turnoDe(ag, fecha); if (!t) return null;
    if (t.libre) return { descanso: true, txt: t.libre, entrada: null, salida: null };
    const b = new Date(fecha); b.setHours(0, 0, 0, 0);
    return { descanso: false, txt: deMin(t.ini), entrada: b.getTime() + t.ini * 60000, salida: b.getTime() + t.fin * 60000 };
}

/** Quién cubre a quién ese día: { idQueCubre: idCubierto }. Cubre quien trae en el ROL un turno distinto al suyo del catálogo,
 *  y el cubierto es alguien que normalmente tiene ese turno y ese día no lo trabaja. No se repite el mismo cubierto. */
export function coberturas(fecha) {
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
export function acomodar(gente, fijas = {}, max = 1) {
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
export function choques(gente, plan, max, margen = 0) {
    if (!max) return new Set();
    return new Set(gente.filter(g => plan[g.id] !== undefined && gente.filter(o => o.id !== g.id && plan[o.id] !== undefined &&
        plan[g.id] < plan[o.id] + o.dur - margen && plan[o.id] < plan[g.id] + g.dur - margen).length >= max).map(g => g.id));
}

/** Comida vigente de cada quien: la que moviste ese día en el panel o, si no, la del catálogo. La que no cabe en su turno de ese día no cuenta.
 *  Devuelve { puestas, base }: base es solo lo del catálogo. */
export function comidasPuestas(gente, guardado, iso) {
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
export function sinEncimar(gente, plan, max, margen = 0) {
    const r = {}; if (!max) return { ...plan };
    gente.filter(g => plan[g.id] !== undefined).forEach(g => { const p = { ...r, [g.id]: plan[g.id] }; if (!choques(gente, p, max, margen).size) r[g.id] = plan[g.id]; });
    return r;
}

// ---------- Datos y dibujo ----------
export function datosDia(operadores, fecha, { limites, nombre }) {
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
export function htmlPlan({ gente, plan = {}, provisional = new Set(), malos = new Set(), estado = {}, yo = null, hoy = false, editable = false, estrecha = false, puestos = {} }) {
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
export const htmlLibres = (L) => L.length ? `<p class="text-[12.5px] muted px-5 pb-4 leading-relaxed">${Object.entries(L.reduce((o, l) => ((o[l.txt] = o[l.txt] || []).push(l.nombre), o), {})).map(([t, n]) => `<span class="subtle">${esc(t)}:</span> ${n.map(esc).join(', ')}`).join(' &nbsp;·&nbsp; ')}</p>` : '';

/** Arrastrar la comida (o moverla con las flechas). alMover(id, minuto) */
export function hacerArrastrable(cont, alMover, alEmpezar, alTerminar) {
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
export const nombreDeRol = (id) => { const p = String(NOMBRES[id] || '').trim().split(/\s+/), c = (t) => t ? t[0].toUpperCase() + t.slice(1).toLowerCase() : ''; return p.length >= 3 ? `${c(p[2])} ${c(p[0])}` : p.map(c).join(' '); };
