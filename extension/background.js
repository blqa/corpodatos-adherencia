// =====================================================================
// background.js (Manifest V3)
// - Cada cambio de estado se guarda primero en esta PC, con su hora real, y luego se manda en orden.
//   Sin internet no se pierde nada: se queda en la cola y sale solo cuando vuelve.
// - Guarda la hora a la que regresa quien cerró Touchpoint (también si cerró Chrome o apagó la PC).
// - No se cree una salida si Touchpoint sigue abierto con su sesión en otra pestaña o en otra PC (sección 8c).
// - Avisa en la barrita cuando el supervisor o el team leader le ajustan un tiempo (sección 5b).
// - Avisa 2 minutos antes, al acabarse el tiempo, a la hora de comer y cuando se libera un lugar.
// - Se actualiza sola desde la carpeta de red, sin interrumpir una pausa.
// =====================================================================
importScripts('comun.js');

const FB = { apiKey: "AIzaSyBKYconuZXn53Eb4EJFsHj4rYaO0eK6liQ", projectId: "tratocom-d38e7" };
const RAIZ = `projects/${FB.projectId}/databases/(default)/documents`;
const BASE_URL = `https://firestore.googleapis.com/v1/${RAIZ}`;
// Al abrir Chrome con archivos nuevos en la carpeta, Chrome toma lo demás pero sigue corriendo el background.js que ya tenía guardado.
// Por eso la versión va escrita aquí (la pone herramientas/extension.mjs) y se compara con la del manifiesto.
const VERSION = '3.0';
const MANIFIESTO = chrome.runtime.getManifest(), SITIOS = MANIFIESTO.content_scripts[0].matches, ATRASADO = VERSION !== MANIFIESTO.version;
const MIN = 60000, PULSO_MIN_MS = MIN;
const LIM = { bath: 'bano', food: 'comida', quality: 'calidad' };
const DE = { bath: 'baño', food: 'comida', quality: 'calidad' };
const L = chrome.storage.local, S = chrome.storage.session;
const lee = async (k, def = null, donde = L) => (await donde.get(k))[k] ?? def;
// El supervisor también puede poner su ID: se le cuenta su tiempo, pero sin límites, sin desconectarlo y sin contarlo con los asesores
const SUPER = '17620', SUPER_TURNO = { entrada: 7 * 60, salida: 15 * 60 }; // su turno: de 7:00 a 15:00 (si el ROL no dice otra cosa)
if (ATRASADO) recargar(); // antes que nada: si la otra versión no tiene los mismos permisos, algo de abajo puede tronar

// =====================================================================
// 1. FECHAS
// =====================================================================
const fechaLocal = (ts = Date.now()) => new Date(ts).toLocaleDateString();
const isoLocal = (ts = Date.now()) => OMT.isoDe(new Date(ts));
const esDe = (f, ts = Date.now()) => f === fechaLocal(ts) || f === isoLocal(ts); // se guarda en ISO, para que no dependa del idioma de la PC; las versiones hasta la 2.7 entregada la guardaban en formato local

// =====================================================================
// 2. FIRESTORE (REST, sin librerías)
// =====================================================================
function parseFirestore(doc) {
    if (!doc || !doc.fields) return null;
    const val = (v) => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? parseInt(v.integerValue) : 'doubleValue' in v ? parseFloat(v.doubleValue)
        : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'timestampValue' in v ? new Date(v.timestampValue).getTime()
        : 'mapValue' in v ? parseFirestore({ fields: v.mapValue.fields || {} }) || {} : 'arrayValue' in v ? (v.arrayValue.values || []).map(val) : undefined;
    return Object.fromEntries(Object.entries(doc.fields).map(([k, v]) => [k, val(v)]).filter(([, v]) => v !== undefined));
}
function toFirestore(o) {
    if (o === null || o === undefined) return { nullValue: null };
    if (typeof o === 'string') return { stringValue: o };
    if (typeof o === 'number') return Number.isInteger(o) ? { integerValue: String(o) } : { doubleValue: o };
    if (typeof o === 'boolean') return { booleanValue: o };
    if (o._ts) return { timestampValue: new Date(o._ts).toISOString() };
    if (Array.isArray(o)) return { arrayValue: { values: o.map(toFirestore) } };
    return { mapValue: { fields: campos(o) } };
}
const campos = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, toFirestore(v)]));

// Guarda si la última comunicación con la base salió bien (lo muestran la barrita y la ventanita)
async function registrarSync(ok, detalle = '') { try { await L.set({ sync: { ok, ts: Date.now(), detalle } }); } catch (e) {} }

/** choque: alguien más escribió al mismo tiempo (hay que volver a leer) · mal: la base no aceptó lo que se le mandó */
async function api(ruta, metodo = 'GET', cuerpo) {
    let res;
    try {
        res = await fetch(`${BASE_URL}${ruta}${ruta.includes('?') ? '&' : '?'}key=${FB.apiKey}`, { method: metodo, signal: AbortSignal.timeout?.(15000),
            ...(cuerpo ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) } : {}) });
        if (res.ok) { const json = await res.json(); await registrarSync(true); return { ok: true, status: res.status, json }; }
    } catch (e) { await registrarSync(false, 'Sin conexión a internet'); return { ok: false, status: 0 }; }
    if (res.status === 404 && metodo === 'GET') { await registrarSync(true); return { ok: true, status: 404 }; }
    const txt = await res.text().catch(() => ''), choque = res.status === 409 || res.status === 404 || /FAILED_PRECONDITION|ABORTED/.test(txt);
    if (!choque) { await registrarSync(false, res.status === 403 ? 'Permiso denegado (reglas de Firestore)' : `Error ${res.status}`); console.error('Firestore', res.status, txt.slice(0, 500)); }
    return { ok: false, status: res.status, choque, mal: !choque && (res.status === 400 || res.status === 403) };
}
async function getDoc(col, id) {
    const r = await api(`/${col}/${encodeURIComponent(id)}`);
    if (!r.ok) return { exists: false, error: true };
    return r.status === 404 ? { exists: false } : { exists: true, datos: parseFirestore(r.json) || {}, cuando: r.json.updateTime };
}
const setDoc = (col, id, datos) => api(`/${col}/${encodeURIComponent(id)}`, 'PATCH', { fields: campos(datos) });
async function listar(col) {
    const r = await api(`/${col}?pageSize=200`);
    if (!r.ok || r.status === 404) throw new Error('sin datos');
    return (r.json.documents || []).map(d => ({ id: d.name.split('/').pop(), ...parseFirestore(d) }));
}
/** Lee varios documentos en un solo viaje: { 'config/global': datos o null }. null si no se pudo */
async function leerVarios(rutas) {
    const r = await api(':batchGet', 'POST', { documents: rutas.map(x => `${RAIZ}/${x}`) });
    if (!r.ok || !Array.isArray(r.json)) return null;
    const o = {}; r.json.forEach(x => { const n = x.found ? x.found.name : x.missing; if (n) o[decodeURIComponent(n.split('/documents/')[1])] = x.found ? parseFirestore(x.found) || {} : null; });
    return o;
}
/** Registros entre dos valores de un campo. null si no se pudo */
async function registrosEntre(campo, a, b) {
    const f = (op, value) => ({ fieldFilter: { field: { fieldPath: campo }, op, value } });
    const r = await api(':runQuery', 'POST', { structuredQuery: { from: [{ collectionId: 'registros_tiempos' }], where: { compositeFilter: { op: 'AND', filters: [f('GREATER_THAN_OR_EQUAL', a), f('LESS_THAN', b)] } }, limit: 600 } });
    return r.ok && Array.isArray(r.json) ? r.json.filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), ...parseFirestore(x.document) })) : null;
}

