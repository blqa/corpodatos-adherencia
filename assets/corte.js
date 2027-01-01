// =====================================================================
// MI CORTE, del lado del asesor: sus retardos, sus faltas, lo que debe y si conserva su descanso.
//   - Lo oficial viene de mi_corte/{ID} (lo reparte corte-reparte.js con lo que sube el Excel) y dice hasta qué día llega.
//   - Lo de hoy viene de la misma sesión de Touchpoint que ya ve en su página. Se marca "por confirmar": manda lo del Excel.
// Se abre con el PIN de su chat: la página solo pide el ID, y cualquiera puede saberse el de otro. Quien de verdad cierra son las reglas de Firestore.
// modelo() solo hace cuentas; lo demás dibuja. Lo usan pc-asesor.js y cel-asesor.js.
// =====================================================================
import { doc, getDoc, getFirestore, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { SUPERVISOR_ID, CUENTAS, claveDe } from "./cuentas.js?v=20270101tm";
import { adeudoDe, isoF, lunesDe, masDias, quincenaDe, rango } from "./corte-cuentas.js?v=20270101co";
import { horarioDe, turnoDe } from "./horarios.js?v=20261231t";
import { morph } from "./panel-vivo.js?v=20270101seg";
import { esCel, esc, hoja } from "./cel.js?v=20261231t";

const pad = (n) => String(n).padStart(2, '0');
/** Segundos → "0:12:05". Siempre con horas: así no se confunde con minutos */
const hms = (s) => { s = Math.round(Math.abs(s)); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
const fecha = (k, o) => new Date(k + 'T12:00:00').toLocaleDateString('es-MX', o).replace(/[.,]/g, '');
const largo = (k) => fecha(k, { weekday: 'long', day: 'numeric' }), corto = (k) => fecha(k, { weekday: 'short' }).slice(0, 3), conMes = (k) => fecha(k, { day: 'numeric', month: 'long' });
const Mayus = (t) => t[0].toUpperCase() + t.slice(1), y = (L) => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];
const CODIGO = { A: 'Asistencia', R: 'Retardo', F: 'Falta', D: 'Descanso', V: 'Vacaciones', J: 'Permiso', I: 'Incapacidad' };

// =====================================================================
// LAS CUENTAS
// =====================================================================
/** Una semana lista para enseñarse. vivo: lo de hoy, o null si hoy ya viene en lo oficial o no ha entrado */
function semana(S, R, hoy, vivo, Q) {
    const J = R.jor * 3600, actual = hoy <= S.al, cerrada = S.hasta >= S.al, filas = [];
    rango(S.del, actual ? hoy : S.al).forEach(k => {
        const d = S.dias[k];
        if (d && (k <= S.hasta || d.c)) {
            const trabajo = /^[AR]$/.test(d.c), con = d.con ?? (d.h ? Math.round(d.h * 3600) : null);
            filas.push({ k, c: d.c, trabajo, ent: d.ent, tar: d.tar, con, aprox: d.con === undefined, dif: trabajo ? (con || 0) - J : null, com: d.com, ban: d.ban, falla: S.faltasAcc?.includes(k) });
        } else if (k === hoy && vivo) filas.push({ k, hoy: true, trabajo: true, c: vivo.retardo ? 'R' : '', ent: vivo.ent, tar: vivo.tarde, con: vivo.con, dif: vivo.con >= J || vivo.fin ? vivo.con - J : null, com: vivo.com, ban: vivo.ban });
        else if (k < hoy && k > S.hasta) filas.push({ k, pendiente: true });
    });
    const debe = adeudoDe(S), de = (c) => filas.filter(f => f.c === c && !f.hoy).map(f => largo(f.k)), porque = [], faltaron = de('F');
    if (faltaron.length) porque.push(`${faltaron.length === 1 ? 'Una falta' : `${faltaron.length} faltas`}: ${y(faltaron)}.`);
    (S.faltasAcc || []).forEach(k => porque.push(`El ${largo(k)} pasaste de ${R.acc} accesos tardíos en la quincena: cuenta como falta.`));
    if (S.retardos > R.ret) porque.push(`${S.retardos} retardos: ${y(de('R'))}. El máximo es ${R.ret}.`);
    if (S.debeMal) porque.push(`Debes ${hms(debe)}.`);
    // Lo de hoy todavía no es oficial: se avisa, no se suma
    const dice = [];
    if (vivo?.retardo && actual) {
        const n = S.retardos + 1, acc = Q ? Q.acc.length + 1 : 0;
        if (acc > R.acc) dice.push({ mal: true, t: `Hoy entraste ${min(vivo.tarde)} después. Sería tu acceso tardío ${acc} de la quincena y contaría como falta. Falta confirmarlo.` });
        else dice.push({ mal: n > R.ret, t: `Hoy entraste ${min(vivo.tarde)} después. ${n > R.ret ? `Serían ${n} retardos y el máximo es ${R.ret}.` : 'Sería tu retardo de la semana.'} Falta confirmarlo.` });
    } else if (S.limpia && !cerrada && S.hasta >= S.del) {
        if (S.retardos && S.retardos === R.ret) dice.push({ t: `Ya usaste tu${R.ret === 1 ? ' retardo' : `s ${R.ret} retardos`} de la semana: el ${y(de('R'))}.` });
    }
    if (S.limpia && debe > 0) dice.push({ t: `Debes ${hms(debe)}. Hasta ahora no te quita el descanso.` });
    const sin = S.hasta < S.del, riesgo = S.limpia && !cerrada && dice.some(x => x.mal);
    return {
        del: S.del, al: S.al, filas, faltas: S.faltas, retardos: S.retardos, debe, debeMal: S.debeMal, neto: S.neto, com: S.com, ban: S.ban, aMinutos: !!S.aMinutos, netoHasta: S.netoHasta && S.netoHasta < S.hasta ? S.netoHasta : '', porque, dice, sin, cerrada,
        tono: sin ? (riesgo ? 'ojo' : 'nada') : !S.limpia ? 'mal' : riesgo ? 'ojo' : 'bien',
        titulo: sin ? 'Tu semana apenas empieza' : !S.limpia ? (cerrada ? 'No conservaste tu descanso' : 'Esta semana no conservas tu descanso') : riesgo ? 'Tu descanso está en riesgo' : cerrada ? 'Conservaste tu descanso' : 'Vas conservando tu descanso'
    };
}
/** Con letra, para las frases: "18 min 05 s" */
const min = (s) => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60; return s < 60 ? `${r} s` : `${h ? `${h} h ${pad(m)}` : m} min ${pad(r)} s`; };

