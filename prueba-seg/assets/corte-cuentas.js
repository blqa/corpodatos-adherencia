// =====================================================================
// MI CORTE: las cuentas. De las hojas que el Excel sube a "operaciones" saca el corte de cada asesor.
// Son las mismas reglas de modCorte (CORTE_SEM y CORTE_QNA de OMT Control):
//   - Semana de lunes a domingo. Faltas = F + los accesos tardíos que pasan del límite de la quincena. Retardos = R.
//   - Lo que debe = (8 h − tiempo conectado, sumando los días A y R de la semana; si sobra, cuenta 0) + comida de más + baño de más.
//   - Quincena: del 1 al 15 y del 16 al último día. Acceso tardío = R de más de 15 minutos.
// No se leen CORTE_SEM ni CORTE_QNA para la semana que corre: solo cambian cuando se pica su botón, y se suben hasta la siguiente rutina.
// ADH_SEM y ASISTENCIA sí van al día en cada RUTINA DIARIA. Solo cálculos: aquí no se lee ni se escribe en Firebase.
// =====================================================================
export const VERSION = 1;
const pad = (n) => String(n).padStart(2, '0');
const deIso = (k) => new Date(k + 'T12:00:00');
export const isoF = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const masDias = (k, n) => { const d = deIso(k); d.setDate(d.getDate() + n); return isoF(d); };
export const lunesDe = (k) => masDias(k, -((deIso(k).getDay() + 6) % 7));
export const rango = (a, b) => { const L = []; for (let k = a; k <= b && L.length < 40; k = masDias(k, 1)) L.push(k); return L; };
export function quincenaDe(k) { const [a, m, d] = k.split('-').map(Number), ym = k.slice(0, 7); return d <= 15 ? { del: `${ym}-01`, al: `${ym}-15` } : { del: `${ym}-16`, al: `${ym}-${new Date(a, m, 0).getDate()}` }; }