// =====================================================================
// 3. QUÉ PASA CON LA SESIÓN EN CADA CAMBIO (solo cálculo: no lee ni escribe)
//    Devuelve null si no hay nada que hacer, o { ses, regs }.
//    Pausas, salidas y expulsiones quedan igual que en las versiones anteriores. Lo nuevo es el registro REGRESO
//    (a qué hora volvió quien cerró Touchpoint) y el campo ultimo (para no aplicar dos veces el mismo cambio).
//    ev.desde: desde cuándo tiene su sesión abierta la pestaña que avisa. Si es de antes de la "salida", esa salida fue falsa
//    (cerró otra pestaña, o la marcó otra PC con su ID): se deja un REGRESO con sin_salir = la hora de la salida que no cuenta.
// =====================================================================
function aplicar(previa, ev, nombre = 'Desconocido') {
    const { agenteId, estado, razon, ts } = ev, regs = [];
    const d = previa && esDe(previa.fecha, ts) ? { ...previa } : { primeraConexion: null, estadoActivo: null, tiempoInicioEstado: null };
    if (d.ultimo === ev.id) return null;
    d.fecha = isoLocal(ts); d.tiemposAcumulados = { bath: 0, food: 0, quality: 0, ...(d.tiemposAcumulados || {}) }; d.ultimo = ev.id;
    const anterior = OMT.enPausa(d) ? d.estadoActivo : null, sale = razon === 'LOGOUT_MANUAL' || razon === 'EXPULSION_SISTEMA';
    const registro = (x) => regs.push({ asesor_id: agenteId, asesor_nombre: nombre, ...x, fecha: { _ts: x.fin } }), de = { ...(ev.origen ? { origen: ev.origen } : {}), ...(ev.pc ? { pc: ev.pc } : {}) };
    const seg = (a, b) => Math.max(0, Math.floor((b - a) / 1000));

    if (sale && d.desconectadoEn) return null;                                                  // ya estaba fuera (la "salida" que llega después de una expulsión)
    if (sale && !anterior && !d.tiempoInicioEstado) return null;                                // ya había cerrado sesión, o nunca entró
    const falsa = sale ? null : salidaDe(d);
    if (falsa && ev.desde && ev.desde < falsa) {
        registro({ tipo_evento: 'REGRESO', estado: 'No se había salido', duracion_segundos: 0, inicio: ts, fin: ts, sin_salir: falsa, ...de });
        if (!anterior) d.tiempoInicioEstado = d.antesDeSalir || d.primeraConexion || ts;
        d.desconectadoEn = null; d.motivoDesconexion = null; d.origenSalida = null; d.ultimaDesconexion = d.salidaPrevia || null;
    }
    if (!sale && (estado || null) === anterior && !d.desconectadoEn && d.tiempoInicioEstado) return regs.length ? { ses: d, regs } : null; // sigue igual (recargó la página, por ejemplo)
    if (sale) { d.salidaPrevia = d.ultimaDesconexion || null; d.antesDeSalir = anterior ? null : d.tiempoInicioEstado; d.origenSalida = ev.origen || null; }

    if (!sale && !d.primeraConexion) {
        d.primeraConexion = ts;
        registro({ tipo_evento: 'LOGIN', estado: 'Conexión al Sistema', duracion_segundos: 0, inicio: ts, fin: ts });
    }
    // Sale DURANTE una pausa: la pausa no se cierra, el cronómetro sigue hasta que vuelva a entrar
    if (sale && anterior) {
        const ini = d.tiempoInicioEstado || ts;
        d.desconectadoEn = ts; d.motivoDesconexion = razon === 'EXPULSION_SISTEMA' ? 'expulsion' : 'manual'; d.ultimaDesconexion = ts;
        registro({ tipo_evento: razon, estado: anterior, duracion_segundos: seg(ini, ts), inicio: ini, fin: ts, pausa_sigue: true, ...de });
        return { ses: d, regs };
    }
    // Vuelve después de haber cerrado Touchpoint fuera de una pausa
    if (!sale && !anterior && !d.tiempoInicioEstado && d.ultimaDesconexion)
        registro({ tipo_evento: 'REGRESO', estado: 'Regresó a Touchpoint', duracion_segundos: seg(d.ultimaDesconexion, ts), inicio: ts, fin: ts, ...de });
    // Vuelve después de haberse salido en plena pausa
    const venia = !!d.desconectadoEn, segFuera = venia ? seg(d.desconectadoEn, ts) : 0, motivo = d.motivoDesconexion || null;
    d.desconectadoEn = null; d.motivoDesconexion = null;

    const ini = d.tiempoInicioEstado || ts, s = seg(ini, ts);
    if (anterior) d.tiemposAcumulados[anterior] = (d.tiemposAcumulados[anterior] || 0) + s;
    d.estadoActivo = sale ? null : estado || null;
    d.tiempoInicioEstado = sale ? null : ts;
    if (sale) d.ultimaDesconexion = ts;
    if ((anterior && s > 5) || sale) registro({ tipo_evento: sale ? razon : 'FIN_BREAK', estado: anterior || 'Trabajando (Disponible)', duracion_segundos: s, inicio: ini, fin: ts,
        ...(venia && anterior ? { tras_desconexion: motivo, seg_fuera_touchpoint: segFuera } : {}), ...(sale ? de : {}) });
    return { ses: d, regs };
}
/** Si según la sesión está fuera de Touchpoint (y no porque se le acabó el tiempo), a qué hora se salió. Si no, 0 */
const salidaDe = (s) => !s ? 0 : OMT.enPausa(s) ? (s.motivoDesconexion === 'manual' && s.desconectadoEn) || 0 : (!s.tiempoInicioEstado && s.ultimaDesconexion) || 0;

// =====================================================================
// 4. COLA: primero se guarda aquí, luego se manda
// =====================================================================
let serie = Promise.resolve(), red = null, otra = false, anotado = 0, guardado = 0; // anotado y guardado: último cambio en esta PC y último que aceptó la base
const enSerie = (fn) => (serie = serie.then(fn, fn).catch(e => console.error('Tracker:', e)));
/** ¿Lo que se empezó a leer de la base en el momento t es más nuevo que lo de aquí? No, si mientras tanto hubo un cambio */
const alDia = async (id, t) => anotado < t && guardado < t && !(await lee('cola', [])).some(x => x.agenteId === id);
const conId = (ev, regs) => regs.map((x, n) => ({ id: `${ev.id}-${n}`, ...x }));

/** Cambio de estado. ts = hora real en que pasó, aunque se mande después */
function anotar(agenteId, estado, razon = 'NORMAL', ts = Date.now(), mas = {}) {
    if (!agenteId) return Promise.resolve();
    ts = OMT.enPunto(ts); // al segundo, como lo enseña el reloj: así lo que dura algo siempre es la resta de las dos horas que se ven
    const ev = { id: `${agenteId}-${ts}-${Math.random().toString(36).slice(2, 7)}`, agenteId, estado: estado || null, razon, ts, ...mas };
    return enSerie(async () => {
        anotado = Date.now(); ev.pc = await estaPC();
        await L.set({ cola: [...await lee('cola', []), ev].slice(-500) });
        const m = await espejo(agenteId), r = aplicar(m.ses, ev);
        if (r) { m.ses = r.ses; m.regs = [...m.regs, ...conId(ev, r.regs)]; if (r.ses.estadoActivo) await L.remove('espera'); }
        await ponerEspejo(m);
    }).then(mandar);
}
/** Un registro suelto (no cambia la sesión) */
const anotarRegistro = (agenteId, datos, ts = Date.now()) => enSerie(async () => {
    await L.set({ cola: [...await lee('cola', []), { id: `${agenteId}-${ts}-${Math.random().toString(36).slice(2, 7)}`, agenteId, ts, registro: datos }].slice(-500) });
}).then(mandar);