/**
 * x: lo de mi_corte/{ID} · hoy: "2027-01-05" · vivo: { ent, tarde, con, com, ban, fin } en segundos, o null si hoy no ha entrado
 * Devuelve { hasta, esta, pasada, quincena }
 */
export function modelo(x, hoy, vivo = null) {
    const R = x.reglas, lunes = lunesDe(hoy), S = x.semana, antes = masDias(lunes, -7), v = vivo && hoy > x.hasta ? { ...vivo, retardo: vivo.tarde > R.tolAcc * 60 } : null;
    const qh = quincenaDe(hoy), nueva = x.quincena.del !== qh.del, Q = nueva ? { ...qh, acc: [], retardos: 0, faltas: 0 } : x.quincena;
    const vacia = { del: lunes, al: masDias(lunes, 6), hasta: x.hasta < lunes ? x.hasta : lunes, dias: {}, neto: null, com: 0, ban: 0, faltas: 0, retardos: 0, limpia: true };
    const pas = S.del === antes ? S : x.anterior?.del === antes ? x.anterior : null, usados = Q.acc.length + (v?.retardo ? 1 : 0);
    return {
        hasta: x.hasta, reglas: R, atraso: rango(masDias(x.hasta, 1), masDias(hoy, -1)).length,
        esta: semana(S.del === lunes ? S : vacia, R, hoy, v, Q), pasada: pas ? semana(pas, R, hoy, null, null) : null,
        quincena: { del: Q.del, al: Q.al, nueva, acc: Q.acc, hoy: v?.retardo ? v.tarde : null, usados, quedan: Math.max(0, R.acc - usados), max: R.acc }
    };
}