// ---------- Leer lo que sube el Excel: textos como se ven en la celda ----------
/** { c, f: [[renglón, [[columna, texto, estilo]], fecha]] } → t(renglón, columna) y los renglones con su fecha */
function leer(s) {
    const R = new Map(), fechas = new Map();
    (s?.f || []).forEach(([r, cs, fecha]) => { R.set(r, new Map(cs.map(([c, t]) => [c, String(t ?? '').trim()]))); if (fecha) fechas.set(r, fecha); });
    const t = (r, c) => R.get(r)?.get(c) || '', donde = (r, x) => { for (const [c, v] of R.get(r) || []) if (v.toLowerCase() === x.toLowerCase()) return c; return 0; };
    return { hay: R.size > 0, t, donde, filas: [...R.keys()].sort((a, b) => a - b), fechas };
}
/** "26:27:19" o "8:05" → segundos. null si no es un tiempo */
export const segDe = (t) => { const m = /^(-?)(\d+):(\d{2})(?::(\d{2}))?/.exec(String(t || '').trim()); return m ? (m[1] ? -1 : 1) * (+m[2] * 3600 + +m[3] * 60 + +(m[4] || 0)) : null; };
/** "28/12/2026" → "2026-12-28" */
const fechaDe = (t) => { const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t || ''); return m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : ''; };
const num = (t) => { const v = parseFloat(String(t || '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
const plano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** A qué hora entra según el ROL: "7 a 15", "GUARDIA 9 a 17", "2 a 10" (= 14:00). En segundos del día, o null */
function entradaRol(t) { const m = /^\s*(\d{1,2})(?::(\d{2}))?/.exec(String(t || '').replace(/^\s*GUARDIA/i, '')); if (!m || +m[1] > 23) return null; let h = +m[1]; if (h < 7) h += 12; return h * 3600 + +(m[2] || 0) * 60; }

function reglasDe(cfg) {
    const H = leer(cfg), v = {}; H.filas.forEach(r => { const k = plano(H.t(r, 2)), n = num(H.t(r, 3)); if (k && n !== null) v[k] = n; });
    const de = (k, x) => v[plano(k)] ?? x;
    return { ret: de('Corte: retardos permitidos por semana', 1), acc: de('Corte: accesos tardíos permitidos por quincena', 3), tolAcc: de('Corte: minutos de tolerancia de acceso', 15), tolAde: de('Corte: minutos de adeudo que se perdonan', 0),
        com: de('Comida permitida por día (minutos)', 45), ban: de('Baño permitido por día (minutos)', 15), jor: de('Jornada diaria (horas)', 8) };
}

/** Lo que debe en la semana. neto: con signo; negativo es que le sobró tiempo conectado */
export const adeudoDe = (s) => s.neto === null ? null : Math.max(0, s.neto) + s.com + s.ban;

/**
 * hojas: { ADH_SEM, CATALOGO, CONFIG, HOY, ROL, CORTE_SEM, CORTE_QNA } del mes que se acaba de subir
 * asistencias: las hojas ASISTENCIA de este mes y del pasado · previos: { ID: lo que ya tenía en mi_corte }
 * Devuelve { hasta, docs: { ID: corte }, avisos: [texto] }. Sin datos suficientes, docs viene vacío.
 */
export function repartir({ hojas, asistencias = [], previos = {}, hecho }) {
    const avisos = [], cat = leer(hojas.CATALOGO), adh = leer(hojas.ADH_SEM), hoy = leer(hojas.HOY), rol = leer(hojas.ROL), reglas = reglasDe(hojas.CONFIG), J = reglas.jor * 3600;
    const gente = cat.filas.filter(r => r > 4 && cat.t(r, 3) && /^\w+$/.test(cat.t(r, 2)) && plano(cat.t(r, 10)) === 'activo')
        .map(r => ({ id: cat.t(r, 2).toUpperCase(), xoc: cat.t(r, 3).toUpperCase(), nombre: cat.t(r, 5), ent: segDe(cat.t(r, 6)) }));
    if (!gente.length) return { hasta: '', docs: {}, avisos: ['No pude leer el CATALOGO que subió el Excel.'] };

    // ---------- Códigos de asistencia: { fecha: { XOC: 'A' } } ----------
    const cod = {};
    const calendario = (s, pon) => { const H = leer(s), cols = [...Array(60).keys()].filter(c => c > 2 && H.t(1, c)); H.filas.forEach(r => { const k = H.fechas.get(r); if (k) cols.forEach(c => { const v = H.t(r, c); if (v) pon(k, H.t(1, c).toUpperCase(), v); }); }); };
    asistencias.forEach(s => calendario(s, (k, x, v) => { (cod[k] ||= {})[x] = v.toUpperCase(); }));
    const turnos = {}; calendario(hojas.ROL, (k, x, v) => { (turnos[k] ||= {})[x] = v; });

    // ---------- ADH_SEM: una semana, con el total exacto y las horas de cada día ----------
    const cDel = adh.donde(2, 'Del'), del = cDel ? fechaDe(adh.t(2, cDel + 1)) : '', A = {}, cc = (x) => adh.donde(5, x), C = { xoc: cc('XOC'), fir: cc('Tiempo firmado'), com: cc('Excedente comida'), ban: cc('Excedente baño'), asi: adh.donde(3, 'Asistencia'), hor: adh.donde(3, 'Horas firmadas por día') };
    if (del && Object.values(C).every(Boolean)) adh.filas.forEach(r => {
        const x = adh.t(r, C.xoc).toUpperCase(); if (r < 6 || !x) return;
        const horas = rango(del, masDias(del, 6)).map((k, i) => { const v = adh.t(r, C.asi + i).toUpperCase(); if (v) (cod[k] ||= {})[x] = v; return num(adh.t(r, C.hor + i)) || 0; });
        A[x] = { fir: segDe(adh.t(r, C.fir)), com: segDe(adh.t(r, C.com)) || 0, ban: segDe(adh.t(r, C.ban)) || 0, horas };
    });
    if (!Object.keys(A).length) avisos.push('No pude leer la hoja Adherencia semanal: el tiempo que deben no se actualizó.');

    // Hasta qué día hay datos: el último en que por lo menos la mitad ya tiene código (lo que se llena por adelantado no cuenta)
    const tope = String(hecho || '').slice(0, 10) || '9999', hasta = Object.keys(cod).filter(k => k <= tope && gente.filter(g => cod[k][g.xoc]).length * 2 >= gente.length).sort().pop() || '';
    if (!hasta) return { hasta: '', docs: {}, avisos: [...avisos, 'El Excel todavía no trae asistencia de este mes.'] };
    const sem = lunesDe(hasta), dom = masDias(sem, 6), q = quincenaDe(hasta);
    if (del && del !== sem) avisos.push(`La hoja ADH_SEM está viendo otra semana (del ${del.split('-').reverse().join('/')}). Deja vacía su celda C2 para que salga lo que deben.`);

    // ---------- El último día trabajado, con su hora de entrada y excedentes exactos (hoja HOY) ----------
    const U = {}; hoy.filas.forEach(r => { const x = hoy.t(r, 2).toUpperCase(), k = fechaDe(hoy.t(r, 8)); if (r > 5 && x && k) U[x] = { k, ent: segDe(hoy.t(r, 10)), com: segDe(hoy.t(r, 11)) || 0, ban: segDe(hoy.t(r, 12)) || 0 }; });

    // ---------- CORTE_SEM: el corte oficial de la semana que eligió en el Excel, con minutos ----------
    const cs = leer(hojas.CORTE_SEM), csDel = fechaDe(cs.t(2, 17)), csTxt = cs.t(4, 2), csHasta = /semana completa/i.test(csTxt) ? masDias(csDel || '2000-01-01', 6) : fechaDe(csTxt), CS = {};
    if (csDel) cs.filas.forEach(r => { const id = cs.t(r, 2).toUpperCase(); if (r > 5 && id) CS[id] = { f: num(cs.t(r, 4)) || 0, r: num(cs.t(r, 5)) || 0, debe: segDe(cs.t(r, 8)) || 0, com: segDe(cs.t(r, 9)) || 0, ban: segDe(cs.t(r, 10)) || 0, limpia: /^semana limpia/i.test(cs.t(r, 15)) }; });
    // Minutos de cada acceso, como los escribe CORTE_QNA: "20/12 (+30m)"
    const cq = leer(hojas.CORTE_QNA), QM = {}; cq.filas.forEach(r => { const id = cq.t(r, 2).toUpperCase(); if (r > 5 && id) [...cq.t(r, 6).matchAll(/(\d{2})\/(\d{2}) \(\+(\d+)m\)/g)].forEach(m => { (QM[id] ||= {})[`${m[2]}-${m[1]}`] = +m[3]; }); });

    const docs = {};
    gente.forEach(g => {
        const x = g.xoc, antes = previos[g.id] || {}, c = (k) => cod[k]?.[x] || '', saber = { ...(antes.tarde || {}) }; // saber: con cuántos segundos de diferencia entró cada día (de las rutinas de antes)
        const u = U[x]; if (u && u.ent !== null) { const e = entradaRol(turnos[u.k]?.[x]) ?? g.ent; if (e !== null) saber[u.k] = Math.round(u.ent - e); }
        const tarde = (k) => saber[k] ?? (QM[g.id]?.[k.slice(5)] !== undefined ? QM[g.id][k.slice(5)] * 60 : undefined);
        const accesos = (z) => rango(z.del, z.al).filter(k => c(k) === 'R' && (tarde(k) === undefined || tarde(k) > reglas.tolAcc * 60));
        const faltaAcc = (k) => { const L = accesos(quincenaDe(k)), i = L.indexOf(k); return i >= reglas.acc; };
        /** Faltas y retardos de una semana, de sus códigos */
        const contar = (s) => { const D = rango(s.del, s.al), fa = D.filter(faltaAcc); s.faltas = D.filter(k => c(k) === 'F').length + fa.length; s.faltasAcc = fa; s.retardos = D.filter(k => c(k) === 'R').length; return s; };
        const cierra = (s) => { const a = adeudoDe(s); s.debeMal = a !== null && a > reglas.tolAde * 60; s.limpia = !s.faltas && s.retardos <= reglas.ret && !s.debeMal; return s; };

        // ---------- La semana ----------
        const a = del === sem ? A[x] : null, previa = antes.semana?.del === sem ? antes.semana : null, dias = {}, trabajo = [];
        rango(sem, dom).forEach((k, i) => {
            const d = { c: c(k) }, p = previa?.dias?.[k], h = a?.horas[i] || 0; if (!d.c && !h) return;
            if (h) { d.h = h; trabajo.push(k); if (p && p.h === h) ['con', 'com', 'ban'].forEach(z => { if (p[z] !== undefined) d[z] = p[z]; }); } // lo exacto que ya se sabía de ese día, si no lo corrigieron
            if (tarde(k) !== undefined && h) d.tar = tarde(k);
            if (u?.k === k) { d.com = u.com; d.ban = u.ban; if (u.ent !== null) d.ent = u.ent; } else if (p?.ent !== undefined && d.h === p.h) d.ent = p.ent;
            dias[k] = d;
        });
        // El Excel da el total exacto y cada día solo con dos decimales. Si falta un solo día por saber, sale de la resta
        if (a && a.fir !== null) [['con', a.fir], ['com', a.com], ['ban', a.ban]].forEach(([z, total]) => {
            const faltan = trabajo.filter(k => dias[k][z] === undefined), ya = trabajo.reduce((s, k) => s + (dias[k][z] || 0), 0);
            if (z !== 'con' && total === 0) return faltan.forEach(k => { dias[k][z] = 0; });
            if (z === 'con' && Math.abs(ya - total) > 1 && !faltan.length) return trabajo.forEach(k => { delete dias[k].con; }); // no cuadra: mejor sin segundos
            const resto = total - ya; if (faltan.length === 1 && resto >= 0 && (z !== 'con' || Math.abs(resto - dias[faltan[0]].h * 3600) <= 19)) dias[faltan[0]][z] = resto;
        });
        const S = { del: sem, al: dom, hasta, dias, neto: null, com: 0, ban: 0 };
        if (a && a.fir !== null) {
            const cuentan = trabajo.filter(k => /^[AR]$/.test(dias[k].c)), otros = trabajo.filter(k => !/^[AR]$/.test(dias[k].c)); // un día que no es A ni R no suma ni resta, aunque se haya conectado
            S.neto = cuentan.length * J - (a.fir - otros.reduce((s, k) => s + (dias[k].con ?? Math.round(dias[k].h * 3600)), 0));
            S.com = Math.max(0, a.com - otros.reduce((s, k) => s + (dias[k].com || 0), 0)); S.ban = Math.max(0, a.ban - otros.reduce((s, k) => s + (dias[k].ban || 0), 0));
        } else if (previa && previa.neto !== null) { S.neto = previa.neto; S.com = previa.com; S.ban = previa.ban; S.netoHasta = previa.netoHasta || previa.hasta; }
        cierra(contar(S));

        // ---------- La semana pasada ----------
        const semAnt = masDias(sem, -7), P0 = [antes.semana, antes.anterior].find(s => s?.del === semAnt), oficial = csDel === semAnt ? CS[g.id] : null; let P = P0 ? structuredClone(P0) : null;
        if (oficial && csHasta >= masDias(semAnt, 6) && (!P || P.hasta < P.al)) P = { del: semAnt, al: masDias(semAnt, 6), hasta: masDias(semAnt, 6), dias: P?.dias || {}, neto: oficial.debe, com: oficial.com, ban: oficial.ban, aMinutos: true };
        if (P) { // las correcciones de asistencia que se hicieron después también cuentan
            rango(P.del, P.al).forEach(k => { if (c(k)) P.dias[k] = { ...(P.dias[k] || {}), c: c(k) }; });
            if (rango(P.del, P.al).filter(c).length >= Object.keys(P.dias).length) contar(P); cierra(P);
        }

        // ---------- La quincena ----------
        const acc = accesos(q), Q = { ...q, hasta, acc: acc.map(k => ({ f: k, ...(saber[k] !== undefined ? { seg: saber[k] } : tarde(k) !== undefined ? { min: Math.round(tarde(k) / 60) } : {}) })), retardos: rango(q.del, q.al).filter(k => c(k) === 'R').length };
        Q.faltas = rango(q.del, q.al).filter(k => c(k) === 'F').length + Math.max(0, acc.length - reglas.acc);

        const viejo = masDias(hasta, -32), guarda = Object.fromEntries(Object.entries(saber).filter(([k]) => k > viejo));
        docs[g.id] = { v: VERSION, hecho, hasta, nombre: g.nombre, tarde: guarda, reglas: { ret: reglas.ret, acc: reglas.acc, tolAcc: reglas.tolAcc, com: reglas.com, ban: reglas.ban, jor: reglas.jor }, semana: S, anterior: P, quincena: Q };
        // ¿Cuadra con CORTE_SEM? Solo se puede comparar cuando los dos traen datos hasta el mismo día
        const o = csDel === sem && csHasta === hasta ? CS[g.id] : null;
        if (o && S.neto !== null && (o.f !== S.faltas || o.r !== S.retardos || Math.abs(o.debe - Math.max(0, S.neto)) >= 61 || Math.abs(o.com - S.com) >= 61 || Math.abs(o.ban - S.ban) >= 61)) avisos.push(`${g.nombre}: no cuadra con CORTE_SEM. Pica Calcular corte semanal y vuelve a subir la página.`);
    });
    return { hasta, docs, avisos, reglas };
}