function mandar() {
    if (red) { otra = true; return red; }
    otra = false;
    return red = mandarTodo().catch(e => console.error('Tracker, cola:', e)).finally(() => { red = null; if (otra) mandar(); });
}
async function mandarTodo() {
    for (;;) {
        const ev = (await lee('cola', []))[0]; if (!ev) break;
        const r = await mandarUno(ev);
        if (r === 'luego' || r === 'mal') {
            // Si la base rechaza este cambio una y otra vez, se salta para no atorar a los que vienen atrás
            if (r === 'mal' && (ev.fallas = (ev.fallas || 0) + 1) >= 10) { console.error('Tracker: la base no aceptó', ev); await enSerie(async () => L.set({ cola: (await lee('cola', [])).filter(x => x.id !== ev.id) })); continue; }
            await enSerie(async () => { await L.set({ cola: (await lee('cola', [])).map(x => x.id === ev.id ? ev : x) }); await ponerEspejo(await espejo(ev.agenteId)); });
            chrome.alarms.create('cola', { delayInMinutes: 1 }); return;
        }
        await enSerie(async () => {
            const cola = (await lee('cola', [])).filter(x => x.id !== ev.id); await L.set({ cola });
            if (await lee('agenteId') !== ev.agenteId) return;
            const m = await espejo(ev.agenteId);
            // Lo que quedó en la base manda (tu supervisor pudo editar algo) y encima van los cambios que faltan por enviar
            if (r.ses && isoLocal(ev.ts) === m.dia) {
                if (r.regs) m.regs = [...m.regs.filter(x => !x.id.startsWith(ev.id)), ...conId(ev, r.regs)];
                m.ses = r.ses;
                cola.filter(x => !x.registro && x.agenteId === ev.agenteId).forEach(x => { m.ses = aplicar(m.ses, x)?.ses || m.ses; });
            }
            await ponerEspejo(m);
        });
    }
    chrome.alarms.clear('cola');
}
async function mandarUno(ev) {
    if (Date.now() - ev.ts > 3 * 86400000) return {}; // tres días sin poder enviarse: ya no sirve
    const nombre = await nombreDe(ev.agenteId); if (nombre === null) return 'luego';
    if (ev.registro) { const g = await guardar(null, [{ id: ev.id, datos: { asesor_id: ev.agenteId, asesor_nombre: nombre, ...ev.registro, fecha: { _ts: ev.ts } } }]); return g === 'choque' ? 'luego' : g || {}; }
    // Se dedujo que cerró Chrome: si ese ID siguió dando señales desde otra PC, no se había ido
    if (ev.deducido) {
        const x = await getDoc('extension_estado', ev.agenteId); if (x.error) return 'luego';
        if (x.exists && x.datos.ultimoPulso > ev.ts + 90000 && x.datos.pc !== await estaPC()) { const s = await getDoc('sesiones_activas', ev.agenteId); return s.error ? 'luego' : { ses: s.datos, regs: [] }; }
    }
    for (let i = 0; i < 4; i++) {
        const snap = await getDoc('sesiones_activas', ev.agenteId); if (snap.error) return 'luego';
        if (snap.exists && !esDe(snap.datos.fecha, ev.ts) && esDe(snap.datos.fecha)) return {}; // es de otro día y hoy ya empezó: no pisar lo de hoy
        const r = aplicar(snap.datos, ev, nombre); if (!r) return { ses: snap.datos, regs: snap.datos?.ultimo === ev.id ? null : [] }; // null: ya se había guardado y solo se perdió la respuesta
        const g = await guardar({ id: ev.agenteId, datos: r.ses, cuando: snap.exists ? snap.cuando : null }, conId(ev, r.regs).map(({ id, ...datos }) => ({ id, datos })));
        if (g === 'choque') continue; // alguien escribió al mismo tiempo: se lee otra vez
        if (!g) guardado = Date.now();
        return g || r;
    }
    return 'luego';
}
/** Sesión y registros en un solo paso: o se guarda todo o nada. Así un corte a la mitad no deja cosas a medias ni repetidas.
 *  Devuelve null si quedó guardado, o por qué no: 'luego' (sin conexión), 'choque' o 'mal'. */
let sueltos = false;
async function guardar(ses, regs) {
    if (!sueltos) {
        const w = []; if (ses) w.push({ update: { name: `${RAIZ}/sesiones_activas/${ses.id}`, fields: campos(ses.datos) }, currentDocument: ses.cuando ? { updateTime: ses.cuando } : { exists: false } });
        regs.forEach(r => w.push({ update: { name: `${RAIZ}/registros_tiempos/${r.id}`, fields: campos(r.datos) } }));
        const r = await api(':commit', 'POST', { writes: w });
        if (r.ok) return null; if (r.choque) return 'choque';
        if (!r.mal) return 'luego';
        sueltos = true; // si las reglas no aceptan el envío junto, uno por uno como antes
    }
    for (const r of regs) { const x = await api(`/registros_tiempos?documentId=${encodeURIComponent(r.id)}`, 'POST', { fields: campos(r.datos) }); if (!x.ok && !x.choque) return x.mal ? 'mal' : 'luego'; }
    if (ses) { const x = await setDoc('sesiones_activas', ses.id, ses.datos); if (!x.ok) return x.mal ? 'mal' : 'luego'; }
    return null;
}
async function nombreDe(id) {
    if (id === SUPER) return 'Supervisor';
    const c = await lee('cache', {}); if (c.operadorId === id && c.operador?.nombre) return c.operador.nombre;
    const o = await getDoc('operadores', id); return o.error ? null : (o.exists && o.datos.nombre) || 'Desconocido';
}
const estaPC = async () => { let x = await lee('pc'); if (!x) await L.set({ pc: x = Math.random().toString(36).slice(2, 10) }); return x; };