// =====================================================================
// DE DÓNDE SALE: PIN, sesión y lo que va llegando
// =====================================================================
/** d: los datos que arma index.html (yo, ses, jornada) · pintar: vuelve a dibujar la página */
export function crearCorte({ d, pintar }) {
    const db = getFirestore(), auth = getAuth(), LLAVE = 'corteAbierto', SOLO = 30 * 60000;
    let marca = null, u, x, oyendo = '', dejar = null, cuenta = null, pidiendo = false, falla = '', entrando = false, vez = 0, cual = 'esta', abierta = null, arranco = false, tocado = 0;
    const id = () => d.yo()?.id;
    // Las computadoras se comparten: ahí el PIN se pide una vez al día en cada pestaña, y se vuelve a cerrar si pasa media hora sin que nadie toque la página. En su teléfono, una sola vez
    const llave = () => esCel() ? id() : `${id()} ${isoF(new Date())}`, cajon = () => esCel() ? localStorage : sessionStorage;
    const conLlave = () => { try { return cajon().getItem(LLAVE) === llave(); } catch (e) { return false; } };
    const quitarLlave = () => { try { localStorage.removeItem(LLAVE); sessionStorage.removeItem(LLAVE); } catch (e) {} };
    const miCuenta = () => { const c = String(u?.email || '').toLowerCase(), m = /^([a-z0-9]+)\.\d+@chat\.omt\.godsplan\.site$/.exec(c); return m && m[1].toUpperCase() === id(); };
    const puedo = () => !!marca && !!id() && ((miCuenta() && conLlave()) || u?.email === CUENTAS[SUPERVISOR_ID].correo);

    function revisar() {
        const si = puedo();
        if (si && oyendo !== id()) { callar(); oyendo = id(); escuchar(oyendo); }
        if (!si) { callar(); if (marca && u !== undefined && !cuenta && !pidiendo) leerCuenta().then(pintar); }
        pintar();
    }
    function callar() { dejar?.(); dejar = null; oyendo = ''; x = undefined; }
    function escuchar(k) {
        dejar = onSnapshot(doc(db, 'mi_corte', k), (s) => { vez = 0; falla = ''; x = s.exists() ? s.data() : null; pintar(); }, async (e) => {
            if (k !== oyendo) return;
            // Recién puesto el PIN, Firestore a veces todavía no tiene la sesión: se renueva y se vuelve a pedir
            if (e?.code === 'permission-denied' && vez < 3) { vez++; await new Promise(r => setTimeout(r, 700 * vez)); await auth.currentUser?.getIdToken(true).catch(() => {}); if (k === oyendo) { dejar?.(); escuchar(k); } return; }
            console.warn('mi corte', e); falla = e?.code === 'permission-denied' ? 'Tu PIN se reinició. Abre el chat y crea el nuevo.' : 'Sin conexión. Revisa tu internet.'; vez = 0; x = false; cuenta = null; await leerCuenta(); pintar();
        });
    }
    /** La cuenta vigente de su chat: { v, creada } */
    async function leerCuenta() { pidiendo = true; try { const s = await getDoc(doc(db, 'chat_cuentas', id())), c = s.data(); cuenta = { v: +c?.v || 0, creada: !!c?.creada }; } catch (e) { console.warn('mi corte', e); } pidiendo = false; return cuenta; }
    async function entrar(pin) {
        if (entrando) return; if (!/^\d{4,8}$/.test(pin)) { falla = 'El PIN es de 4 a 8 números.'; return pintar(); }
        entrando = true; falla = ''; pintar();
        try {
            await leerCuenta(); if (!cuenta) throw { code: 'auth/network-request-failed' };
            if (cuenta.creada) {
                await signInWithEmailAndPassword(auth, `${id().toLowerCase()}.${cuenta.v}@chat.omt.godsplan.site`, claveDe({ pin: true }, pin));
                try { cajon().setItem(LLAVE, llave()); } catch (e) {} tocado = Date.now(); u = auth.currentUser; vez = 0; callar();
            }
        } catch (e) {
            falla = { 'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.', 'auth/network-request-failed': 'Sin conexión. Revisa tu internet.' }[e?.code] || (/credential|password|user-not-found/.test(e?.code) ? 'Ese no es el PIN de tu chat.' : 'No se pudo entrar. Intenta otra vez.');
        }
        entrando = false; revisar();
    }
    const cerrar = () => { quitarLlave(); falla = ''; revisar(); };

    /** Cómo va hoy, con lo mismo que ya dice su página */
    function deHoy() {
        const J = d.jornada(), ses = d.ses(), entro = ses?.primeraConexion; if (!J || !entro) return null;
        const h = horarioDe(d.yo(), new Date()), s = new Date(entro), seg = (ms) => Math.max(0, Math.round(ms));
        return { ent: s.getHours() * 3600 + s.getMinutes() * 60 + s.getSeconds(), tarde: h?.entrada ? seg((entro - h.entrada) / 1000) : 0, con: seg((J.fin - J.desde) / 1000 - J.fuera), com: seg(J.comida), ban: seg(J.bano), fin: J.seFue };
    }
    /** 'no' (todavía no se publica), 'espera', 'pin', 'crear' (no tiene PIN), 'sin' (no viene en el Excel) o 'ver' */
    const estado = () => !marca || u === undefined ? 'no' : !puedo() || x === false ? (pidiendo ? 'espera' : cuenta && !cuenta.creada ? 'crear' : 'pin') : x === undefined ? 'espera' : x === null ? 'sin' : 'ver';
    const ver = () => modelo(x, isoF(new Date()), deHoy());

    // =====================================================================
    // DIBUJO
    // =====================================================================
    const ICONO = { bien: 'ph-check-circle', mal: 'ph-x-circle', ojo: 'ph-warning-circle', nada: 'ph-circle-dashed' };
    const datosHasta = (M) => `Datos hasta el ${largo(M.hasta)}${M.hasta.slice(5, 7) !== isoF(new Date()).slice(5, 7) ? ` de ${fecha(M.hasta, { month: 'long' })}` : ''}`;
    const pedirPin = () => {
        const E = estado(); if (E === 'espera') return '<div class="mc-pide"><span class="spinner"></span></div>';
        if (E === 'crear') return `<div class="mc-pide"><p>Se abre con el PIN de tu chat y todavía no tienes uno. Créalo en el chat y vuelve aquí.</p>${falla ? `<p class="mc-falla" role="alert">${esc(falla)}</p>` : ''}<button type="button" class="mc-b" data-mc="chat"><i class="ph-bold ph-chats-circle"></i>Abrir el chat</button></div>`;
        return `<form class="mc-pide" data-mc-pin><p>Tus retardos, tus faltas y lo que debes. Tus compañeros no lo pueden ver.</p><label><span>El PIN de tu chat</span><input type="password" inputmode="numeric" maxlength="8" autocomplete="off" name="mc-pin" ${entrando ? 'disabled' : ''}></label><button type="submit" class="mc-b" ${entrando ? 'disabled' : ''}>${entrando ? '<span class="spinner"></span>' : 'Ver mi corte'}</button>${falla ? `<p class="mc-falla" role="alert">${esc(falla)}</p>` : ''}</form>`;
    };
    const nums = (W, M) => `<dl class="mc-nums"><div data-mal="${W.faltas > 0}"><dt>Faltas</dt><dd>${W.faltas}</dd></div><div data-mal="${W.retardos > M.reglas.ret}"><dt>Retardos</dt><dd>${W.retardos}<small>máximo ${M.reglas.ret}</small></dd></div><div data-mal="${!!W.debeMal}"><dt>Debes</dt><dd>${W.debe === null ? '–' : hms(W.debe)}</dd></div></dl>`;
    /** El descanso que está en juego es el de la semana siguiente, según el rol */
    function cualDescanso(W) {
        if (W.tono === 'mal') return 'Te cambia el descanso de la semana siguiente.';
        const L = rango(masDias(W.del, 7), masDias(W.del, 13)).filter(k => turnoDe(d.yo(), new Date(k + 'T12:00:00'))?.libre === 'Descanso'); return L.length && L.length < 3 ? `Es el de la semana siguiente, el ${y(L.map(largo))}.` : '';
    }
    function veredicto(W) {
        const mal = W.tono === 'mal', cual = { t: cualDescanso(W) }, L = [...(mal ? [] : [cual]), ...W.porque.map(t => ({ t })), ...W.dice, ...(mal ? [cual] : [])].filter(x => x.t); // el día va pegado al título; si lo pierde, primero por qué
        return `<p class="mc-ver"><i class="ph-fill ${ICONO[W.tono]}"></i>${W.titulo}</p>${L.length ? `<ul class="mc-por">${L.map(x => `<li ${x.mal ? 'data-mal' : ''}>${esc(x.t)}</li>`).join('')}</ul>` : ''}`;
    }
    function quincena(M) {
        const Q = M.quincena, L = Q.acc.map(a => `${corto(a.f)} ${+a.f.slice(8)}${a.seg ? ` (+${min(a.seg)})` : a.min ? ` (+${a.min} min)` : ''}`); if (Q.hoy !== null) L.push(`hoy (+${min(Q.hoy)})`);
        return `<div class="mc-qna"><h3>Accesos tardíos de la quincena</h3><p><span class="mc-pips" aria-hidden="true">${Array.from({ length: Math.max(Q.max, Q.usados) }, (_, i) => `<i ${i < Q.usados ? `data-on="${i >= Q.max ? 'mal' : 'si'}"` : ''}></i>`).join('')}</span><b>${Q.usados} de ${Q.max}</b>${L.length ? `<span>${esc(y(L))}</span>` : ''}</p>
            <small>Del ${+Q.del.slice(8)} al ${conMes(Q.al)}. Cuenta cada entrada de más de ${M.reglas.tolAcc} minutos tarde. ${Q.quedan ? `Te ${Q.quedan === 1 ? 'queda' : 'quedan'} ${Q.quedan}. El número ${Q.max + 1} ya es falta.` : Q.usados > Q.max ? 'Ya pasaste del máximo.' : 'Ya no te quedan: el siguiente es falta.'}</small></div>`;
    }
    // ---------- Cada día ----------
    const codigo = (f) => f.pendiente ? 'Falta cargar' : f.hoy ? (f.c === 'R' ? 'Retardo, por confirmar' : 'Hoy, en vivo') : f.falla ? 'Cuenta como falta' : CODIGO[f.c] || esc(f.c) || 'Sin registro';
    const tonoDe = (f) => f.pendiente ? 'nada' : f.c === 'F' || f.falla ? 'mal' : f.c === 'R' ? 'ojo' : f.hoy ? 'hoy' : f.c === 'A' ? 'bien' : 'nada';
    const signo = (s, aprox) => `${aprox ? '≈ ' : ''}${s < 0 ? '−' : '+'}${hms(s)}`, hora = (s) => `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
    const deMas = (v) => v === undefined ? '<td class="mc-n">–</td>' : v ? `<td class="mc-mal">+${hms(v)}</td>` : '<td class="mc-n">0</td>';
    function tabla(W, M) {
        const suma = W.neto === null ? '' : `<tr class="mc-suma"><th scope="row" colspan="4">${W.netoHasta ? `Suma hasta el ${largo(W.netoHasta)}` : W.cerrada ? 'Suma de la semana' : 'Suma hasta ahora'}</th><td>${W.neto > 0 ? `−${hms(W.neto)}` : W.neto < 0 ? `+${hms(W.neto)}` : '0'}</td><td>${W.com ? `+${hms(W.com)}` : '0'}</td><td>${W.ban ? `+${hms(W.ban)}` : '0'}</td></tr>`;
        return `<table class="mc-tabla"><thead><tr><th scope="col">Día</th><th scope="col"></th><th scope="col">Entraste</th><th scope="col">Conectado</th><th scope="col">Contra ${M.reglas.jor} h</th><th scope="col">Comida de más</th><th scope="col">Baño de más</th></tr></thead><tbody>${W.filas.map(f => `<tr data-t="${tonoDe(f)}">
            <th scope="row">${f.pendiente ? `<span>${corto(f.k)} <b>${+f.k.slice(8)}</b></span>` : `<button type="button" data-mc="dia" data-dia="${f.k}" title="Ver este día">${corto(f.k)} <b>${+f.k.slice(8)}</b></button>`}</th><td class="mc-c"><i></i>${codigo(f)}${f.c === 'R' && f.tar ? ` <small>+${min(f.tar)}</small>` : ''}</td>
            ${f.trabajo || f.con ? `<td>${f.ent !== undefined ? hora(f.ent) : '<span class="mc-n">–</span>'}</td><td>${f.con === null ? '–' : `${f.aprox && !f.hoy ? '≈ ' : ''}${hms(f.con)}`}</td><td class="${f.dif < 0 ? 'mc-mal' : ''}">${f.dif === null ? `<span class="mc-n">${f.hoy ? 'va corriendo' : 'no cuenta'}</span>` : signo(f.dif, f.aprox && !f.hoy)}</td>${f.trabajo ? deMas(f.com) + deMas(f.ban) : '<td></td><td></td>'}` : '<td colspan="5"></td>'}</tr>`).join('')}${suma}</tbody></table>`;
    }
    /** La cuenta con letra: para que se pueda revisar con calculadora */
    function cuentaTxt(W, M) {
        if (W.neto === null) return W.sin ? '<p class="mc-nota">Tu primer corte de la semana sale cuando se suban los datos de tu primer día.</p>' : '<p class="mc-nota">Todavía no llegan los tiempos de esta semana.</p>';
        const f = Math.max(0, W.neto), aprox = W.filas.some(r => r.aprox && r.con !== null && !r.pendiente && !r.hoy), ciego = W.filas.some(r => r.trabajo && !r.hoy && (r.com === undefined || r.ban === undefined) && (W.com || W.ban));
        const P = [[f, 'que te faltaron conectado'], [W.com, 'de comida de más'], [W.ban, 'de baño de más']].filter(p => p[0]).map(([v, t]) => `${hms(v)} ${t}`);
        return `<div class="mc-nota"><p>${P.length > 1 ? `<b>${hms(W.debe)}</b> = ${P.join(' + ')}.` : P.length ? `Debes <b>${P[0].split(' ')[0]}</b>${P[0].slice(P[0].indexOf(' '))}.` : 'No debes tiempo.'}</p>
            <p>${W.neto < 0 ? `Te sobraron ${hms(W.neto)} conectado. ` : ''}Lo que te sobra un día cubre lo que te falta otro día de la misma semana. La comida que pasa de ${M.reglas.com} min y el baño que pasa de ${M.reglas.ban} min se suman aparte.</p>
            ${aprox || ciego ? `<p>${aprox ? 'Con ≈, el dato de ese día llega redondeado; la suma sí es exacta.' : ''}${ciego ? ' Con –, el Excel solo dio el total de la semana.' : ''}</p>` : ''}${W.aMinutos ? '<p>Esta semana viene del corte ya cerrado, sin segundos.</p>' : ''}</div>`;
    }
    const viejo = (M) => M.atraso > 1 ? `<p class="mc-atraso"><i class="ph-fill ph-clock-countdown"></i>Faltan ${M.atraso} días por cargar. Lo que ves llega hasta el ${largo(M.hasta)}.</p>` : '';
    const pestanas = (M) => M.pasada ? `<div class="mc-tabs" role="group" aria-label="Qué semana ver">${[['esta', 'Esta semana'], ['pasada', 'La pasada']].map(([k, t]) => `<button type="button" data-mc="semana" data-k="${k}" aria-pressed="${cual === k}">${t}</button>`).join('')}</div>` : '';
    const laSemana = (M) => cual === 'pasada' && M.pasada ? M.pasada : M.esta;
    const periodo = (W) => `Del ${W.del.slice(5, 7) === W.al.slice(5, 7) ? +W.del.slice(8) : conMes(W.del)} al ${conMes(W.al)}`;

    /** Computadora: la sección completa */
    function htmlPc() {
        const E = estado(); if (E !== 'ver') return `<section class="pc-sec mc" data-t="nada"><div class="mc-cab"><h2>Mi corte</h2></div>${E === 'sin' ? '<p class="mc-pide">Tu ID todavía no viene en los datos de OMT Control. Avísale a tu supervisor.</p>' : pedirPin()}</section>`;
        const M = ver(), W = laSemana(M);
        return `<section class="pc-sec mc" data-t="${W.tono}"><div class="mc-cab"><h2>Mi corte</h2><p>${datosHasta(M)}</p>${pestanas(M)}${miCuenta() ? '<button type="button" class="mc-oculta" data-mc="ocultar" title="Para volver a verlo se pone el PIN"><i class="ph-bold ph-eye-slash"></i>Ocultar</button>' : ''}</div>${viejo(M)}
            <div class="mc-cols"><div>${veredicto(W)}${nums(W, M)}${quincena(M)}</div><div><h3>${periodo(W)}</h3>${W.filas.length ? tabla(W, M) : ''}${cuentaTxt(W, M)}</div></div></section>`;
    }
    /** Teléfono: la tarjeta de "Ahora" */
    function tarjeta() {
        const E = estado(); if (E === 'no') return '';
        const M = E === 'ver' ? ver() : null, W = M?.esta;
        return `<section class="cel-caja mc-tarj" data-t="${W?.tono || 'nada'}"><button type="button" data-a="corte"><span class="mc-tarj-c"><span><b>Mi corte</b><small>${W ? W.titulo : E === 'sin' ? 'Todavía no hay datos tuyos' : E === 'crear' ? 'Necesitas el PIN del chat' : 'Ábrelo con el PIN de tu chat'}</small></span><i class="ph-bold ${W || E === 'sin' ? 'ph-caret-right' : 'ph-lock-simple'}"></i></span>${W ? nums(W, M) : ''}</button></section>`;
    }
    function htmlHoja() {
        const E = estado(); if (E !== 'ver') return `<div class="mc mc-cel">${E === 'sin' ? '<p class="mc-pide">Tu ID todavía no viene en los datos de OMT Control. Avísale a tu supervisor.</p>' : pedirPin()}</div>`;
        const M = ver(), W = laSemana(M), det = (f) => [f.ent !== undefined ? `Entraste ${hora(f.ent)}` : '', f.con ? `${f.hoy ? 'Llevas' : 'Conectado'} ${f.aprox && !f.hoy ? '≈ ' : ''}${hms(f.con)}` : '', f.com ? `comida +${hms(f.com)}` : '', f.ban ? `baño +${hms(f.ban)}` : ''].filter(Boolean).join(' · ');
        return `<div class="mc mc-cel" data-t="${W.tono}">${pestanas(M)}${viejo(M)}${veredicto(W)}${nums(W, M)}
            <h3>${periodo(W)}</h3>${W.filas.length ? `<ol class="mc-dias">${W.filas.map(f => `<li data-t="${tonoDe(f)}"><span class="mc-d"><small>${corto(f.k)}</small><b>${+f.k.slice(8)}</b></span><span class="mc-dt"><b><i></i>${codigo(f)}${f.c === 'R' && f.tar ? ` +${min(f.tar)}` : ''}</b>${det(f) ? `<small>${det(f)}</small>` : ''}</span><span class="mc-df ${f.dif < 0 ? 'mc-mal' : ''}">${f.dif === null || f.dif === undefined ? '' : signo(f.dif, f.aprox && !f.hoy)}</span></li>`).join('')}</ol>` : ''}
            ${cuentaTxt(W, M)}${quincena(M)}${miCuenta() ? '<button type="button" class="mc-oculta" data-mc="ocultar"><i class="ph-bold ph-eye-slash"></i>Ocultar mi corte</button>' : ''}</div>`;
    }

    // ---------- Lo que se pica ----------
    const HACER = {
        semana: (b) => { cual = b.dataset.k; }, ocultar: () => { cerrar(); abierta?.cerrar(); }, chat: () => { abierta?.cerrar(); window.OMTChat?.abrir(); },
        dia: (b) => { d.irA(b.dataset.dia); document.querySelector('.pc-dia')?.scrollIntoView({ behavior: window.FX?.vivo() ? 'smooth' : 'auto', block: 'start' }); }
    };
    function conectar(el) {
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-mc]'); if (b) { HACER[b.dataset.mc](b); pintar(); } });
        el.addEventListener('submit', (e) => { const f = e.target.closest('[data-mc-pin]'); if (f) { e.preventDefault(); entrar(f.querySelector('input').value); } });
    }
    const poner = (caja, html) => { if (!caja.firstElementChild) caja.innerHTML = '<div></div>'; morph(caja.firstElementChild, html); };
    return {
        iniciar() {
            if (arranco) return; arranco = true;
            onSnapshot(doc(db, 'config', 'corte'), (s) => { marca = s.exists() ? s.data() : null; revisar(); }, (e) => console.warn('mi corte', e));
            onAuthStateChanged(auth, (n) => { u = n; cuenta = null; revisar(); });
            tocado = Date.now(); ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(t => addEventListener(t, () => { tocado = Date.now(); }, { passive: true }));
        },
        cerrar, conectar, tarjeta,
        /** Cada segundo, desde pc-asesor.js */
        pintarPc(caja) { if (Date.now() - tocado > SOLO && miCuenta() && conLlave()) return cerrar(); const no = estado() === 'no'; if (caja.hidden !== no) caja.hidden = no; if (!no) poner(caja, htmlPc()); },
        /** La hoja del teléfono: se abre desde la tarjeta y sigue en vivo mientras está abierta */
        abrirHoja() { cual = 'esta'; abierta = hoja({ titulo: 'Mi corte', clase: 'mc-hoja', alCerrar: () => { abierta = null; } }); conectar(abierta.cuerpo); this.pintarHoja(); },
        pintarHoja() { if (!abierta) return; abierta.poner?.('Mi corte', estado() === 'ver' ? datosHasta(ver()) : ''); poner(abierta.cuerpo, htmlHoja()); }
    };
}