// =====================================================================
// 5. ESPEJO: lo que enseñan la barrita y la ventanita. Vive en esta PC: responde al instante y sin internet.
// =====================================================================
async function espejo(agenteId) {
    const m = await lee('mia'), hoy = isoLocal();
    return m && m.id === agenteId && m.dia === hoy ? m : { id: agenteId, dia: hoy, ses: null, regs: [], avisado: {} };
}
async function ponerEspejo(m) {
    if (await lee('agenteId') !== m.id) return;
    const c = await lee('cache', {}), op = c.operadorId === m.id ? c.operador || {} : {}, g = c.global || {}, hoy = new Date();
    m.ag = { id: m.id, nombre: op.nombreCorto || op.nombre || '', limites: op.limites || null, horarios: op.horarios || null };
    m.cfg = { limites: { bano: 15, comida: 30, ...(g.limites || {}) }, expulsa: g.autoExpulsion !== false, turnos: { ...TURNOS_DEF, ...(g.turnos || {}) } };
    m.turno = null; m.comida = null;
    if (m.id === SUPER) {
        // Sin límites de pausa (nunca se le desconecta ni se le cuentan excedentes) y sin hora de comida ni avisos de comer
        m.ag = { ...m.ag, nombre: 'Supervisor', limites: null, horarios: null }; m.cfg = { ...m.cfg, limites: { bano: 0, comida: 0, calidad: 0 }, expulsa: false }; m.super = true;
        if (c.rol) { OMT.usarRol(c.rol); const h = OMT.horarioDe(m.ag, hoy); if (h) m.turno = { entrada: h.entrada, salida: h.salida, descanso: !!h.descanso }; }
        if (!m.turno) { const b = new Date(hoy).setHours(0, 0, 0, 0); m.turno = { entrada: b + SUPER_TURNO.entrada * MIN, salida: b + SUPER_TURNO.salida * MIN, descanso: false }; }
    } else if (c.rol) {
        OMT.usarRol(c.rol); const h = OMT.horarioDe(m.ag, hoy); if (h) m.turno = { entrada: h.entrada, salida: h.salida, descanso: !!h.descanso };
        const { gente } = OMT.datosDia([m.ag], hoy, { limites: m.cfg.limites, nombre: () => '' }), x = OMT.comidasPuestas(gente, c.comidas || {}, m.dia).puestas[m.id];
        if (x !== undefined) { const b = new Date(hoy).setHours(0, 0, 0, 0); m.comida = { ini: b + x * MIN, fin: b + (x + gente[0].dur) * MIN }; }
    }
    m.pend = (await lee('cola', [])).filter(x => x.agenteId === m.id).length; m.ts = Date.now();
    await L.set({ mia: m }); await ponerAlarmas(m);
}
/** Trae de la base lo que pudo cambiar. Para no gastar lecturas: tu sesión cada 3 min (cada minuto si estás en pausa),
 *  ajustes y comidas cada 5, rol y límites cada 15, y tus registros cada 30 o en cuanto te ajustan algo (ses.ajuste). nivel 1: tu sesión ya · nivel 2: todo ya */
let refrescando = null;
const refrescar = (nivel = 0) => refrescando = refrescando || (async () => {
    const id = await lee('agenteId'); if (!id) return;
    const c = await lee('cache', {}), t = Date.now(), otro = c.operadorId !== id, de = otro ? {} : c.leido || {}, m0 = await espejo(id);
    const toca = (k, min) => nivel === 2 || otro || t - (de[k] || 0) > min * MIN - 5000;
    const ses = toca('ses', OMT.enPausa(m0.ses) ? 1 : 3) || (nivel === 1 && t - (de.ses || 0) > 15000), cfg = toca('cfg', 5), rol = toca('rol', 15), regs = toca('regs', 30) || de.dia !== m0.dia;
    if (!ses && !cfg && !rol && !regs) return;
    const enCola = (await lee('cola', [])).map(x => x.id), pide = []; if (ses) pide.push(`sesiones_activas/${id}`); if (cfg) pide.push('config/global', 'config/comidas'); if (rol) pide.push('hoja/rol', `operadores/${id}`);
    const visto = await ajustesVistos(id);
    let [r, propios, previos] = await Promise.all([pide.length ? leerVarios(pide) : {}, regs ? misRegistros(id, m0.dia, visto.hasta) : null, regs && (nivel === 2 || otro || de.dia !== m0.dia) ? registrosViejos(id, m0.dia) : null]);
    const aj = r?.[`sesiones_activas/${id}`]?.ajuste || 0; // la hora del último ajuste que te hicieron desde el panel
    if (!propios && aj && aj !== de.aj) propios = await misRegistros(id, m0.dia, visto.hasta);
    const deAjuste = (propios || []).filter(x => x.tipo_evento === 'AJUSTE'); if (propios) propios = propios.filter(x => x.tipo_evento !== 'AJUSTE' && OMT.isoDe(new Date(x.fin)) === m0.dia);
    await enSerie(async () => {
        const n = { ...await lee('cache', {}) }, m = await espejo(id); n.leido = { ...(otro ? {} : n.leido || {}) };
        if (r) {
            if (cfg) { n.global = r['config/global']; n.comidas = r['config/comidas']; n.leido.cfg = t; }
            if (rol) { try { n.rol = JSON.parse(r['hoja/rol']?.filas || 'null') || n.rol || null; } catch (e) {} n.operador = r[`operadores/${id}`]; n.operadorId = id; n.leido.rol = t; }
            const s = r[`sesiones_activas/${id}`]; if (ses) { n.leido.ses = t; if (await alDia(id, t)) m.ses = s && esDe(s.fecha) ? s : null; }
        }
        if (propios && m.dia === m0.dia) {
            const faltan = [...enCola, ...(await lee('cola', [])).map(x => x.id)], aqui = m.regs.filter(x => x.fin >= t - 5000 || faltan.some(k => x.id.startsWith(k)));
            if (previos) m.previos = previos;
            m.regs = [...(m.previos || []), ...propios.filter(x => !aqui.some(y => y.id === x.id)), ...aqui]; n.leido.regs = t; n.leido.dia = m.dia; if (aj) n.leido.aj = aj;
        }
        await L.set({ cache: n }); await ponerEspejo(m);
    });
    if (propios) await guardarAjustes(id, deAjuste);
})().catch(e => console.error('Tracker, refrescar:', e)).finally(() => { refrescando = null; });
const soloMios = (lista, id) => lista && lista.filter(r => r.asesor_id === id).map(({ asesor_nombre, fecha, ...r }) => ({ ...r, fin: r.fin || fecha }));
/** Los registros de hoy que mandó esta versión: su nombre empieza con el ID y la hora, así que se leen solo los tuyos. desde: trae también los de antes de hoy, por si te ajustaron algo cuando ya te habías ido */
const misRegistros = (id, dia, desde = Infinity) => { const a = new Date(dia + 'T00:00:00').getTime(), v = (ts) => ({ referenceValue: `${RAIZ}/registros_tiempos/${id}-${ts}` }); return registrosEntre('__name__', v(Math.min(a, desde)), v(a + 86400000)).then(l => soloMios(l, id)); };
/** Los que mandó una versión anterior ese mismo día. Solo hace falta el día en que se instala o se actualiza. */
async function registrosViejos(id, dia) {
    if (await lee('instalada') !== dia) return [];
    const a = new Date(dia + 'T00:00:00').getTime(), v = (ts) => ({ timestampValue: new Date(ts).toISOString() }), l = soloMios(await registrosEntre('fecha', v(a), v(a + 86400000)), id);
    return l && l.filter(r => !r.id.startsWith(id + '-') && r.tipo_evento !== 'HUELLA' && r.tipo_evento !== 'ENTRADA_MANUAL'); // la huella y la entrada a mano no son cambios de Touchpoint
}

// =====================================================================
// 5b. TE AJUSTARON UN TIEMPO
// Cada cambio que hacen el supervisor o el team leader deja un registro AJUSTE con lo que hay que decirte (assets/ajustes.js).
// Aquí se guarda el que no has visto y se enseña en la barrita en cuanto hay una pestaña de Touchpoint.
// =====================================================================
const DIA = 86400000;
/** { id, hasta: desde qué hora hay que buscar, ids: los que ya se le dijeron } */
async function ajustesVistos(id) { const a = await lee('ajustesVistos'); return a?.id === id ? { ...a, hasta: Math.max(a.hasta, Date.now() - 7 * DIA) } : { id, hasta: Date.now() - DIA / 2, ids: [] }; }
const guardarAjustes = (id, lista) => enSerie(async () => {
    const a = await ajustesVistos(id), nuevos = lista.filter(x => !a.ids.includes(x.id) && x.editado_por_id !== id && x.titulo).sort((x, y) => x.fin - y.fin), pend = await lee('ajustesPend', []);
    // 15 minutos de margen: el reloj de la PC de quien ajustó puede ir atrasado
    await L.set({ ajustesVistos: { id, hasta: Date.now() - 15 * MIN, ids: [...a.ids, ...nuevos.map(x => x.id)].slice(-80) }, ajustesPend: [...pend.filter(x => x.de === id), ...nuevos.map(x => ({ de: id, id: x.id, titulo: String(x.titulo).slice(0, 160), texto: String(x.texto || '').slice(0, 400) }))].slice(-20) });
}).then(() => decirAjustes(id));
async function decirAjustes(id) {
    if (!(await lee('ajustesPend', [])).length || !await enTouchpoint(id) || !await obtenerTab(id)) return;
    let L2 = []; await enSerie(async () => { L2 = (await lee('ajustesPend', [])).filter(x => x.de === id); await L.set({ ajustesPend: [] }); });
    const ya = 'Ya puedes verlo actualizado.', mas = { icono: 'reloj', dura: 0 }; // se queda hasta que lo cierres
    if (L2.length > 2) return avisar('ajustes', `Te hicieron ${L2.length} ajustes en tus tiempos`, `El último: ${L2[L2.length - 1].titulo}. Ya puedes verlos actualizados en tu página, en Tu día.`, 'marca', false, mas);
    for (const x of L2) await avisar('ajuste-' + x.id.slice(-12), x.titulo, `${x.texto} ${ya}`.trim(), 'marca', false, mas);
}

/** Segundos que le quedan de la pausa en curso. null si no está en una pausa con límite */
function resta(m, ahora = Date.now()) {
    if (m?.id === SUPER) return null; // el supervisor no tiene límite
    const s = m?.ses, k = OMT.enPausa(s) ? s.estadoActivo : null, lim = k && +(m.ag.limites?.[LIM[k]] || m.cfg.limites[LIM[k]] || 0) * 60;
    return lim && s.tiempoInicioEstado ? lim - (s.tiemposAcumulados?.[k] || 0) - (ahora - s.tiempoInicioEstado) / 1000 : null;
}

// =====================================================================
// 6. AVISOS Y LÍMITE DE TIEMPO
// =====================================================================
const yaAvise = (m, k) => m.avisado?.[k.split('|')[0]] === k;
const claves = (m) => ({ dosmin: `dosmin|${m.ses?.tiempoInicioEstado}`, limite: `limite|${m.ses?.tiempoInicioEstado}|${Math.round((resta(m, m.ses?.tiempoInicioEstado) || 0))}`, comer: `comer|${m.comida?.ini}` });
async function ponerAlarmas(m) {
    if (m.id === SUPER) { await Promise.all(['limite', 'dosmin', 'comer'].map(n => chrome.alarms.clear(n))); return; }
    const t = Date.now(), r = m.ses?.desconectadoEn ? null : resta(m, t), k = claves(m);
    const pon = (n, ms) => ms === null ? chrome.alarms.clear(n) : chrome.alarms.create(n, { when: Math.max(t + 300, ms) });
    await pon('limite', r === null || yaAvise(m, k.limite) ? null : t + Math.max(0, r) * 1000);
    await pon('dosmin', r === null || r <= 5 || yaAvise(m, k.dosmin) ? null : t + Math.max(0, r - 120) * 1000);
    await pon('comer', !m.comida || m.comida.fin < t || yaAvise(m, k.comer) || OMT.enPausa(m.ses) || m.ses?.tiemposAcumulados?.food >= 60 ? null : m.comida.ini);
}
const marcar = (id, k) => enSerie(async () => { const m = await espejo(id); m.avisado = { ...(m.avisado || {}), [k.split('|')[0]]: k }; await ponerEspejo(m); });
chrome.alarms.onAlarm.addListener(async (a) => {
    if (a.name === 'cola') return mandar();
    if (a.name === 'huellas') return mandarHuellas();
    if (a.name === 'actualizar') return revisarActualizacion();
    if (a.name === 'esperar') return revisarEspera();
    const id = await lee('agenteId'); if (!id) return;
    if (a.name === 'limite') return seAcabo(id);
    const m = await espejo(id), t = Date.now(), k = claves(m)[a.name]; if (!k || yaAvise(m, k)) return;
    if (a.name === 'dosmin') {
        const r = resta(m, t); if (r === null || r <= 5 || r > 125 || m.ses.desconectadoEn) return ponerAlarmas(m);
        await marcar(id, k); avisar('dosmin', `Te quedan ${OMT.durS(Math.round(r))} de ${DE[m.ses.estadoActivo]}`, `Vuelve antes de las ${OMT.hms(Math.round(t + r * 1000))}.`, 'warn', true);
    }
    if (a.name === 'comer' && m.comida && t >= m.comida.ini - 1000 && t < m.comida.fin && !OMT.enPausa(m.ses) && !(m.ses?.tiemposAcumulados?.food >= 60) && await enTouchpoint(id)) {
        await marcar(id, k); avisar('comer', 'Ya te toca comer', `De ${OMT.hhmm(m.comida.ini)} a ${OMT.hhmm(m.comida.fin)}.`, 'food'); // sin sonido: puedes estar en una llamada
    }
});
async function seAcabo(id) {
    if (id === SUPER) return; // nunca se desconecta al supervisor
    // Si el supervisor ya terminó la pausa o le dio más tiempo, aquí se nota antes de sacarlo
    const t = Date.now(), r = await leerVarios([`sesiones_activas/${id}`, 'config/global', `operadores/${id}`]);
    if (r) await enSerie(async () => {
        const n = { ...await lee('cache', {}), global: r['config/global'], operador: r[`operadores/${id}`], operadorId: id }, m = await espejo(id), s = r[`sesiones_activas/${id}`]; await L.set({ cache: n });
        if (s && esDe(s.fecha) && await alDia(id, t)) m.ses = s;
        await ponerEspejo(m);
    });
    const m = await espejo(id), q = resta(m), k = claves(m).limite; if (q === null || q > 1 || m.ses.desconectadoEn || yaAvise(m, k)) return ponerAlarmas(m);
    await marcar(id, k); const de = DE[m.ses.estadoActivo];
    if (m.cfg.expulsa) { avisar('limite', `Se acabó tu tiempo de ${de}`, 'Te desconecté de Touchpoint. El tiempo sigue contando hasta que vuelvas a entrar.', 'danger', true); expulsar(id); }
    else avisar('limite', `Se acabó tu tiempo de ${de}`, 'Vuelve a ponerte Disponible.', 'danger', true);
}
async function expulsar(id) {
    if (id === SUPER) return;
    anotar(id, null, 'EXPULSION_SISTEMA');
    const orden = (t) => chrome.tabs.sendMessage(t, { action: 'FORZAR_LOGOUT' });
    const todas = async () => (await chrome.tabs.query({ url: SITIOS })).forEach(t => orden(t.id).catch(() => {}));
    const tab = await obtenerTab(id); if (tab) orden(tab).catch(todas); else todas();
}
/** Aviso en la barrita + notificación de Windows */
async function avisar(clave, titulo, texto, tono = 'warn', sonido = false, mas = {}) {
    const tab = await obtenerTab(await lee('agenteId'));
    if (tab) chrome.tabs.sendMessage(tab, { action: 'AVISO', clave, titulo, texto, tono, sonido, ...mas }).catch(() => {});
    try { chrome.notifications.create('t-' + clave, { type: 'basic', iconUrl: 'iconos/128.png', title: titulo, message: texto, silent: true, priority: 2 }, () => void chrome.runtime.lastError); } catch (e) {}
}
chrome.notifications?.onClicked.addListener(async (n) => {
    chrome.notifications.clear(n);
    // Un mensaje del chat: abre la burbuja en la pestaña donde llegó, en esa conversación
    const chat = n.startsWith('chat-') ? (await lee('chatAviso', null, S)) : null;
    const tab = chat?.tab || await obtenerTab(await lee('agenteId')); if (!tab) return;
    chrome.tabs.update(tab, { active: true }).then(t => chrome.windows.update(t.windowId, { focused: true })).catch(() => {});
    if (chat) chrome.tabs.sendMessage(tab, { action: 'CHAT_ABRIR', a: chat.a, sala: chat.sala }).catch(() => {});
});
/** Mensaje del chat cuando Touchpoint no está a la vista: notificación de Windows (sin sonido, la burbuja ya sonó) */
async function avisarChat(q, tab) {
    if (!tab?.id) return;
    const t = String(q.titulo || 'Mensaje nuevo').slice(0, 80), m = String(q.texto || '').slice(0, 180);
    await S.set({ chatAviso: { tab: tab.id, a: q.a === 'avisos' ? 'avisos' : q.a === 'sala' ? 'sala' : 'pendiente', sala: String(q.sala || '').slice(0, 80) } });
    try { chrome.notifications.create('chat-' + Date.now(), { type: 'basic', iconUrl: 'iconos/128.png', title: t, message: m || 'Tienes un mensaje en el chat del equipo', silent: true, priority: 2 }, () => void chrome.runtime.lastError); } catch (e) {}
}

// =====================================================================
// 7. TURNOS DE COMIDA Y BAÑO: quién está fuera ahora mismo
// =====================================================================
// Valores por defecto; el supervisor los cambia en el panel (Ajustes → Personas fuera a la vez)
const TURNOS_DEF = { activo: true, bano: 2, comida: 1, calidad: 0, margenComida: 5 };
const VIGENTE_MIN = { bath: 30, quality: 90 }; // una pausa más larga que esto se considera dato viejo
// Los operadores cambian poco: se guardan 30 min para ahorrar lecturas
async function catalogo() {
    const g = await lee('catTurnos', null, S); if (g && Date.now() - g.ts < 30 * MIN) return g;
    const nuevo = { ts: Date.now(), ops: Object.fromEntries((await listar('operadores')).map(o => [o.id, { nombre: o.nombre || o.id, corto: o.nombreCorto || '', limites: o.limites || {} }])) };
    await S.set({ catTurnos: nuevo }); return nuevo;
}
const nombreCorto = (n) => {
    const p = String(n || '').trim().split(/\s+/), cap = (x) => x ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : ''; // "APELLIDO APELLIDO NOMBRE(S)" → "Nombre Apellido"
    return p.length >= 3 ? cap(p[2]) + ' ' + cap(p[0]) : p.map(cap).join(' ');
};
async function ocupacion(yo) {
    const [sesiones, cat, cfgSnap] = await Promise.all([listar('sesiones_activas'), catalogo(), getDoc('config', 'global')]);
    const cfg = cfgSnap.exists ? cfgSnap.datos : {}, limites = cfg.limites || {}, t = { ...TURNOS_DEF, ...(cfg.turnos || {}) }, ahora = Date.now(), fuera = { food: [], bath: [], quality: [] };
    sesiones.forEach(s => {
        const k = s.estadoActivo; if (s.id === yo || s.id === SUPER || !esDe(s.fecha) || !fuera[k] || !s.tiempoInicioEstado) return;
        const op = cat.ops[s.id] || { nombre: s.id, limites: {} }, corre = OMT.lleva(s.tiempoInicioEstado, ahora), le = +(op.limites[LIM[k]] || limites[LIM[k]] || (k === 'food' ? 30 : 15)) * 60 - (s.tiemposAcumulados?.[k] || 0);
        const p = { nombre: op.corto || nombreCorto(op.nombre), inicio: s.tiempoInicioEstado, restanSeg: le - corre, vuelve: s.tiempoInicioEstado + le * 1000 }; // vuelve: la hora a la que se le acaba
        if (k === 'food' ? p.restanSeg > t.margenComida * 60 : corre < VIGENTE_MIN[k] * 60) fuera[k].push(p); // si le quedan pocos minutos de comida ya no cuenta
    });
    Object.values(fuera).forEach(l => l.sort((a, b) => a.inicio - b.inicio));
    return { activo: t.activo !== false, fuera, max: { food: +t.comida, bath: +t.bano, quality: +t.calidad }, margenComidaMin: +t.margenComida };
}
// "Avísame": pregunta cada medio minuto hasta que haya lugar
async function esperar(cat) { if (cat) { await L.set({ espera: { cat, ts: Date.now() } }); chrome.alarms.create('esperar', { delayInMinutes: .5, periodInMinutes: .5 }); } else { await L.remove('espera'); chrome.alarms.clear('esperar'); } }
async function revisarEspera() {
    const e = await lee('espera'), id = await lee('agenteId'); if (!e || !id || Date.now() - e.ts > 90 * MIN) return esperar(null);
    const oc = await ocupacion(id).catch(() => null); if (!oc) return;
    if (oc.activo && oc.max[e.cat] && oc.fuera[e.cat].length >= oc.max[e.cat]) return;
    await esperar(null); avisar('lugar', e.cat === 'food' ? 'Ya puedes salir a comer' : 'Ya hay lugar en el baño', 'Se acaba de desocupar.', 'ok');
}

// =====================================================================
// 8. PESTAÑAS Y PULSO ("la extensión está viva y ve Touchpoint")
// =====================================================================
async function guardarTab(id, tab) { const t = await lee('tabsActivas', {}, S); if (t[id] !== tab) await S.set({ tabsActivas: { ...t, [id]: tab } }); }
const obtenerTab = async (id) => (await lee('tabsActivas', {}, S))[id];
async function borrarTab(id) { const t = await lee('tabsActivas', {}, S); delete t[id]; await S.set({ tabsActivas: t }); }
const enTouchpoint = async (id) => { const t = (await lee('tabTP', {}, S))[id]; return !!t && Date.now() - t.ts < PESTANA_VIVA_MS; };

// Con dos pestañas de Touchpoint abiertas, la que NO tiene sesión no debe pisar a la que sí
const PESTANA_VIVA_MS = 150000;
async function recibirPulso(agenteId, diag, tabId) {
    if (!agenteId) return;
    const tabTP = await lee('tabTP', {}, S), buena = tabTP[agenteId];
    if (diag.touchpoint) {
        if (tabId !== undefined) { await S.set({ tabTP: { ...tabTP, [agenteId]: { tabId, ts: Date.now() } } }); await guardarTab(agenteId, tabId); }
    } else if (buena && buena.tabId !== tabId && Date.now() - buena.ts < PESTANA_VIVA_MS) {
        if (await chrome.tabs.get(buena.tabId).then(() => true, () => false)) return; // la otra pestaña sigue con sesión
    }
    await enviarPulso(agenteId, diag);
    if (diag.touchpoint) { await revisarSalida(agenteId, diag); decirAjustes(agenteId); }
    refrescar(); mandar();
}
async function enviarPulso(agenteId, diag, forzar = false) {
    if (!agenteId) return;
    const firma = JSON.stringify([!!diag.touchpoint, !!diag.botonSalida, diag.estado || null, diag.estadoTP || '', diag.llamada ?? null]);
    const todos = await lee('ultimoPulso', {}, S), prev = todos[agenteId];
    if (!forzar && prev && prev.firma === firma && Date.now() - prev.ts < PULSO_MIN_MS) return;
    await S.set({ ultimoPulso: { ...todos, [agenteId]: { firma, ts: Date.now() } } });
    const u = await lee('actualizacion', {});
    await setDoc('extension_estado', agenteId, {
        ultimoPulso: Date.now(), version: VERSION, pc: await estaPC(),
        ...(u.version && u.version !== VERSION ? { enCarpeta: u.version } : {}), // ya hay otra en la carpeta de red y falta que se ponga
        touchpoint: !!diag.touchpoint,       // ¿está dentro de Touchpoint con sesión iniciada?
        botonSalida: !!diag.botonSalida,     // ¿encuentra el botón para desconectarlo?
        estado: diag.estado || 'trabajando', // lo que la extensión entendió (bath/food/quality/trabajando/sin_sesion)
        estadoTP: diag.estadoTP || '',       // texto tal cual de Touchpoint (ej. "Disponible")
        enLlamada: diag.llamada ?? null      // true, false o null = no se sabe (no encuentra la pestaña Interactions). En llamada el chat no suena, solo avisa con lo visual
    });
}

// =====================================================================
// 8c. SALIDAS FALSAS
// Cerrar una pestaña de Touchpoint no siempre es salirse: puede tener otra con su sesión abierta, o la cerró alguien en otra PC
// que todavía trae su ID. Antes de anotar la salida se les pregunta a las demás pestañas; y si de todos modos quedó una salida,
// la pestaña que nunca perdió su sesión la corrige.
// =====================================================================
/** La pestaña de Touchpoint que sigue con la sesión de este ID, sin contar una. 0 si no hay. La que no contesta en segundo y medio no cuenta */
async function otraConSesion(id, menos) {
    const T = (await chrome.tabs.query({ url: SITIOS })).filter(t => t.id !== menos); if (!T.length) return 0;
    const R = await Promise.all(T.map(t => Promise.race([chrome.tabs.sendMessage(t.id, { action: 'HAY_SESION', agenteId: id }).then(r => r === true ? t.id : 0, () => 0), new Promise(x => setTimeout(x, 1500, 0))])));
    return R.find(Boolean) || 0;
}
/** Llegó señal de una pestaña con sesión, pero la sesión dice que está fuera. Si esa pestaña ya estaba dentro antes de la salida, la salida no cuenta.
 *  Cuando le picó a "Cerrar sesión" no basta con que otra pestaña se vea abierta (puede haberse quedado la pantalla): hace falta que después le entre una llamada o cambie de estado. */
async function revisarSalida(id, diag) {
    const m = await espejo(id), s = m.ses, salida = salidaDe(s); if (!salida || !diag.desde || diag.desde >= salida || Date.now() - salida < 40000) return;
    if (m.turno?.salida && salida > m.turno.salida - 10 * MIN) return; // se fue al terminar su turno: una pantalla olvidada en otra PC no lo regresa
    if (!['pestana', 'chrome'].includes(s.origenSalida) && !(diag.llamadaDesde > salida)) return;
    return anotar(id, LIM[diag.estado] ? diag.estado : null, 'NORMAL', Date.now(), { desde: diag.desde });
}

// =====================================================================
// 8b. CHECADAS DE HUELLA (solo el supervisor)
// huella.js las lee de la Lanzadera de la intranet cuando el supervisor abre SU tabla de asistencia.
// Cada checada queda como un registro HUELLA con su ID; el nombre del registro lleva el día y las horas,
// así que leerla dos veces no la repite, y si la salida cambia se guarda otra (Mi tiempo usa la más nueva).
// =====================================================================
const INTRANET = /^https?:\/\/10\.202\.79\.10\/Intranet\/Administrativos\/Shutlle\//i, HORA = /^\d{2}:\d{2}:\d{2}$/;
const msDe = (dia, h) => { const [a, m, d] = dia.split('-').map(Number), [hh, mm, ss] = h.split(':').map(Number); return new Date(a, m - 1, d, hh, mm, ss).getTime(); };
async function recibirHuellas(q, url) {
    if (q.agenteId !== SUPER || !INTRANET.test(url || '') || !Array.isArray(q.dias)) return;
    const hechas = await lee('huellas', {}), desde = Date.now() - 62 * 86400000, nuevas = [];
    for (const x of q.dias.slice(0, 62)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(x?.dia || '') || !HORA.test(x.entrada || '') || (x.salida && !HORA.test(x.salida))) continue;
        const ini = msDe(x.dia, x.entrada), fin = x.salida ? msDe(x.dia, x.salida) : ini;
        if (!(ini > desde) || ini > Date.now() + MIN || fin < ini) continue;
        const id = `huella-${SUPER}-${x.dia}-${x.entrada.replace(/:/g, '')}-${x.salida ? x.salida.replace(/:/g, '') : 'x'}`;
        if (hechas[x.dia] === id) continue;
        nuevas.push({ dia: x.dia, id, datos: { asesor_id: SUPER, asesor_nombre: 'Supervisor', tipo_evento: 'HUELLA', estado: 'Checada de huella',
            duracion_segundos: Math.round((fin - ini) / 1000), inicio: ini, fin, fecha: { _ts: ini } } });
    }
    await L.set({ huellasVistas: { ts: Date.now(), dias: q.dias.length, nuevas: nuevas.length } });
    if (!nuevas.length) return;
    await enSerie(async () => { const pend = (await lee('huellasPend', [])).filter(p => !nuevas.some(n => n.dia === p.dia)); await L.set({ huellasPend: [...pend, ...nuevas].slice(-120) }); });
    return mandarHuellas();
}
let mandandoHuellas = null;
function mandarHuellas() {
    return mandandoHuellas ||= (async () => {
        for (;;) {
            const p = (await lee('huellasPend', []))[0]; if (!p) break;
            const r = await api(':commit', 'POST', { writes: [{ update: { name: `${RAIZ}/registros_tiempos/${p.id}`, fields: campos(p.datos) }, currentDocument: { exists: false } }] });
            const ya = r.ok || r.status === 409; // 409: ya estaba guardada
            if (!ya && !(r.mal && (p.fallas = (p.fallas || 0) + 1) >= 3)) { // sin red, o la base la rechazó menos de 3 veces: se intenta otra vez en 5 minutos
                await enSerie(async () => L.set({ huellasPend: (await lee('huellasPend', [])).map(x => x.id === p.id ? p : x) }));
                chrome.alarms.create('huellas', { delayInMinutes: 5 }); return;
            }
            await enSerie(async () => {
                await L.set({ huellasPend: (await lee('huellasPend', [])).filter(x => x.id !== p.id) });
                if (ya) await L.set({ huellas: { ...await lee('huellas', {}), [p.dia]: p.id }, huellasOk: Date.now() });
                else { console.error('Tracker: la base no aceptó la checada', p); await L.set({ huellasError: { ts: Date.now(), dia: p.dia } }); }
            });
        }
        chrome.alarms.clear('huellas');
    })().catch(e => console.error('Tracker, huellas:', e)).finally(() => { mandandoHuellas = null; });
}

// =====================================================================
// 9. MENSAJES
// =====================================================================
const HACER = {
    CAMBIAR: (q, tab) => { if (tab) guardarTab(q.agenteId, tab.id); return anotar(q.agenteId, q.estado, 'NORMAL', q.ts, q.desde ? { desde: q.desde } : {}); },
    SALIR: (q) => { enviarPulso(q.agenteId, { touchpoint: false, botonSalida: false, estado: 'sin_sesion', estadoTP: 'Cerró sesión' }, true); return anotar(q.agenteId, null, 'LOGOUT_MANUAL', q.ts, { origen: 'boton' }); },
    PAUSA_NO_PERMITIDA: (q) => { if (q.agenteId === SUPER) return; const t = Date.now(); return anotarRegistro(q.agenteId, { tipo_evento: 'PAUSA_NO_PERMITIDA', estado: q.estado, duracion_segundos: 0, inicio: t, fin: t }, t); },
    PULSO: (q, tab) => recibirPulso(q.agenteId, q.diag || {}, tab?.id),
    HUELLAS: (q, tab, de) => recibirHuellas(q, de?.url || tab?.url),
    CHAT_AVISO: (q, tab) => avisarChat(q, tab)
};
const PREGUNTAR = {
    HOLA: async () => VERSION, // la página comprueba que background.js sea de su misma versión
    OCUPACION: (q) => ocupacion(q.agenteId).catch(() => null),
    ESPERAR: async (q) => { chrome.notifications?.clear('t-lugar'); await esperar(q.cat || null); return true; },
    REFRESCAR: async (q) => { await refrescar(q.nivel || 1); return true; },
    ACTUALIZAR: () => revisarActualizacion(true),
    VALIDAR: async (q) => { if (q.id === SUPER) return 'ok'; const o = await getDoc('operadores', q.id); return o.error ? 'sin_red' : (o.exists ? 'ok' : 'no'); }
};
chrome.runtime.onMessage.addListener((q, de, responder) => {
    if (HACER[q.action]) { responder(true); HACER[q.action](q, de.tab, de); return; }
    if (PREGUNTAR[q.action]) { PREGUNTAR[q.action](q).then(responder, () => responder(null)); return true; }
});
chrome.tabs.onRemoved.addListener(async (tabId) => {
    const ts = Date.now(), t = await lee('tabsActivas', {}, S), id = Object.keys(t).find(k => t[k] === tabId); if (!id) return;
    const otra = await otraConSesion(id, tabId); if (otra) return guardarTab(id, otra); // sigue dentro en otra pestaña: no se salió
    anotar(id, null, 'LOGOUT_MANUAL', ts, { origen: 'pestana' });
    enviarPulso(id, { touchpoint: false, botonSalida: false, estado: 'sin_sesion', estadoTP: 'Cerró Touchpoint' }, true);
    await borrarTab(id);
});
L.onChanged.addListener((c) => { if (c.agenteId) enSerie(() => L.remove(['mia', 'espera'])).then(() => c.agenteId.newValue && refrescar(2)); });
self.addEventListener('online', () => mandar());

// Cerró Chrome de golpe o apagó la PC: no dio tiempo de registrar la salida. Al volver a abrir Chrome se anota con la última hora en que se le vio.
async function cerroDeGolpe() {
    const { agenteId: id, diag, cerro } = await L.get(['agenteId', 'diag', 'cerro']); if (!id || !diag?.touchpoint || diag.agenteId !== id || isoLocal(diag.ts) !== isoLocal()) return;
    const m = await espejo(id); if (!m.ses?.tiempoInicioEstado || m.ses.desconectadoEn) return;
    return anotar(id, null, 'LOGOUT_MANUAL', Math.max(cerro >= diag.ts ? cerro : diag.ts, m.ses.tiempoInicioEstado + 1000), { deducido: true, origen: 'chrome' });
}

// =====================================================================
// 10. SE ACTUALIZA SOLA
// Chrome lee la extensión directo de la carpeta de red. Cada 10 minutos se compara la versión que está
// corriendo con la de la carpeta; si es otra y ya se copió completa, se recarga. Nunca durante una pausa.
// =====================================================================
async function revisarActualizacion(aMano = false) {
    if (ATRASADO) return recargar();
    const antes = await lee('actualizacion', {}), fin = async (estado, version) => { await L.set({ actualizacion: { ...antes, estado, version, ts: Date.now() } }); return { estado, version, tengo: VERSION }; };
    const c = await OMT.carpeta(), v = c?.version; if (!c) return fin('sin_carpeta', VERSION);
    if (v === VERSION) return fin('al_dia', VERSION);
    if (!c.completa) { chrome.alarms.create('actualizar', { delayInMinutes: 1, periodInMinutes: 10 }); return fin('copiando', v); }
    const m = await lee('mia'); if (OMT.enPausa(m?.ses) && m.dia === isoLocal()) { chrome.alarms.create('actualizar', { delayInMinutes: 1, periodInMinutes: 10 }); return fin('en_pausa', v); }
    const veces = antes.probada === v && Date.now() - (antes.desde || 0) < 60 * MIN ? antes.veces || 0 : 0;
    if (veces >= 3 && !aMano) return fin('fallo', v); // ya se intentó tres veces en una hora: no dar vueltas
    await serie; await L.set({ actualizacion: { estado: 'recargando', version: v, probada: v, veces: veces + 1, desde: veces ? antes.desde : Date.now(), ts: Date.now() } });
    setTimeout(() => chrome.runtime.reload(), 250);
    return { estado: 'recargando', version: v, tengo: VERSION };
}
/** Vuelve a cargar la extensión. Como mucho 3 veces por hora para la misma versión: que nunca se quede dando vueltas. */
async function recargar() {
    const v = MANIFIESTO.version, r = await lee('recarga', {}), n = r.v === v && Date.now() - r.ts < 60 * MIN ? r.n : 0; if (n >= 3) return { estado: 'fallo', version: v, tengo: VERSION };
    await L.set({ recarga: { v, n: n + 1, ts: n ? r.ts : Date.now() } }); setTimeout(() => chrome.runtime.reload(), 250); return { estado: 'recargando', version: v, tengo: VERSION };
}
async function arrancar() {
    if (ATRASADO && (await lee('recarga'))?.v === MANIFIESTO.version && (await lee('recarga')).n <= 3) await new Promise(x => setTimeout(x, 1500)); // se está recargando
    if (!await chrome.alarms.get('actualizar')) chrome.alarms.create('actualizar', { delayInMinutes: 2, periodInMinutes: 10 });
    const u = await lee('actualizacion', {}); if (u.version !== VERSION || u.estado !== 'al_dia') await L.set({ actualizacion: { ...u, estado: 'al_dia', version: VERSION, ts: Date.now() } });
    refrescar(2); mandar(); mandarHuellas();
}
// Al instalarse o actualizarse entra a las pestañas de Touchpoint que ya estaban abiertas, sin recargarlas
chrome.runtime.onInstalled.addListener(async () => {
    const antes = await lee('version'); await L.set({ instalada: isoLocal(), version: VERSION, ...(antes !== VERSION ? { estrena: { de: antes, a: VERSION, ts: Date.now() } } : {}) });
    await arrancar();
    for (const t of await chrome.tabs.query({ url: SITIOS })) chrome.scripting.executeScript({ target: { tabId: t.id }, files: MANIFIESTO.content_scripts[0].js }).catch(() => {});
});
chrome.runtime.onStartup.addListener(async () => { await cerroDeGolpe(); arrancar(); });
// Por si la apagan y la prenden en chrome://extensions, que no avisa con ninguno de los dos eventos de arriba
setTimeout(() => chrome.alarms.get('actualizar').then(a => { if (!a) arrancar(); }), 3000);
