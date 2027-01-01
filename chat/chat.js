// =====================================================================
// CHAT OMT
//  - Avisos (difusiones): el supervisor o el team leader escriben a todos o a quien elijan; cada asesor marca "Leído" y ellos ven quién falta.
//  - Toda la plantilla: un chat para todos.
//  - Chats privados entre dos personas. El supervisor los puede ver todos y el team leader los de los asesores (solo lectura); el chat se lo dice a los asesores.
//  - Foto o figura de perfil: se pide la primera vez y luego se cambia en Ajustes.
// Dentro de la burbuja (?embed=1) le avisa a la página de afuera cuántos hay sin leer y cuándo llega algo, para que suene.
// =====================================================================
import { crearFirebase, crearDemo, SUPER, SUPER_NOMBRE, salaPrivada, otroDe } from './datos.js?v=20270101tl';
import { formatear, plano, aplicarFormato, seguirLista, esc } from './formato.js?v=20261231t';

const P = new URLSearchParams(location.search);
const EMBED = P.has('embed'), EXT = P.has('ext'), DEMO = P.has('demo');
const idGuardado = () => { try { return JSON.parse(localStorage.getItem('asesorDashboard'))?.id || ''; } catch (e) { return ''; } };
let idPedido = String(P.get('id') || '').trim().toUpperCase();
const $app = document.getElementById('app');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- Ajustes de esta computadora ----------
const PREFS = (() => { try { return { sonido: true, ...JSON.parse(localStorage.getItem('chatPrefs') || '{}') }; } catch (e) { return { sonido: true }; } })();
const guardarPrefs = () => { try { localStorage.setItem('chatPrefs', JSON.stringify(PREFS)); } catch (e) {} };

// ---------- La página de afuera (burbuja de la página o de la extensión) ----------
const AFUERA = (() => {
    if (!EMBED || window.parent === window) return null;
    const o = location.ancestorOrigins?.[0] || (document.referrer ? new URL(document.referrer).origin : '');
    return o === location.origin || o.startsWith('chrome-extension://') ? o : null;
})();
const decirAfuera = (m) => { if (AFUERA) try { window.parent.postMessage({ omtChat: 1, ...m }, AFUERA); } catch (e) {} };
let abierto = !EMBED; // dentro de la burbuja: si la burbuja está abierta
window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !e.data?.omtChat || !(e.origin === location.origin || e.origin.startsWith('chrome-extension://'))) return;
    const d = e.data;
    if (d.tipo === 'visible') { abierto = !!d.abierto; if (abierto) { marcarLoVisto(); if (E.vista.t === 'sala') setTimeout(() => $('.ct-caja textarea')?.focus(), 60); } }
    if (d.tipo === 'ir' && E.yo) ir(destino(d.a, d.sala));
    if (d.tipo === 'id' && d.id && String(d.id).toUpperCase() !== idPedido) { idPedido = String(d.id).toUpperCase(); if (E.yo && E.yo.id !== SUPER && E.yo.id !== idPedido) salir(); }
});
const cerrar = () => decirAfuera({ tipo: 'cerrar' });
/** Salir del chat: se borra lo guardado en esta computadora y la página se vuelve a abrir limpia, ya con el ID de quien está ahora */
let saliendo = false;
async function salir() {
    if (DEMO) return B.salir(); saliendo = true;
    await B.salir(); const u = new URL(location.href); if (idPedido) u.searchParams.set('id', idPedido); location.replace(u.href);
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && EMBED && !$('.ct-pant')) cerrar(); });

// ---------- Utilidades ----------
const pad = (n) => String(n).padStart(2, '0');
const hora = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const mismoDia = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const cuando = (t) => { if (!t) return ''; const ayer = Date.now() - 864e5; return mismoDia(t, Date.now()) ? hora(t) : mismoDia(t, ayer) ? 'Ayer' : `${new Date(t).getDate()} ${MESES[new Date(t).getMonth()]}`; };
const diaTxt = (t) => { const ayer = Date.now() - 864e5; if (mismoDia(t, Date.now())) return 'Hoy'; if (mismoDia(t, ayer)) return 'Ayer'; return new Date(t).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); };
let tToast;
function toast(html, alPicar) {
    const t = document.getElementById('ct-toast'); t.innerHTML = html; t.hidden = false; t.onclick = () => { t.hidden = true; alPicar?.(); };
    clearTimeout(tToast); tToast = setTimeout(() => t.hidden = true, 5000);
}
function sonar() {
    if (!PREFS.sonido) return;
    try {
        const C = sonar.c || (sonar.c = new (window.AudioContext || window.webkitAudioContext)()), t = C.currentTime + .01;
        [[880, 0], [1318.5, .1]].forEach(([f, d]) => { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.05, t + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d + .28); o.connect(g).connect(C.destination); o.start(t + d); o.stop(t + d + .32); });
    } catch (e) {}
}

// =====================================================================
// ESTADO
// =====================================================================
let B = null;
const E = {
    yo: null, equipo: [], nombres: {}, perfiles: {}, lect: {}, salas: {}, difs: [], listo: false,
    vista: { t: 'lista' }, borradores: {}, msgs: [], fueraMsgs: null, conocidos: null, difConocidas: null, formatoOn: false
};
const nombre = (id) => id === SUPER ? SUPER_NOMBRE : (E.nombres[id] || id);
const corto = (id) => id === E.yo?.id ? 'Tú' : nombre(id).split(' ')[0];
const esPrivada = (s) => s.startsWith('p__');
const conSuper = (s) => esPrivada(s) && s.split('__').includes(SUPER);
/** ¿Esta sala me toca a mí (cuenta para "sin leer" y avisos)? Al supervisor no le cuentan los chats entre asesores */
const meToca = (s) => s === 'general' || (esPrivada(s) && s.split('__').includes(E.yo.id));
const sinLeerSala = (s) => { const u = E.salas[s]?.ultimo; return !!(u && u.de !== E.yo.id && u.ts && u.ts > (E.lect[s] || 0) && meToca(s)); };
/** Supervisor, Team leader o vacío. Es lo que ven todos junto a su nombre */
const puesto = (id) => B?.puestos?.[id] || '';
/** Quien manda sin ser el supervisor (la team leader): su nombre sale en morado en todo el chat. Va por su ID, así que es igual desde el panel, su página o Touchpoint */
const lider = (id) => id !== SUPER && !!puesto(id);
const nom = (id, txt = nombre(id)) => lider(id) ? `<span class="n-lider">${esc(txt)}</span>` : esc(txt);
const eti = (id) => lider(id) ? `<small class="eti">${puesto(id)}</small>` : '';
/** ¿Este aviso es para mí y no lo he marcado? El supervisor no recibe avisos */
const porLeer = (d) => E.yo.id !== SUPER && d.de !== E.yo.id && (d.para.includes('TODOS') || d.para.includes(E.yo.id)) && !d.leidos?.[E.yo.id];
const difSinLeer = () => E.difs.filter(porLeer);
const totalSinLeer = () => Object.keys(E.salas).filter(sinLeerSala).length + difSinLeer().length;
/** A dónde ir al abrir la burbuja: lo que esté pendiente (primero los avisos, luego el chat más nuevo sin leer) */
function destino(a, sala) {
    if (a === 'ajustes') return { t: 'ajustes' };
    if (a === 'avisos') return { t: 'avisos' };
    if (a === 'sala' && sala) return { t: 'sala', sala };
    if (difSinLeer().length) return { t: 'avisos' };
    const s = Object.keys(E.salas).filter(sinLeerSala).sort((x, y) => (E.salas[y].ultimo?.ts || 0) - (E.salas[x].ultimo?.ts || 0))[0];
    if (s) return { t: 'sala', sala: s };
    return E.vista && E.vista.t !== 'lista' ? E.vista : { t: 'lista' };
}

// ---------- Figuras ----------
const COLORES = ['#0b0d0d', '#1e3a8a', '#2563eb', '#047857', '#6d28d9', '#be185d', '#c2410c', '#b45309', '#475569'];
const FIGURAS = ['😀', '😎', '🤓', '🥳', '🦊', '🐱', '🐶', '🐼', '🦁', '🐸', '🐙', '🦄', '🌵', '🌻', '🔥', '⚡', '🎧', '☕', '🌙', '⭐', '🎮', '⚽', '🎵', '🍕'];
const fotoValida = (f) => typeof f === 'string' && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(f);
function av(id, cl = '') {
    if (lider(id)) cl += ' lider';
    const p = E.perfiles[id], n = nombre(id);
    if (p && fotoValida(p.foto)) return `<span class="av ${cl}" title="${esc(n)}"><img src="${p.foto}" alt=""></span>`;
    if (p?.figura) return `<span class="av ${cl}" style="--c:${COLORES.includes(p.color) ? p.color : COLORES[1]}" title="${esc(n)}">${esc(p.figura)}</span>`;
    const ini = n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '?';
    return `<span class="av ini ${cl}" title="${esc(n)}">${esc(ini)}</span>`;
}
/** La foto para la tarjetita de la burbuja. La de la team leader lleva su aro morado ya dibujado: así también sale en Touchpoint sin cambiar la extensión */
function fotoAfuera(id) {
    const p = E.perfiles[id], foto = fotoValida(p?.foto) ? p.foto : ''; if (!lider(id)) return foto;
    const c = COLORES.includes(p?.color) ? p.color : '#6d28d9', txt = p?.figura || nombre(id).split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><clipPath id="c"><circle cx="48" cy="48" r="39"/></clipPath><circle cx="48" cy="48" r="48" fill="#a78bfa"/><circle cx="48" cy="48" r="42" fill="#0b0d0d"/>${foto
        ? `<image href="${foto}" x="9" y="9" width="78" height="78" preserveAspectRatio="xMidYMid slice" clip-path="url(#c)"/>`
        : `<circle cx="48" cy="48" r="39" fill="${c}"/><text x="48" y="${p?.figura ? 62 : 60}" font-family="Segoe UI,Segoe UI Emoji,system-ui,sans-serif" font-size="${p?.figura ? 42 : 34}" font-weight="700" fill="#fff" text-anchor="middle">${esc(txt)}</text>`}</svg>`);
}
const avIco = (ico, cl = '') => `<span class="av ico ${cl}"><i class="ph-bold ph-${ico}"></i></span>`;

// =====================================================================
// ARRANQUE Y SESIÓN
// =====================================================================
async function arrancar() {
    try { B = DEMO ? crearDemo(P.has('como') ? String(P.get('como')).toUpperCase() : SUPER) : await crearFirebase(); }
    catch (e) { console.error(e); $app.innerHTML = pantallaSimple('wifi-x', 'No se pudo abrir el chat', 'Revisa tu internet y vuelve a intentar.', '<button class="bt pri" onclick="location.reload()">Reintentar</button>'); return; }
    B.alCambiarSesion(async (yo, u) => {
        if (saliendo) return;
        // Otra persona usa esta computadora: se cierra el chat del anterior (nunca la sesión del supervisor)
        if (!DEMO && yo && yo.id !== SUPER && idPedido && yo.id !== idPedido) { await salir(); return; }
        if (!yo && u && !EMBED && !DEMO) { $app.innerHTML = pantallaSimple('user-circle-minus', 'Esta cuenta no es del chat', 'Entraste con otra cuenta en esta computadora.', '<a class="bt pri" href="../">Ir a la página</a>'); return; }
        if (yo) { if (E.yo?.id !== yo.id || E.yo.esSuper !== yo.esSuper) { if (E.yo) detener(); E.yo = yo; iniciar(); } }
        else { E.yo = null; detener(); pantallaEntrar(idPedido || (EMBED ? '' : idGuardado())); }
    });
    B.oirPuestos?.(() => { if (E.yo && E.listo) pintar(); }); // los nombres en morado siguen al puesto
}

let fuera = [];
function detener() { fuera.forEach(f => { try { f(); } catch (e) {} }); fuera = []; E.fueraMsgs?.(); E.fueraMsgs = null; Object.assign(E, { salas: {}, difs: [], lect: {}, perfiles: {}, conocidos: null, difConocidas: null, listo: false, vista: { t: 'lista' } }); ultimoEstado = ''; }

function pantallaSimple(ico, titulo, texto, botones = '') {
    return `<div class="ct-pant">${EMBED ? `<button class="bt-i cab-x" data-cerrar aria-label="Cerrar"><i class="ph-bold ph-x"></i></button>` : ''}<div class="caja" style="text-align:center">
        ${avIco(ico, 'grande')}<h1>${titulo}</h1><p class="lead">${texto}</p><div class="fila-bt" style="margin-top:18px">${botones}</div></div></div>`;
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) cerrar(); });

const AVISO_INTERNO = `<div class="ct-interno"><i class="ph-bold ph-eye"></i><span>Este chat es interno de la campaña OMT. <b>Tu supervisor y tu team leader pueden ver las conversaciones</b>, también los chats privados entre asesores.</span></div>`;

// ---------- Entrar ----------
async function pantallaEntrar(id) {
    const base = (dentro) => `<div class="ct-pant">${EMBED ? `<button class="bt-i cab-x" data-cerrar aria-label="Cerrar"><i class="ph-bold ph-x"></i></button>` : ''}<form class="caja" id="f-entrar" autocomplete="on">
        <span class="av ico grande"><i class="ph-bold ph-chats-circle"></i></span>${dentro}</form></div>`;
    if (!id) {
        $app.innerHTML = base(`<h1>Chat del equipo</h1><p class="lead">Escribe tu ID para entrar.</p>
            <label class="etq" for="e-id">Tu ID</label><input id="e-id" class="campo" autocapitalize="characters" spellcheck="false" maxlength="12" required>
            <p class="error" id="e-err" hidden></p><button class="bt pri ancho" style="margin-top:16px">Seguir</button>`);
        $('#e-id').focus();
        $('#f-entrar').onsubmit = (e) => { e.preventDefault(); const v = $('#e-id').value.trim().toUpperCase(); if (v) { idPedido = v; pantallaEntrar(v); } };
        return;
    }
    $app.innerHTML = `<div class="ct-cargando"><span class="ct-gira"></span></div>`;
    const esSup = id === SUPER;
    const [existe, cuenta] = esSup ? [true, { v: 0, creada: true }] : await Promise.all([B.existeId(id), B.cuenta(id)]);
    if (cuenta === 'sinReglas') { decirAfuera({ tipo: 'estado', sinLeer: 0, noListo: true }); $app.innerHTML = pantallaSimple('lock-key', 'El chat todavía no está listo', 'Falta un permiso en Firebase. Avísale a tu supervisor.', '<button class="bt pri" onclick="location.reload()">Revisar otra vez</button>'); return; }
    decirAfuera({ tipo: 'estado', sinLeer: 0, entrar: true });
    if (!existe) { $app.innerHTML = pantallaSimple('warning-circle', 'No encontramos ese ID', `El ID ${esc(id)} no está dado de alta. Revísalo con tu supervisor.`, EMBED ? '' : '<button class="bt pri" id="otro-id">Escribir otro ID</button>'); $('#otro-id')?.addEventListener('click', () => { idPedido = ''; pantallaEntrar(''); }); return; }
    const quien = esSup ? SUPER_NOMBRE : (await B.equipo().catch(() => [])).find(x => x.id === id)?.nombre || `ID ${id}`;
    const crear = !esSup && cuenta && !cuenta.creada, v = cuenta?.v || 0;
    $app.innerHTML = base(`<h1>${crear ? 'Crea tu PIN del chat' : 'Entra al chat'}</h1>
        <p class="lead">${esc(quien)} · ID ${esc(id)}${!EMBED ? ` · <button type="button" class="nota" id="otro-id" style="text-decoration:underline">No soy yo</button>` : ''}</p>
        ${crear ? AVISO_INTERNO : ''}
        <input type="text" name="username" autocomplete="username" value="${esc(esSup ? '17620' : 'Chat OMT ' + id)}" readonly hidden aria-hidden="true">
        <label class="etq" for="e-pin">${esSup ? 'Tu contraseña de supervisor' : crear ? 'Inventa un PIN de 4 a 8 números' : 'Tu PIN del chat'}</label>
        <input id="e-pin" class="campo ${esSup ? '' : 'pin'}" type="password" ${esSup ? 'autocomplete="current-password"' : `inputmode="numeric" maxlength="8" pattern="[0-9]{4,8}" name="password" autocomplete="${crear ? 'new-password' : 'current-password'}"`} required>
        ${crear ? `<label class="etq" for="e-pin2">Escríbelo otra vez</label><input id="e-pin2" class="campo pin" type="password" inputmode="numeric" maxlength="8" pattern="[0-9]{4,8}" autocomplete="new-password" required>
            <p class="nota">Solo tú lo sabes. Te lo pide una vez en cada computadora.</p>` : esSup ? '' : `<p class="nota">¿Se te olvidó? Pídele a tu supervisor o team leader que te lo reinicie.</p>`}
        <p class="error" id="e-err" hidden></p>
        <button class="bt pri ancho" style="margin-top:18px" id="e-ir">${crear ? 'Crear y entrar' : 'Entrar'}</button>`);
    $('#otro-id')?.addEventListener('click', () => { idPedido = ''; try { if (!EMBED) localStorage.removeItem('chatId'); } catch (e) {} pantallaEntrar(''); });
    $('#e-pin').focus();
    const err = (t) => { const x = $('#e-err'); x.textContent = t; x.hidden = false; $('#e-ir').disabled = false; $('#e-ir').textContent = crear ? 'Crear y entrar' : 'Entrar'; };
    $('#f-entrar').onsubmit = async (e) => {
        e.preventDefault(); const pin = $('#e-pin').value;
        if (!esSup && !/^\d{4,8}$/.test(pin)) return err('El PIN es de 4 a 8 números.');
        if (crear && pin !== $('#e-pin2').value) return err('Los dos PIN no son iguales.');
        $('#e-ir').disabled = true; $('#e-ir').innerHTML = '<span class="ct-gira" style="width:18px;height:18px;border-width:2px"></span>';
        try { crear ? await B.crear(id, pin, v) : await B.entrar(id, pin, v); }
        catch (x) {
            const c = x.code || '';
            if (c === 'auth/email-already-in-use') return err('Ese ID ya tiene PIN. Pídele a tu supervisor o team leader que te lo reinicie.');
            if (c === 'auth/invalid-credential' || c === 'auth/wrong-password' || c === 'auth/user-not-found') return err(esSup ? 'Contraseña incorrecta.' : 'PIN incorrecto.');
            if (c === 'auth/too-many-requests') return err('Demasiados intentos. Espera unos minutos.');
            if (c === 'auth/network-request-failed') return err('Sin conexión a internet.');
            if (c === 'auth/operation-not-allowed' || c === 'auth/admin-restricted-operation') return err('Falta activar el registro de cuentas en Firebase. Avísale a tu supervisor.');
            console.error(x); err('No se pudo entrar (' + (c || 'error') + ').');
        }
    };
}

// ---------- Ya adentro ----------
let vuelta = 0;
async function iniciar(intento = 0) {
    const esta = ++vuelta, empezo = Date.now();
    $app.innerHTML = `<div class="ct-cargando"><span class="ct-gira"></span></div>`;
    // Justo después de entrar, Firebase a veces tarda unos segundos en reconocer la sesión: se espera y se vuelve a intentar solo
    const otraVez = async (e) => {
        if (e?.code !== 'permission-denied' || intento >= 5 || esta !== vuelta || !E.yo) return false;
        detener(); await new Promise(r => setTimeout(r, 700 * (intento + 1))); await B.refrescar?.();
        if (esta === vuelta && E.yo) iniciar(intento + 1); return true;
    };
    // Si el supervisor le reinició el PIN, esta sesión ya no sirve: se le pide crear uno nuevo
    if (E.yo.v != null && E.yo.id !== SUPER) {
        const c = await B.cuenta(E.yo.id);
        if (c && c !== 'sinReglas' && c.v !== E.yo.v) { await salir(); return; }
        if (c && c !== 'sinReglas' && !c.creada) B.marcarCreada?.(E.yo.id, E.yo.v).catch(() => {}); // por si no se alcanzó a guardar al crear el PIN
    }
    E.v2 = await B.conV2?.().catch(() => false) || false; // con las reglas de antes no hay respuestas, reacciones ni lo demás
    try {
        E.equipo = await B.equipo(); E.nombres = Object.fromEntries(E.equipo.map(x => [x.id, x.nombre]));
    } catch (e) { if (await otraVez(e)) return; return sinPermiso(e); }
    const mal = async (e) => { console.error(e); if (e?.code !== 'permission-denied' || esta !== vuelta) return; if (Date.now() - empezo < 20000 && await otraVez(e)) return; sinPermiso(e); };
    let perfil;
    try { perfil = await B.miPerfil(); } catch (e) { if (await otraVez(e)) return; return sinPermiso(e); }
    if (esta !== vuelta) return;
    fuera.push(B.oirPerfiles((p) => { E.perfiles = p; pintar(); }, mal));
    fuera.push(B.oirLecturas((l) => { E.lect = l; pintarLista(); avisarEstado(); }, mal));
    fuera.push(B.oirSalas(alCambiarSalas, mal));
    fuera.push(B.oirDifusiones(alCambiarDifusiones, mal));
    // Si el supervisor le reinicia el PIN mientras está dentro: se le pide crear uno nuevo al momento
    if (E.yo.v != null && E.yo.id !== SUPER) fuera.push(B.oirCuenta(E.yo.id, (c) => { if (c && E.yo && c.v !== E.yo.v) { toast('<b>Se reinició tu PIN.</b><span>Crea uno nuevo para seguir en el chat.</span>'); salir(); } }, (e) => console.warn('chat_cuentas', e)));
    armar();
    if (!perfil) pantallaPerfil(true);
}

function sinPermiso(e) {
    console.error('chat', e);
    if (e?.code === 'permission-denied') decirAfuera({ tipo: 'estado', sinLeer: 0, noListo: true });
    if (e?.code !== 'permission-denied') { $app.innerHTML = pantallaSimple('wifi-x', 'No se pudo abrir el chat', 'Revisa tu internet y vuelve a intentar.', '<button class="bt pri" onclick="location.reload()">Reintentar</button>'); return; }
    if (E.yo?.id !== SUPER) { $app.innerHTML = pantallaSimple('lock-key', 'El chat todavía no está listo', 'Falta un permiso en Firebase. Avísale a tu supervisor.', '<button class="bt pri" onclick="location.reload()">Revisar otra vez</button>'); return; }
    $app.innerHTML = `<div class="ct-pant"><div class="caja" style="max-width:560px">${avIco('lock-key', 'grande')}<h1>Falta un permiso en Firebase</h1>
        <p class="lead">El chat guarda conversaciones privadas, así que Firebase no lo abre hasta que pegues sus reglas. Se hace una sola vez:</p>
        <ol style="padding-left:20px;line-height:1.6"><li><a href="https://console.firebase.google.com/project/tratocom-d38e7/firestore/rules" target="_blank" rel="noopener">Abre las reglas de Firestore</a>.</li>
        <li>Pícale <b>Copiar las reglas del chat</b> aquí abajo.</li>
        <li>En Firebase no borres nada. Baja hasta el final de tus reglas: las dos últimas líneas solo tienen <code>}</code>. Pega lo copiado justo <b>antes</b> de esas dos líneas.</li>
        <li>Pulsa <b>Publicar</b>, espera un minuto y revisa otra vez.</li></ol>
        <div class="fila-bt" style="justify-content:flex-start;margin-top:14px"><button class="bt pri" id="copiar-reglas"><i class="ph-bold ph-copy"></i>Copiar las reglas del chat</button><button class="bt" onclick="location.reload()">Revisar otra vez</button></div>
        <p class="nota" id="copiado"></p></div></div>`;
    $('#copiar-reglas').onclick = async () => { try { const t = await (await fetch('reglas.txt', { cache: 'no-store' })).text(); await navigator.clipboard.writeText(t); $('#copiado').textContent = 'Copiadas. Ahora pégalas en Firebase.'; } catch (x) { $('#copiado').innerHTML = 'No se pudieron copiar. Ábrelas aquí: <a href="reglas.txt" target="_blank">reglas.txt</a>'; } };
}

// =====================================================================
// DATOS QUE LLEGAN
// =====================================================================
function alCambiarSalas(salas) {
    const antes = E.conocidos, k0 = E.salaOida, firma = (x) => JSON.stringify([x?.vistos || null, x?.fijado || null]);
    const cambioAbierta = k0 && E.vista.t === 'sala' && firma(E.salas[k0]) !== firma(salas[k0]); // el "Visto" o lo fijado de la conversación abierta
    E.salas = salas;
    const ahora = {}; Object.entries(salas).forEach(([k, s]) => ahora[k] = s.ultimo?.ts || 0);
    if (antes) Object.entries(salas).forEach(([k, s]) => {
        const u = s.ultimo; if (!u || !u.ts || u.ts <= (antes[k] || 0) || u.ts <= (E.lect[k] || 0) || u.de === E.yo.id || !meToca(k)) return;
        if (viendo(k)) return;
        const quien = `${corto(u.de)}${lider(u.de) ? ` (${puesto(u.de)})` : ''}`, aMi = u.menciona?.includes(E.yo.id) ? ' te mencionó' : u.respA === E.yo.id ? ' te respondió' : '';
        notificar(k === 'general' ? `${quien}${aMi} en Toda la plantilla` : nombre(u.de) + (lider(u.de) ? ` · ${puesto(u.de)}` : '') + aMi, plano(u.texto, 110), { t: 'sala', sala: k }, u.de);
    });
    E.conocidos = ahora; E.listo = true;
    pintarLista(); avisarEstado();
    if (cambioAbierta && $('#vista')) pintarSala($('#vista'));
    if (E.vista.t === 'sala' && E.vista.sala === 'general' && !salas.general && !E.yo.esSuper) pintarVista();
}
function alCambiarDifusiones(difs) {
    const antes = E.difConocidas; E.difs = difs;
    if (antes) difs.filter(d => !antes.has(d.id) && porLeer(d)).forEach(d => notificar(`Aviso de ${nombre(d.de)}${lider(d.de) ? ` · ${puesto(d.de)}` : ''}`, plano(d.texto, 110), { t: 'avisos' }, d.de));
    E.difConocidas = new Set(difs.map(d => d.id));
    pintarLista(); avisarEstado();
    if (['avisos'].includes(E.vista.t)) pintarAvisos();
}
const visible = () => !document.hidden && abierto;
const viendo = (sala) => visible() && E.vista.t === 'sala' && E.vista.sala === sala;
function notificar(titulo, texto, a, de) {
    if (EMBED) { decirAfuera({ tipo: 'nuevo', titulo, texto, sonar: PREFS.sonido, a: a.t, sala: a.sala || '', foto: fotoAfuera(de), lider: lider(de), jefe: de === SUPER }); return; }
    sonar(); toast(`<b${lider(de) ? ' class="n-lider"' : de === SUPER ? ' class="n-jefe"' : ''}>${esc(titulo)}</b><span>${esc(texto)}</span>`, () => ir(a));
}
let ultimoEstado = '';
function avisarEstado() {
    if (!E.yo) return;
    const n = totalSinLeer(), k = n + '|' + E.listo;
    if (!EMBED) { document.title = (n ? `(${n}) ` : '') + 'Chat OMT'; return; }
    if (k !== ultimoEstado) { ultimoEstado = k; decirAfuera({ tipo: 'estado', sinLeer: n, listo: true }); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) marcarLoVisto(); });
// Sin internet: una franja arriba. Lo que escriban se guarda y sale solo cuando vuelve
function franjaRed() {
    let f = document.getElementById('ct-red');
    if (navigator.onLine) { f?.remove(); return; }
    if (!f) { f = document.createElement('div'); f.id = 'ct-red'; f.className = 'ct-red'; f.setAttribute('role', 'status'); f.innerHTML = '<i class="ph-bold ph-wifi-x"></i><span>Sin internet. Lo que escribas sale cuando vuelva.</span>'; document.body.appendChild(f); }
}
// Si las reglas nuevas se publican con el chat abierto (o no había internet al abrir), lo nuevo se prende solo, sin recargar
async function revisarV2() { if (E.yo && !E.v2 && await B.conV2?.().catch(() => false)) { E.v2 = true; if ($('#vista')) { E.salaOida = null; pintarVista(); } } }
addEventListener('online', revisarV2); setInterval(revisarV2, 15 * 60000);
addEventListener('online', franjaRed); addEventListener('offline', franjaRed); franjaRed();

// =====================================================================
// LO QUE SE VE
// =====================================================================
function armar() {
    $app.className = 'ct';
    $app.innerHTML = `<section class="ct-lado" aria-label="Conversaciones">
            <header class="ct-cab"><div class="crece"><h1><span class="ct-marca" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>Chat OMT</h1><small${lider(E.yo.id) ? ' class="n-lider"' : ''}>${E.yo.esSuper ? puesto(E.yo.id) : esc(nombre(E.yo.id))}</small></div>
                <button class="bt-i" data-ir="ajustes" title="Ajustes" aria-label="Ajustes">${av(E.yo.id, 'chico')}</button>
                ${EMBED ? `<button class="bt-i" data-cerrar title="Cerrar" aria-label="Cerrar"><i class="ph-bold ph-x"></i></button>` : !EXT ? `<a class="bt-i" href="${E.yo.esSuper ? '../super/dash.html' : '../'}" title="Volver a la página" aria-label="Volver"><i class="ph-bold ph-house"></i></a>` : ''}
            </header>
            <div class="ct-lista" id="lista"></div>
        </section>
        <section class="ct-vista" id="vista" aria-live="polite"></section>`;
    if (!armar.ya) { armar.ya = true; $app.addEventListener('click', clicGeneral); }
    if (matchMedia('(min-width: 720px)').matches && E.vista.t === 'lista') E.vista = { t: 'sala', sala: 'general' };
    pintar();
}
function pintar() { if (!$('#lista')) return; pintarLista(); if (['sala', 'avisos'].includes(E.vista.t)) pintarVista(); const b = $('[data-ir="ajustes"]'); if (b) b.innerHTML = av(E.yo.id, 'chico'); }

function itemSala(k) {
    const s = E.salas[k] || {}, u = s.ultimo, nuevo = sinLeerSala(k), act = E.vista.t === 'sala' && E.vista.sala === k ? ' activo' : '';
    let fig, tit, et = '';
    if (k === 'general') { fig = avIco('users-three'); tit = 'Toda la plantilla'; }
    else if (meToca(k)) { const o = otroDe(k, E.yo.id); fig = av(o); tit = nom(o); et = eti(o); }
    else { const [a, b] = k.split('__').slice(1); fig = `<span class="par">${av(a)}${av(b)}</span>`; tit = `${nom(a, nombre(a).split(' ')[0])} y ${nom(b, nombre(b).split(' ')[0])}`; }
    const prev = u ? `${u.de === E.yo.id || k === 'general' || !meToca(k) ? (u.de === E.yo.id ? esc(corto(u.de)) : nom(u.de, corto(u.de))) + ': ' : ''}${esc(plano(u.texto, 70))}` : (k === 'general' ? 'Escríbele a todos' : 'Sin mensajes');
    return `<button class="ct-it${nuevo ? ' nuevo' : ''}${act}" data-sala="${esc(k)}">${fig}<span class="tx"><span class="n"><b>${tit}</b>${et}<time>${cuando(u?.ts)}</time></span>
        <span class="p"><span>${prev}</span>${!meToca(k) ? '<i class="ph-bold ph-eye ojo" title="Solo lectura"></i>' : nuevo ? (u.menciona?.includes(E.yo.id) || u.respA === E.yo.id ? '<span class="cuenta arroba" title="Te mencionaron o te respondieron">@</span>' : '<span class="cuenta">1</span>') : ''}</span></span></button>`;
}
function pintarLista() {
    const L = $('#lista'); if (!L || !E.yo) return;
    const ult = (k) => E.salas[k]?.ultimo?.ts || 0;
    const privs = Object.keys(E.salas).filter(esPrivada);
    const mias = privs.filter(meToca).sort((a, b) => ult(b) - ult(a)), equipo = privs.filter(k => !meToca(k)).sort((a, b) => ult(b) - ult(a));
    const nDif = difSinLeer().length, ud = E.difs[0];
    const avisos = `<button class="ct-it${nDif ? ' nuevo' : ''}${['avisos', 'nuevoAviso'].includes(E.vista.t) ? ' activo' : ''}" data-ir="avisos">${avIco('megaphone')}<span class="tx">
        <span class="n"><b>Avisos</b><time>${cuando(ud?.ts)}</time></span>
        <span class="p"><span>${ud ? esc(plano(ud.texto, 70)) : E.yo.esSuper ? 'Manda un aviso a todos o a quien elijas' : 'Aquí te llegan los avisos'}</span>${nDif ? `<span class="cuenta">${nDif}</span>` : ''}</span></span></button>`;
    L.innerHTML = `${avisos}${itemSala('general')}
        <div class="ct-sec"><span>${E.yo.esSuper ? 'Tus chats' : 'Tus chats'}</span><button data-ir="nuevoChat"><i class="ph-bold ph-plus"></i>Nuevo</button></div>
        ${mias.length ? mias.map(itemSala).join('') : '<p class="ct-vacio-l">Escríbele a alguien del equipo con <b>Nuevo</b>.</p>'}
        ${E.yo.esSuper ? `<div class="ct-sec"><span>Chats del equipo</span></div>${equipo.length ? equipo.map(itemSala).join('') : '<p class="ct-vacio-l">Cuando los asesores hablen entre ellos, aparecen aquí. Solo los ves, no escribes.</p>'}` : ''}`;
}

function ir(v) {
    if (v.t === 'sala' && v.sala === E.vista.sala && E.vista.t === 'sala') { $app.classList.add('en-vista'); return; }
    guardarBorrador(); E.vista = v; $app.classList.toggle('en-vista', v.t !== 'lista');
    if (v.t === 'lista' && matchMedia('(min-width: 720px)').matches) E.vista = { t: 'sala', sala: 'general' };
    pintarLista(); pintarVista();
}
function clicGeneral(e) {
    const s = e.target.closest('[data-sala]'); if (s) return ir({ t: 'sala', sala: s.dataset.sala });
    const i = e.target.closest('[data-ir]'); if (i) return ir({ t: i.dataset.ir });
    if (e.target.closest('[data-atras]')) return ir({ t: 'lista' });
    const a = e.target.closest('[data-a]'); if (a && !a.closest('.acc, #msgs')) { if (a.dataset.a === 'buscar') return abrirBuscar(); if (a.dataset.a === 'desfijar') return hacer('desfijar', {}); }
    const m = e.target.closest('#ct-arriba [data-ir-m]'); if (m) return irAMensaje(m.dataset.irM);
}

// ---------- La parte derecha ----------
function pintarVista() {
    const V = $('#vista'); if (!V) return;
    const t = E.vista.t;
    if (t !== 'sala') { E.fueraMsgs?.(); E.fueraMsgs = null; E.salaOida = null; }
    if (t === 'sala') return pintarSala(V);
    if (t === 'avisos') return pintarAvisos();
    if (t === 'nuevoAviso') return pintarNuevoAviso(V);
    if (t === 'nuevoChat') return pintarNuevoChat(V);
    if (t === 'ajustes') return pintarAjustes(V);
    V.innerHTML = '';
}
const cabVista = (fig, titulo, sub, extra = '') => `<header class="ct-cab"><button class="bt-i solo-angosto" data-atras aria-label="Regresar"><i class="ph-bold ph-arrow-left"></i></button>${fig}
    <div class="crece"><h2>${titulo}</h2>${sub ? `<small>${sub}</small>` : ''}</div>${extra}${EMBED ? `<button class="bt-i solo-angosto" data-cerrar aria-label="Cerrar"><i class="ph-bold ph-x"></i></button>` : ''}</header>`;

// ---------- Una conversación ----------
// Lo nuevo (con las reglas v2): responder a un mensaje, reacciones, @menciones, corregir y borrar lo tuyo, fijar un mensaje, "Visto",
// buscar, la raya de "Mensajes nuevos" y el botón para bajar. Con las reglas de antes se ve y funciona como antes.
const REAC = ['👍', '❤️', '😂', '😮', '🙏', '✅'];
const normal = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const primerNombre = (id) => nombre(id).split(/\s+/)[0] || id;
const puedoEscribir = (k) => meToca(k);
const puedoFijar = (k) => E.v2 && meToca(k) && (esPrivada(k) || E.yo.esSuper);
const puedoBorrarOtro = (m) => E.yo.esSuper && (E.yo.id === SUPER || m.de !== SUPER);
const borrador = { clave: (k) => `chatBorr:${E.yo.id}:${k}`,
    leer(k) { if (k in E.borradores) return E.borradores[k]; try { return localStorage.getItem(this.clave(k)) || ''; } catch (e) { return ''; } },
    poner(k, t) { E.borradores[k] = t; try { t ? localStorage.setItem(this.clave(k), t) : localStorage.removeItem(this.clave(k)); } catch (e) {} } };
/** Personas a las que se puede mencionar en esta conversación */
const mencionables = (k) => k === 'general' ? [{ id: SUPER, nombre: SUPER_NOMBRE }, ...E.equipo].filter(x => x.id !== E.yo.id) : esPrivada(k) ? [otroDe(k, E.yo.id)].map(id => ({ id, nombre: nombre(id) })) : [];
/** @Nombre resaltado. Solo en el texto, no dentro de las etiquetas */
function conMenciones(html, m) {
    const ids = new Set(m.menciona || []); if (!ids.size && !html.includes('@')) return html;
    const por = {}; [{ id: SUPER }, ...E.equipo].forEach(x => { por[normal(primerNombre(x.id))] = x.id; });
    return html.split(/(<[^>]+>)/).map((p, i) => i % 2 ? p : p.replace(/(^|[\s(])@([A-Za-zÁÉÍÓÚÑáéíóúñü]{2,})/g, (t, a, n) => {
        const id = por[normal(n)]; if (!id) return t; return `${a}<span class="menc${id === E.yo.id ? ' yo' : ''}">@${n}</span>`;
    })).join('');
}

function oirSala(k) {
    E.fueraMsgs?.();
    E.fueraMsgs = B.oirMensajes(k, (L) => {
        const nuevos = !E.primeraVez && !E.cargandoMas, ultimoAntes = E.msgs[E.msgs.length - 1]?.id; E.msgs = L;
        pintarMensajes(nuevos && L.length && L[L.length - 1].id !== ultimoAntes); E.primeraVez = false; E.cargandoMas = false; marcarLoVisto();
    }, (e) => { console.error(e); const m = $('#msgs'); if (m) m.innerHTML = `<div class="ct-vacio"><i class="ph-bold ph-wifi-x"></i>No se pudieron cargar los mensajes.</div>`; }, E.cuantos);
}
function verAnteriores() { const M = $('#msgs'); E.guardaAbajo = M ? M.scrollHeight - M.scrollTop : 0; E.cuantos += 80; E.cargandoMas = true; oirSala(E.salaOida); }
function pintarSala(V) {
    const k = E.vista.sala, leo = !meToca(k), priv = esPrivada(k);
    let fig, tit, sub;
    if (k === 'general') { fig = avIco('users-three'); tit = 'Toda la plantilla'; sub = `${E.equipo.length + 1} personas · lo ven todos`; }
    else if (!leo) { const o = otroDe(k, E.yo.id); fig = av(o); tit = nom(o); sub = eti(o) || puesto(o) || 'Chat privado'; }
    else { const [a, b] = k.split('__').slice(1); fig = `<span class="par">${av(a)}${av(b)}</span>`; tit = `${nom(a)} y ${nom(b)}`; sub = 'Chat entre asesores'; }
    const extra = `<button class="bt-i" data-a="buscar" title="Buscar en la conversación" aria-label="Buscar en la conversación"><i class="ph-bold ph-magnifying-glass"></i></button>`;
    if (E.salaOida !== k || !$('#msgs')) {
        cerrarPop();
        V.innerHTML = `${cabVista(fig, tit, sub, extra)}
            <div id="ct-arriba">${barraFijado(k)}</div>
            ${priv ? `<div class="ct-priv"><i class="ph-bold ph-${leo ? 'eye' : 'lock-simple'}"></i><span>${leo ? 'Solo lectura. Los asesores saben que el supervisor y el team leader pueden ver sus chats.' : E.yo.id === SUPER ? `Chat privado con tu ${puesto(otroDe(k, SUPER)).toLowerCase() || 'asesor'}.` : conSuper(k) ? (E.yo.esSuper ? 'Chat privado con tu supervisor.' : 'Chat interno de la campaña: tu supervisor puede ver esta conversación.') : E.yo.esSuper ? 'Chat privado con tu asesor. Tu supervisor también lo puede ver.' : 'Chat interno de la campaña: tu supervisor y tu team leader pueden ver esta conversación.'}</span></div>` : ''}
            <div class="ct-msgs-env"><div class="ct-msgs" id="msgs"><div class="ct-vacio"><span class="ct-gira"></span></div></div>
                <button class="ct-abajo" id="abajo" hidden aria-label="Ir a lo más nuevo"><i class="ph-bold ph-arrow-down"></i><span class="cuenta" hidden></span></button></div>
            ${leo ? `<div class="ct-solo"><i class="ph-bold ph-eye"></i> Estás viendo un chat entre asesores. Aquí no puedes escribir.</div>` : cajaEscribir(k)}`;
        E.fueraMsgs?.(); E.salaOida = k; E.msgs = []; E.primeraVez = true; E.accion = null; E.busca = null; E.abajoN = 0; E.sel = null; E.cuantos = 80;
        E.desde = sinLeerSala(k) && E.lect[k] ? E.lect[k] : 0; // la raya de "Mensajes nuevos" se queda donde estaba al abrir
        oirSala(k);
        const M = $('#msgs');
        M.addEventListener('scroll', () => { cerrarPop(); const cerca = M.scrollHeight - M.scrollTop - M.clientHeight < 120; if (cerca) E.abajoN = 0; botonAbajo(!cerca); }, { passive: true });
        M.addEventListener('click', clicMensajes);
        M.addEventListener('dblclick', (e) => { const f = e.target.closest('.ct-m'); if (f && E.v2 && puedoEscribir(k) && !e.target.closest('a,button') && matchMedia('(hover: hover)').matches) { getSelection()?.removeAllRanges(); responder(f.dataset.m); } });
        $('#abajo').onclick = () => { M.scrollTo({ top: M.scrollHeight, behavior: animar() ? 'smooth' : 'auto' }); E.abajoN = 0; botonAbajo(false); };
        if (!leo) armarCaja(k);
    } else {
        const c = $('.ct-cab', V); if (c) c.outerHTML = cabVista(fig, tit, sub, extra);
        const a = $('#ct-arriba'); if (a) a.innerHTML = barraFijado(k) + (E.busca ? barraBuscar() : '');
        if (E.busca) armarBuscar(); pintarMensajes(false);
    }
}
const animar = () => document.documentElement.classList.contains('pocas') ? false : !matchMedia('(prefers-reduced-motion: reduce)').matches;
function botonAbajo(ver) { const b = $('#abajo'); if (!b) return; b.hidden = !ver; const c = $('.cuenta', b); c.hidden = !E.abajoN; c.textContent = E.abajoN > 9 ? '9+' : E.abajoN; }
function barraFijado(k) {
    const f = E.v2 && E.salas[k]?.fijado; if (!f) return '';
    const o = msgPorId(f.id); if (o?.borrado) return ''; const txt = o ? o.texto : f.texto;
    return `<div class="ct-fijo"><button class="crece" data-ir-m="${esc(f.id)}" title="Ir al mensaje"><i class="ph-fill ph-push-pin"></i><span><b>${nom(f.de, f.de === E.yo.id ? 'Tú' : primerNombre(f.de))}:</b> ${esc(plano(txt, 140))}</span></button>
        ${puedoFijar(k) ? `<button class="bt-i chico" data-a="desfijar" title="Quitar de arriba" aria-label="Quitar de arriba"><i class="ph-bold ph-x"></i></button>` : ''}</div>`;
}

function htmlMensaje(m, i, ctx) {
    const { ver, grupo, k } = ctx, antes = E.msgs[i - 1], sig = E.msgs[i + 1];
    const mio = m.de === E.yo.id && !ver, raya = ctx.raya === m.id;
    const junto = !raya && antes && antes.de === m.de && m.ts - antes.ts < 5 * 60000 && mismoDia(antes.ts, m.ts) && !m.resp;
    const ultimoDelBloque = !(sig && sig.de === m.de && sig.ts - m.ts < 5 * 60000 && mismoDia(sig.ts, m.ts) && !sig.resp && ctx.raya !== sig.id);
    const cl = `${mio ? ' mio' : ''}${m.de === SUPER ? (mio ? ' jefe-yo' : ' jefe') : lider(m.de) ? (mio ? ' lider-yo' : ' lider') : ''}${junto ? '' : ' sig'}${ultimoDelBloque ? ' fin' : ''}${m.borrado ? ' borrado' : ''}${m.pend ? ' pend' : ''}${(m.menciona || []).includes(E.yo.id) && !mio ? ' me-mencionan' : ''}${E.sel === m.id ? ' sel' : ''}`;
    // La cita se lee del mensaje original si está cargado (así refleja si lo corrigieron o borraron); la copia guardada es solo para los muy viejos
    const orig = m.resp && msgPorId(m.resp.id), citaTxt = orig ? (orig.borrado ? '' : orig.texto) : m.resp?.texto;
    const cita = m.resp ? `<button class="cita${m.resp.de === SUPER ? ' jefe' : lider(m.resp.de) ? ' lider' : ''}" data-ir-m="${esc(m.resp.id)}" title="Ir al mensaje"><b>${esc(m.resp.de === E.yo.id ? 'Tú' : nombre(m.resp.de))}</b><span>${esc(plano(citaTxt, 140)) || '<i>Mensaje borrado</i>'}</span></button>` : '';
    const cuerpo = m.borrado ? `<p class="ct-borrado"><i class="ph-bold ph-prohibit"></i> Mensaje borrado</p>` : `<div class="fmt">${conMenciones(formatear(m.texto), m)}</div>`;
    let estado = '';
    if (mio) {
        if (m.pend) estado = `<i class="ph-bold ph-clock est" title="Se manda cuando haya internet"></i>`;
        else if (ctx.vistoHasta != null) estado = m.ts <= ctx.vistoHasta ? `<i class="ph-bold ph-checks est visto" title="Visto"></i>` : `<i class="ph-bold ph-check est" title="Enviado"></i>`;
    }
    const hora_ = `<span class="hora">${m.editado && !m.borrado ? '<span class="ed">editado</span>' : ''}${hora(m.ts)}${estado}</span>`;
    const R = m.reac && Object.keys(m.reac).length ? reacciones(m) : '';
    const acc = !m.borrado && !m.pend ? `<div class="acc" role="toolbar" aria-label="Acciones del mensaje">
            ${E.v2 && puedoEscribir(k) ? `<button data-a="resp" title="Responder" aria-label="Responder"><i class="ph-bold ph-arrow-bend-up-left"></i></button><button data-a="reac" title="Reaccionar" aria-label="Reaccionar"><i class="ph-bold ph-smiley"></i></button>` : ''}
            <button data-a="mas" title="Más" aria-label="Más"><i class="ph-bold ph-dots-three"></i></button></div>` : '';
    return `${raya ? '<div class="ct-raya" id="raya"><span>Mensajes nuevos</span></div>' : ''}<div class="ct-m${cl}" data-m="${esc(m.id)}">
        ${!mio ? (ultimoDelBloque ? av(m.de, 'chico') : '<span class="hueco"></span>') : ''}
        <div class="cu"><div class="gl">${!mio && !junto && grupo ? `<span class="quien">${esc(nombre(m.de))}${puesto(m.de) ? ` <small>· ${puesto(m.de)}</small>` : ''}</span>` : ''}${cita}${cuerpo}${hora_}</div>${R}</div>
        ${acc}</div>`;
}
function reacciones(m) {
    const por = {}; Object.entries(m.reac).forEach(([q, e]) => { if (e) (por[e] = por[e] || []).push(q); });
    const puedo = E.v2 && puedoEscribir(E.salaOida);
    return `<div class="reacs">${Object.entries(por).sort((a, b) => b[1].length - a[1].length).map(([e, q]) => `<button class="reac${q.includes(E.yo.id) ? ' mia' : ''}" ${puedo ? `data-reac="${esc(e)}"` : 'disabled'} title="${esc(q.map(x => x === E.yo.id ? 'Tú' : primerNombre(x)).join(', '))}"><span>${esc(e)}</span>${q.length > 1 ? `<b>${q.length}</b>` : ''}</button>`).join('')}</div>`;
}

function pintarMensajes(llegan) {
    const M = $('#msgs'); if (!M) return;
    const k = E.salaOida, ver = !meToca(k), grupo = k === 'general' || ver;
    const abajo = M.scrollHeight - M.scrollTop - M.clientHeight < 120 || E.primeraVez;
    if (!E.msgs.length) { M.innerHTML = `<div class="ct-vacio"><i class="ph-bold ph-chat-teardrop-dots"></i>${k === 'general' ? 'Todavía no hay mensajes. Saluda al equipo.' : ver ? 'Sin mensajes.' : 'Escribe el primer mensaje.'}</div>`; return; }
    const raya = E.desde ? E.msgs.find(m => m.ts > E.desde && m.de !== E.yo.id)?.id : null;
    const otro = esPrivada(k) && !ver ? otroDe(k, E.yo.id) : null, vistoHasta = E.v2 && otro ? (E.salas[k]?.vistos?.[otro] || 0) : null;
    const ctx = { ver, grupo, k, raya, vistoHasta };
    let h = `<div class="primero"></div>${E.msgs.length >= E.cuantos ? '<button class="ct-mas" data-a="anteriores"><i class="ph-bold ph-clock-counter-clockwise"></i>Ver mensajes anteriores</button>' : ''}`, dia = null;
    E.msgs.forEach((m, i) => { if (!dia || !mismoDia(dia, m.ts)) { h += `<div class="ct-dia">${esc(diaTxt(m.ts))}</div>`; dia = m.ts; } h += htmlMensaje(m, i, ctx); });
    const yaEstaba = !E.primeraVez, arriba = M.scrollTop;
    M.innerHTML = h;
    if (llegan) { const u = M.lastElementChild; if (u?.classList.contains('ct-m') && animar()) u.classList.add('llega'); }
    if (E.guardaAbajo) { M.scrollTop = M.scrollHeight - E.guardaAbajo; E.guardaAbajo = 0; } // al ver los anteriores no brinca
    else if (E.primeraVez && raya) { const r = $('#raya', M); M.scrollTop = Math.max(0, r.offsetTop - 60); botonAbajo(M.scrollHeight - M.scrollTop - M.clientHeight > 120); }
    else if (abajo) M.scrollTop = M.scrollHeight;
    else if (yaEstaba) { M.scrollTop = arriba; if (llegan && E.msgs[E.msgs.length - 1]?.de !== E.yo.id) { E.abajoN++; botonAbajo(true); } }
    const u = E.msgs[E.msgs.length - 1]; if (llegan && u?.de === E.yo.id) M.scrollTop = M.scrollHeight; // lo que yo mando siempre se ve
    if (E.busca) marcarHallados();
}
/** Brinca a un mensaje y lo ilumina un momento */
function irAMensaje(id) {
    const f = $(`.ct-m[data-m="${CSS.escape(id)}"]`, $('#msgs'));
    if (!f) { toast('Ese mensaje ya no está cargado.'); return; }
    f.scrollIntoView({ block: 'center', behavior: animar() ? 'smooth' : 'auto' });
    f.classList.remove('brilla'); void f.offsetWidth; f.classList.add('brilla'); setTimeout(() => f.classList.remove('brilla'), 1800);
}
function clicMensajes(e) {
    const ir_ = e.target.closest('[data-ir-m]'); if (ir_) { e.preventDefault(); return irAMensaje(ir_.dataset.irM); }
    const r = e.target.closest('[data-reac]'); if (r) { const f = r.closest('.ct-m'); return ponerReaccion(f.dataset.m, r.dataset.reac); }
    if (e.target.closest('[data-a="anteriores"]')) return verAnteriores();
    const a = e.target.closest('.acc [data-a]'); if (a) { e.stopPropagation(); const f = a.closest('.ct-m'); return accion(a.dataset.a, f.dataset.m, a); }
    // En el teléfono no hay "pasar el mouse": tocar el mensaje muestra sus botones
    const f = e.target.closest('.ct-m'); if (f && !e.target.closest('a') && !matchMedia('(hover: hover)').matches) {
        const ya = f.classList.contains('sel'); $$('.ct-m.sel', $('#msgs')).forEach(x => x.classList.remove('sel')); E.sel = ya ? null : f.dataset.m; if (!ya) f.classList.add('sel');
    }
}
const msgPorId = (id) => E.msgs.find(m => m.id === id);
function accion(a, id, boton) {
    const m = msgPorId(id); if (!m) return;
    if (a === 'resp') return responder(id);
    if (a === 'reac') return abrirPop(boton, `<div class="pop-reac">${REAC.map(e => `<button data-pr="${e}" aria-label="${e}" class="${m.reac?.[E.yo.id] === e ? 'on' : ''}">${e}</button>`).join('')}</div>`, (b) => { if (b.dataset.pr) { ponerReaccion(id, b.dataset.pr); return true; } });
    if (a === 'mas') {
        const k = E.salaOida, mio = m.de === E.yo.id && meToca(k), fijo = E.salas[k]?.fijado?.id === id;
        const ops = [];
        if (E.v2 && puedoEscribir(k)) ops.push(['resp', 'arrow-bend-up-left', 'Responder']);
        ops.push(['copiar', 'copy', 'Copiar texto']);
        if (puedoFijar(k)) ops.push([fijo ? 'desfijar' : 'fijar', 'push-pin', fijo ? 'Quitar de arriba' : 'Fijar arriba']);
        if (E.v2 && mio) ops.push(['editar', 'pencil-simple', 'Corregir']);
        if (E.v2 && mio) ops.push(['borrarMio', 'trash', 'Borrar']);
        else if (puedoBorrarOtro(m)) ops.push(['borrarTodo', 'trash', mio ? 'Borrar' : 'Borrar para todos']);
        abrirPop(boton, `<div class="pop-menu" role="menu">${ops.map(([q, i, t]) => `<button role="menuitem" data-op="${q}" class="${q.startsWith('borrar') ? 'peligro' : ''}"><i class="ph-bold ph-${i}"></i>${t}</button>`).join('')}</div>`, (b) => {
            const op = b.dataset.op; if (!op) return;
            if (op.startsWith('borrar') && !b.classList.contains('seguro')) { b.classList.add('seguro'); b.innerHTML = '<i class="ph-bold ph-warning"></i>Pícale otra vez para borrar'; return false; }
            hacer(op, m); return true;
        });
    }
}
async function hacer(op, m) {
    const k = E.salaOida, ult = E.msgs[E.msgs.length - 1]?.id === m.id ? { ts: m.ts } : null;
    try {
        if (op === 'resp') responder(m.id);
        else if (op === 'copiar') { await navigator.clipboard.writeText(plano(m.texto, 99999)); toast('<b>Copiado</b>'); }
        else if (op === 'fijar') { await B.fijar(k, m); }
        else if (op === 'desfijar') { await B.fijar(k, null); }
        else if (op === 'editar') editarMensaje(m);
        else if (op === 'borrarMio') await B.borrarMio(k, m.id, ult);
        else if (op === 'borrarTodo') await B.borrarMensaje(k, m.id);
    } catch (e) { console.error(e); toast(e?.code === 'permission-denied' ? 'No tienes permiso para eso.' : 'No se pudo. Revisa tu internet.'); }
}
async function ponerReaccion(id, emoji) {
    const m = msgPorId(id); if (!m || !E.v2) return;
    const quitar = m.reac?.[E.yo.id] === emoji;
    m.reac = { ...(m.reac || {}) }; if (quitar) delete m.reac[E.yo.id]; else m.reac[E.yo.id] = emoji; pintarMensajes(false); // se ve al momento
    try { await B.reaccionar(E.salaOida, id, quitar ? null : emoji); } catch (e) { console.error(e); toast('No se guardó la reacción.'); }
}

// Ventanita flotante (reacciones y el menú de "Más")
function abrirPop(ancla, html, alPicar) {
    cerrarPop(); const p = document.createElement('div'); p.className = 'ct-pop'; p.id = 'ct-pop'; p.innerHTML = html; document.body.appendChild(p);
    const r = ancla.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    let x = Math.min(Math.max(8, r.right - w), innerWidth - w - 8), y = r.top - h - 6; if (y < 8) y = r.bottom + 6;
    p.style.left = x + 'px'; p.style.top = Math.min(y, innerHeight - h - 8) + 'px';
    p.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && alPicar(b) !== false) cerrarPop(); });
    setTimeout(() => document.addEventListener('pointerdown', fueraPop, true), 0);
    $('button', p)?.focus({ preventScroll: true });
}
function fueraPop(e) { if (!e.target.closest('#ct-pop')) cerrarPop(); }
function cerrarPop() { $('#ct-pop')?.remove(); document.removeEventListener('pointerdown', fueraPop, true); }

// ---------- Buscar dentro de la conversación ----------
const barraBuscar = () => `<div class="ct-buscar"><i class="ph-bold ph-magnifying-glass"></i><input id="q-msg" placeholder="Buscar en esta conversación" aria-label="Buscar en esta conversación" autocomplete="off">
    <span class="nota" id="q-n"></span><button class="bt-i chico" data-q="-1" aria-label="Anterior"><i class="ph-bold ph-caret-up"></i></button><button class="bt-i chico" data-q="1" aria-label="Siguiente"><i class="ph-bold ph-caret-down"></i></button>
    <button class="bt-i chico" data-q="x" aria-label="Cerrar búsqueda"><i class="ph-bold ph-x"></i></button></div>`;
function abrirBuscar() {
    if (E.busca) { $('#q-msg')?.focus(); return; }
    E.busca = { q: '', i: 0, ids: [] }; $('#ct-arriba').insertAdjacentHTML('beforeend', barraBuscar()); armarBuscar(); $('#q-msg').focus();
}
function armarBuscar() {
    const q = $('#q-msg'); if (!q) return; q.value = E.busca.q;
    q.oninput = () => { E.busca.q = q.value; E.busca.i = 0; marcarHallados(true); };
    q.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); mover(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarBuscar(); } };
    $$('[data-q]', $('.ct-buscar')).forEach(b => b.onclick = () => b.dataset.q === 'x' ? cerrarBuscar() : mover(+b.dataset.q));
    marcarHallados();
}
function mover(d) { const B_ = E.busca; if (!B_?.ids.length) return; B_.i = (B_.i + d + B_.ids.length) % B_.ids.length; marcarHallados(true); }
function marcarHallados(irAlli) {
    const B_ = E.busca, M = $('#msgs'); if (!B_ || !M) return;
    const q = normal(B_.q.trim());
    B_.ids = q.length < 2 ? [] : E.msgs.filter(m => !m.borrado && (normal(m.texto).includes(q) || normal(nombre(m.de)).includes(q))).map(m => m.id).reverse(); // del más nuevo al más viejo
    $$('.ct-m.hallado', M).forEach(x => x.classList.remove('hallado', 'actual'));
    B_.ids.forEach((id, n) => $(`.ct-m[data-m="${CSS.escape(id)}"]`, M)?.classList.add('hallado', ...(n === B_.i ? ['actual'] : [])));
    const t = $('#q-n'); if (t) t.textContent = q.length < 2 ? '' : B_.ids.length ? `${B_.i + 1} de ${B_.ids.length}` : 'Nada';
    if (irAlli && B_.ids.length) $(`.ct-m[data-m="${CSS.escape(B_.ids[B_.i])}"]`, M)?.scrollIntoView({ block: 'center' });
}
function cerrarBuscar() { E.busca = null; $('.ct-buscar')?.remove(); $$('.ct-m.hallado').forEach(x => x.classList.remove('hallado', 'actual')); $('#escribe textarea')?.focus(); }

/** Lo que estoy viendo cuenta como leído. En los chats de dos también avisa "Visto" */
function marcarLoVisto() {
    if (!E.yo || !visible() || E.vista.t !== 'sala') return;
    const k = E.vista.sala, u = E.msgs[E.msgs.length - 1]; if (!meToca(k) || !u || E.salaOida !== k) return;
    const t = Math.max(u.ts, E.salas[k]?.ultimo?.ts || 0);
    if ((E.lect[k] || 0) < t) {
        E.lect[k] = t; B.marcarSala(k, t).catch(() => {}); pintarLista(); avisarEstado();
        const delOtro = [...E.msgs].reverse().find(m => m.de !== E.yo.id);
        if (E.v2 && esPrivada(k) && delOtro && (E.salas[k]?.vistos?.[E.yo.id] || 0) < delOtro.ts) B.marcarVisto(k, delOtro.ts);
    }
}

// ---------- Escribir ----------
const HERR = [['negrita', 'text-b', 'Negritas (Ctrl+B)'], ['cursiva', 'text-italic', 'Cursivas (Ctrl+I)'], ['tachado', 'text-strikethrough', 'Tachado'], ['lista', 'list-bullets', 'Viñetas'], ['numeros', 'list-numbers', 'Lista numerada'], ['enlace', 'link', 'Enlace']];
const herramientas = (titulo) => `<div class="ct-herr" role="toolbar" aria-label="Formato">${HERR.concat(titulo ? [['titulo', 'text-h', 'Título']] : []).map(([q, i, t]) => `<button type="button" data-f="${q}" title="${t}" aria-label="${t}"><i class="ph-bold ph-${i}"></i></button>`).join('')}</div>`;
function cajaEscribir() {
    return `<form class="ct-escribe" id="escribe"><div id="ct-accion"></div><div class="ct-menc" id="menc" hidden role="listbox" aria-label="Mencionar a"></div><div class="ct-fila">
        <button type="button" class="bt-i ct-aa${E.formatoOn ? ' on' : ''}" id="aa" title="Formato" aria-label="Formato" aria-pressed="${E.formatoOn}"><i class="ph-bold ph-text-aa"></i></button>
        <div class="ct-caja">${E.formatoOn ? herramientas(false) : ''}<textarea rows="1" placeholder="${E.v2 ? 'Escribe un mensaje · @ para mencionar' : 'Escribe un mensaje'}" aria-label="Mensaje" maxlength="4000"></textarea></div>
        <button class="ct-enviar" id="enviar" disabled aria-label="Enviar" title="Enviar"><i class="ph-fill ph-paper-plane-right"></i></button></div></form>`;
}
const atajos = (ta, e) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && ['b', 'i'].includes(e.key.toLowerCase())) { e.preventDefault(); aplicarFormato(ta, e.key.toLowerCase() === 'b' ? 'negrita' : 'cursiva'); } };
const conHerramientas = (raiz, ta) => raiz.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { e.preventDefault(); aplicarFormato(ta, b.dataset.f); } });
/** La barrita arriba de la caja: a qué mensaje respondes, o que estás corrigiendo uno */
function pintarAccion() {
    const A = $('#ct-accion'), env = $('#enviar'); if (!A) return; const a = E.accion;
    A.innerHTML = !a ? '' : `<div class="ct-acc-barra${a.tipo === 'editar' ? ' ed' : ''}"><i class="ph-bold ph-${a.tipo === 'editar' ? 'pencil-simple' : 'arrow-bend-up-left'}"></i>
        <button type="button" class="crece" data-ir-m="${esc(a.m.id)}"><b>${a.tipo === 'editar' ? 'Corrigiendo tu mensaje' : `Respondiendo a ${esc(a.m.de === E.yo.id ? 'ti' : nombre(a.m.de))}`}</b><span>${esc(plano(a.m.texto, 120))}</span></button>
        <button type="button" class="bt-i chico" id="acc-x" title="Cancelar (Esc)" aria-label="Cancelar"><i class="ph-bold ph-x"></i></button></div>`;
    if (a) { $('#acc-x').onclick = cancelarAccion; $('[data-ir-m]', A).onclick = () => irAMensaje(a.m.id); }
    if (env) env.innerHTML = `<i class="ph-${a?.tipo === 'editar' ? 'bold ph-check' : 'fill ph-paper-plane-right'}"></i>`;
    const M = $('#msgs'); if (M && M.scrollHeight - M.scrollTop - M.clientHeight < 160) M.scrollTop = M.scrollHeight; // la barrita no tapa lo último
}
function responder(id) { const m = msgPorId(id); if (!m || !E.v2) return; E.accion = { tipo: 'resp', m }; pintarAccion(); const ta = $('#escribe textarea'); ta?.focus(); }
function editarMensaje(m) {
    const ta = $('#escribe textarea'); if (!ta) return;
    if (!E.accion || E.accion.tipo !== 'editar') E.guardado = ta.value; // lo que llevabas escrito regresa al terminar
    E.accion = { tipo: 'editar', m }; pintarAccion(); ta.value = m.texto; ta.dispatchEvent(new Event('input')); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
}
function cancelarAccion() {
    const ta = $('#escribe textarea'), ed = E.accion?.tipo === 'editar'; E.accion = null; pintarAccion();
    if (ed && ta) { ta.value = E.guardado || ''; E.guardado = ''; ta.dispatchEvent(new Event('input')); } ta?.focus();
}
function armarCaja(k) {
    const F = $('#escribe'), ta = $('textarea', F), env = $('#enviar'), MN = $('#menc');
    ta.value = borrador.leer(k); pintarAccion();
    let tB; const crecer = () => { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; env.disabled = !ta.value.trim(); };
    ta.addEventListener('input', () => { crecer(); if (E.accion?.tipo !== 'editar') { clearTimeout(tB); tB = setTimeout(() => borrador.poner(k, ta.value), 400); } buscarMencion(); }); crecer();
    // @menciones: al escribir @ salen los nombres
    let M = { lista: [], i: 0, desde: -1 };
    const cerrarM = () => { MN.hidden = true; M.lista = []; };
    function buscarMencion() {
        if (!E.v2) return; const c = ta.selectionStart, antes = ta.value.slice(0, c), r = /(^|\s)@([A-Za-zÁÉÍÓÚÑáéíóúñü]{0,20})$/.exec(antes);
        if (!r) return cerrarM();
        const q = normal(r[2]); M.desde = c - r[2].length - 1;
        M.lista = mencionables(k).filter(x => !q || normal(x.nombre).split(/\s+/).some(p => p.startsWith(q))).slice(0, 6); M.i = 0;
        if (!M.lista.length) return cerrarM();
        pintarM();
    }
    const pintarM = () => { MN.hidden = false; MN.innerHTML = M.lista.map((x, n) => `<button type="button" role="option" aria-selected="${n === M.i}" class="${n === M.i ? 'on' : ''}" data-mn="${n}">${av(x.id, 'mini')}<span>${nom(x.id, x.nombre)}</span>${eti(x.id)}</button>`).join(''); };
    const ponerM = (x) => { const n = '@' + primerNombre(x.id) + ' '; ta.setRangeText(n, M.desde, ta.selectionStart, 'end'); (E.menc = E.menc || new Set()).add(x.id); cerrarM(); ta.dispatchEvent(new Event('input')); ta.focus(); };
    MN.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-mn]'); if (b) { e.preventDefault(); ponerM(M.lista[+b.dataset.mn]); } });
    ta.addEventListener('blur', () => setTimeout(cerrarM, 150));
    ta.addEventListener('keydown', (e) => {
        if (!MN.hidden && M.lista.length) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); M.i = (M.i + (e.key === 'ArrowDown' ? 1 : -1) + M.lista.length) % M.lista.length; pintarM(); return; }
            if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); ponerM(M.lista[M.i]); return; }
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarM(); return; }
        }
        if (e.key === 'Escape' && E.accion) { e.preventDefault(); e.stopPropagation(); cancelarAccion(); return; }
        // Flecha arriba con la caja vacía: corregir tu último mensaje
        if (e.key === 'ArrowUp' && !ta.value && E.v2 && !E.accion) { const m = [...E.msgs].reverse().find(x => x.de === E.yo.id && !x.borrado && !x.pend); if (m) { e.preventDefault(); editarMensaje(m); } return; }
        atajos(ta, e); if (e.key !== 'Enter' || e.isComposing) return;
        const enviaConEnter = matchMedia('(hover: hover)').matches; // en computadora Enter envía y Shift+Enter baja de renglón
        if (enviaConEnter && !e.shiftKey) { e.preventDefault(); F.requestSubmit(); return; }
        if (seguirLista(ta)) e.preventDefault();
    });
    conHerramientas(F, ta);
    $('#aa').onclick = () => { E.formatoOn = !E.formatoOn; const v = ta.value, s = ta.selectionStart; F.outerHTML = cajaEscribir(); armarCaja(k); const t2 = $('#escribe textarea'); t2.value = v; t2.dispatchEvent(new Event('input')); t2.focus(); t2.setSelectionRange(s, s); };
    F.onsubmit = async (e) => {
        e.preventDefault(); const texto = ta.value.trim(); if (!texto) return;
        const a = E.accion;
        if (a?.tipo === 'editar') {
            if (texto === a.m.texto) return cancelarAccion();
            const ult = E.msgs[E.msgs.length - 1]?.id === a.m.id ? { ts: a.m.ts } : null;
            E.accion = null; pintarAccion(); ta.value = E.guardado || ''; E.guardado = ''; crecer();
            try { await B.editar(k, a.m.id, texto, ult); } catch (x) { console.error(x); toast('No se corrigió. Revisa tu internet.'); }
            return;
        }
        // A quién menciona: los que eligió de la lista y los @Nombre escritos a mano (si el nombre no se repite en el equipo)
        const cuenta = {}; mencionables(k).forEach(x => { const n = normal(primerNombre(x.id)); cuenta[n] = (cuenta[n] || 0) + 1; });
        const menciona = E.v2 ? mencionables(k).filter(x => { const n = normal(primerNombre(x.id)); return new RegExp(`(^|[\\s(])@${n}(?![a-z])`).test(normal(texto)) && (cuenta[n] === 1 || E.menc?.has(x.id)); }).map(x => x.id) : [];
        const extra = { ...(a?.tipo === 'resp' ? { resp: { id: a.m.id, de: a.m.de, texto: plano(a.m.texto, 140) } } : {}), ...(menciona.length ? { menciona } : {}) };
        ta.value = ''; borrador.poner(k, ''); E.accion = null; E.menc = null; pintarAccion(); crecer(); ta.focus();
        try { await B.enviar(k, texto, extra); }
        catch (x) { console.error(x); ta.value = texto; crecer(); toast(x?.code === 'permission-denied' ? 'No tienes permiso de escribir aquí.' : 'No se envió. Revisa tu internet.'); }
    };
    if (matchMedia('(hover: hover)').matches && (abierto || !EMBED)) setTimeout(() => ta.focus({ preventScroll: true }), 30);
}
function guardarBorrador() { const ta = $('#escribe textarea'); if (ta && E.salaOida && E.accion?.tipo !== 'editar') borrador.poner(E.salaOida, ta.value); }

// ---------- Avisos ----------
function pintarAvisos() {
    const V = $('#vista'); if (!V || E.vista.t !== 'avisos') return;
    const total = otros().length, de = (d) => (d.para.includes('TODOS') ? E.equipo.map(x => x.id) : d.para).filter(id => id !== d.de);
    const tarjeta = (d) => {
        const mio = d.leidos?.[E.yo.id], dest = de(d), leyeron = dest.filter(id => d.leidos?.[id]), faltan = dest.filter(id => !d.leidos?.[id]);
        const para = d.para.includes('TODOS') ? 'Para todos' : !E.yo.esSuper ? 'Para ti' : 'Para ' + d.para.map(id => nombre(id).split(' ')[0]).join(', ');
        const falta = porLeer(d), leer = `<button class="bt pri chico" data-leer="${esc(d.id)}"><i class="ph-bold ph-check"></i>Marcar como leído</button>`;
        return `<article class="ct-av${d.de === SUPER ? ' jefe' : lider(d.de) ? ' lider' : ''}${falta ? ' sinleer' : ''}" data-d="${esc(d.id)}">
            <header>${av(d.de, 'chico')}<div class="crece"><b>${nom(d.de)}${puesto(d.de) ? ` <small${lider(d.de) ? ' class="n-lider"' : ''}>· ${puesto(d.de)}</small>` : ''}</b><small>${esc(cuando(d.ts))}${mismoDia(d.ts, Date.now()) ? '' : ' · ' + hora(d.ts)} · ${esc(para)}</small></div>
                ${E.yo.esSuper && (E.yo.id === SUPER || d.de === E.yo.id) ? `<button class="bt-i" data-quitar="${esc(d.id)}" title="Borrar aviso" aria-label="Borrar aviso"><i class="ph-bold ph-trash"></i></button>` : ''}</header>
            <div class="fmt">${formatear(d.texto)}</div>
            <footer>${E.yo.esSuper
                ? `<div class="crece"><b style="font-size:13px">Leído por ${leyeron.length} de ${dest.length}</b><div class="barra"><i style="width:${dest.length ? Math.round(leyeron.length / dest.length * 100) : 0}%"></i></div></div>
                   <button class="bt chico" data-ver="${esc(d.id)}">${E.abiertos?.has(d.id) ? 'Ocultar' : 'Ver quién'}</button>${falta ? leer : ''}
                   ${E.abiertos?.has(d.id) ? `<div class="quienes" style="width:100%"><div><p>Ya leyeron</p>${leyeron.map(id => `<div>${av(id, 'mini')}<span>${nom(id)}</span><time>${cuando(d.leidos[id])}</time></div>`).join('') || '<span class="nota">Nadie todavía</span>'}</div>
                     <div><p>Faltan</p>${faltan.map(id => `<div>${av(id, 'mini')}<span>${nom(id)}</span></div>`).join('') || '<span class="leido"><i class="ph-bold ph-checks"></i>Todos</span>'}</div></div>` : ''}`
                : mio ? `<span class="leido"><i class="ph-bold ph-checks"></i>Leído ${esc(cuando(mio))}</span>` : falta ? `<span class="crece"></span>${leer}` : ''}
            </footer></article>`;
    };
    const lista = E.difs.slice().sort((a, b) => porLeer(b) - porLeer(a) || b.ts - a.ts);
    V.innerHTML = `${cabVista(avIco('megaphone'), 'Avisos', E.yo.esSuper ? `${total} asesores` : 'Márcalos como leídos al terminar de leerlos',
        E.yo.esSuper ? `<button class="bt pri chico" data-ir="nuevoAviso"><i class="ph-bold ph-plus"></i>Nuevo aviso</button>` : '')}
        <div class="ct-pag">${lista.length ? lista.map(tarjeta).join('') : `<div class="ct-vacio"><i class="ph-bold ph-megaphone"></i>${E.yo.esSuper ? 'Todavía no mandas avisos.' : 'No tienes avisos.'}</div>`}</div>`;
    $$('[data-leer]', V).forEach(b => b.onclick = async () => { b.disabled = true; try { await B.leerDifusion(b.dataset.leer); } catch (e) { b.disabled = false; toast('No se pudo marcar. Revisa tu internet.'); } });
    $$('[data-ver]', V).forEach(b => b.onclick = () => { E.abiertos = E.abiertos || new Set(); E.abiertos.has(b.dataset.ver) ? E.abiertos.delete(b.dataset.ver) : E.abiertos.add(b.dataset.ver); pintarAvisos(); });
    $$('[data-quitar]', V).forEach(b => b.onclick = async () => {
        if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.style.background = 'var(--rojo)'; b.style.color = '#fff'; b.title = 'Pícale otra vez para borrarlo'; setTimeout(() => { b.classList.remove('seguro'); b.style.background = b.style.color = ''; }, 3000); return; }
        try { await B.borrarDifusion(b.dataset.quitar); } catch (e) { toast('No se pudo borrar.'); }
    });
}

const otros = () => E.equipo.filter(x => x.id !== E.yo.id); // todos menos quien está viendo
function pintarNuevoAviso(V) {
    if (!E.yo.esSuper) return ir({ t: 'avisos' });
    const N = E.nuevoAviso = E.nuevoAviso || { todos: true, elegidos: new Set(), texto: '' };
    V.innerHTML = `${cabVista(avIco('megaphone'), 'Nuevo aviso', 'Les llega en la página y en la extensión')}
        <form class="ct-pag" id="f-aviso">
            <div><span class="etq" style="margin-top:0">¿Para quién?</span><div class="seg" role="group"><button type="button" data-para="todos" class="${N.todos ? 'on' : ''}">Todos (${otros().length})</button><button type="button" data-para="elegir" class="${N.todos ? '' : 'on'}">Elegir</button></div>
            ${N.todos ? '' : `<div class="elige">${otros().map(x => `<label>${av(x.id, 'chico')}<span class="crece">${nom(x.id, x.nombre)}${eti(x.id)}</span><input type="checkbox" value="${esc(x.id)}" ${N.elegidos.has(x.id) ? 'checked' : ''}></label>`).join('')}</div>
                <p class="nota" id="n-elegidos"></p>`}</div>
            <div><label class="etq" for="t-aviso">Mensaje</label><div class="editor">${herramientas(true)}<textarea id="t-aviso" maxlength="8000" placeholder="Escribe el aviso. Usa los botones para poner negritas, listas o un título."></textarea></div></div>
            <div><span class="etq">Así se va a ver</span><div class="previa fmt" id="previa"></div></div>
            <div class="fila-bt" style="justify-content:flex-end"><button type="button" class="bt" data-ir="avisos">Cancelar</button><button class="bt pri" id="mandar"><i class="ph-bold ph-paper-plane-right"></i>Enviar aviso</button></div>
        </form>`;
    const ta = $('#t-aviso'), prev = $('#previa'), btn = $('#mandar');
    ta.value = N.texto;
    const al = () => { N.texto = ta.value; prev.innerHTML = ta.value.trim() ? formatear(ta.value) : '<span class="nota">Aquí aparece tu aviso.</span>'; const n = N.todos ? otros().length : N.elegidos.size; btn.disabled = !ta.value.trim() || !n; const ne = $('#n-elegidos'); if (ne) ne.textContent = n ? `${n} ${n === 1 ? 'persona' : 'personas'}` : 'Elige al menos a una persona.'; };
    ta.addEventListener('input', al); ta.addEventListener('keydown', (e) => { atajos(ta, e); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && seguirLista(ta)) e.preventDefault(); }); conHerramientas($('.editor', V), ta); al();
    $$('[data-para]', V).forEach(b => b.onclick = () => { N.todos = b.dataset.para === 'todos'; pintarNuevoAviso(V); });
    $$('.elige input', V).forEach(c => c.onchange = () => { c.checked ? N.elegidos.add(c.value) : N.elegidos.delete(c.value); al(); });
    $('#f-aviso').onsubmit = async (e) => {
        e.preventDefault(); const texto = ta.value.trim(), para = N.todos ? ['TODOS'] : [...N.elegidos]; if (!texto || !para.length) return;
        btn.disabled = true; btn.innerHTML = '<span class="ct-gira" style="width:16px;height:16px;border-width:2px"></span>';
        try { await B.difundir(texto, para); E.nuevoAviso = null; toast('<b>Aviso enviado</b>'); ir({ t: 'avisos' }); }
        catch (x) { console.error(x); btn.disabled = false; btn.innerHTML = '<i class="ph-bold ph-paper-plane-right"></i>Enviar aviso'; toast('No se envió. Revisa tu internet.'); }
    };
    if (matchMedia('(hover: hover)').matches) ta.focus();
}

// ---------- Nuevo chat ----------
function pintarNuevoChat(V) {
    const gente = [...(E.yo.id === SUPER ? [] : [{ id: SUPER, nombre: SUPER_NOMBRE }]), ...otros()];
    V.innerHTML = `${cabVista(avIco('plus'), 'Nuevo chat', 'Elige con quién')}
        <div class="ct-pag"><div class="buscar"><i class="ph-bold ph-magnifying-glass"></i><input class="campo" id="busca" placeholder="Buscar" aria-label="Buscar"></div>
        ${E.yo.esSuper ? '' : AVISO_INTERNO}<div id="gente"></div></div>`;
    const pinta = () => {
        const q = $('#busca').value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        $('#gente').innerHTML = gente.filter(x => !q || x.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(q) || x.id.toLowerCase().includes(q))
            .map(x => `<button class="ct-it" data-sala="${esc(salaPrivada(E.yo.id, x.id))}">${av(x.id)}<span class="tx"><span class="n"><b>${nom(x.id, x.nombre)}</b></span><span class="p"><span>${eti(x.id) || puesto(x.id) || 'ID ' + esc(x.id)}</span></span></span></button>`).join('') || '<p class="ct-vacio-l">Nadie con ese nombre.</p>';
    };
    $('#busca').addEventListener('input', pinta); pinta();
    if (matchMedia('(hover: hover)').matches) $('#busca').focus();
}

// ---------- Ajustes y foto ----------
function editorPerfil(p) {
    const P2 = { foto: p?.foto || '', figura: p?.figura || '', color: p?.color || COLORES[1] };
    const html = `<div class="perfil-cab"><span id="pf-vista"></span>
        <div class="fila-bt"><label class="bt chico" style="cursor:pointer"><i class="ph-bold ph-camera"></i>Subir foto<input type="file" accept="image/*" id="pf-archivo" hidden></label><button type="button" class="bt chico" id="pf-quitar">Quitar foto</button></div></div>
        <span class="etq">O elige una figura</span><div class="figuras">${FIGURAS.map(f => `<button type="button" data-fig="${f}" aria-label="${f}">${f}</button>`).join('')}</div>
        <span class="etq">Color de fondo</span><div class="colores">${COLORES.map(c => `<button type="button" data-col="${c}" style="--c:${c}" aria-label="Color"></button>`).join('')}</div>`;
    const montar = (raiz) => {
        const vista = () => {
            const v = $('#pf-vista', raiz);
            v.innerHTML = fotoValida(P2.foto) ? `<span class="av grande"><img src="${P2.foto}" alt=""></span>` : P2.figura ? `<span class="av grande" style="--c:${P2.color}">${esc(P2.figura)}</span>` : av(E.yo.id, 'grande');
            $$('[data-fig]', raiz).forEach(b => b.classList.toggle('on', !P2.foto && b.dataset.fig === P2.figura));
            $$('[data-col]', raiz).forEach(b => b.classList.toggle('on', b.dataset.col === P2.color));
            $('#pf-quitar', raiz).hidden = !P2.foto;
        };
        $$('[data-fig]', raiz).forEach(b => b.onclick = () => { P2.figura = b.dataset.fig; P2.foto = ''; vista(); });
        $$('[data-col]', raiz).forEach(b => b.onclick = () => { P2.color = b.dataset.col; if (!P2.figura) P2.figura = FIGURAS[0]; P2.foto = ''; vista(); });
        $('#pf-quitar', raiz).onclick = () => { P2.foto = ''; if (!P2.figura) P2.figura = FIGURAS[0]; vista(); };
        $('#pf-archivo', raiz).onchange = async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            try { P2.foto = await achicar(f); vista(); } catch (x) { toast('No se pudo usar esa imagen. Prueba con otra.'); }
        };
        vista();
    };
    return { html, montar, valor: () => ({ ...P2, figura: P2.figura || (P2.foto ? '' : FIGURAS[0]) }) };
}
/** Recorta la foto en cuadrado y la deja de 160 px (pesa unos 10 KB) */
async function achicar(archivo) {
    const img = await createImageBitmap(archivo), lado = Math.min(img.width, img.height), c = document.createElement('canvas');
    c.width = c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 160, 160);
    g.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 160, 160);
    let q = .85, url = c.toDataURL('image/jpeg', q); while (url.length > 70000 && q > .4) { q -= .15; url = c.toDataURL('image/jpeg', q); }
    return url;
}
function pantallaPerfil(primera) {
    const ed = editorPerfil(E.perfiles[E.yo.id]);
    const div = document.createElement('div'); div.className = 'ct-pant';
    div.innerHTML = `<div class="caja"><h1>${primera ? `¡Hola, ${esc(nombre(E.yo.id).split(' ')[0])}!` : 'Tu foto de perfil'}</h1><p class="lead">Elige la foto o la figura que verá el equipo junto a tus mensajes.</p>
        ${primera && !E.yo.esSuper ? AVISO_INTERNO : ''}${ed.html}
        <p class="nota" style="text-align:center;margin-top:16px"><i class="ph-bold ph-gear-six"></i> Luego la puedes cambiar en <b>Ajustes</b>: tu foto, arriba a la derecha del chat.</p>
        <div class="fila-bt" style="margin-top:16px"><button class="bt" id="pf-luego">Ahora no</button><button class="bt pri" id="pf-ok">Listo</button></div></div>`;
    document.body.appendChild(div); ed.montar(div);
    const fin = async (v) => { try { await B.guardarPerfil(v); } catch (e) { console.error(e); toast('No se guardó la foto. Puedes cambiarla luego en Ajustes.'); } div.remove(); };
    $('#pf-ok', div).onclick = () => fin(ed.valor());
    $('#pf-luego', div).onclick = () => fin({ foto: '', figura: '', color: '' }); // queda con sus iniciales y ya no se le vuelve a pedir
}
function pintarAjustes(V) {
    const ed = editorPerfil(E.perfiles[E.yo.id]);
    V.innerHTML = `${cabVista(av(E.yo.id), 'Ajustes', esc(nombre(E.yo.id)))}
        <div class="ct-pag"><section><span class="etq" style="margin-top:0">Tu foto de perfil</span>${ed.html}<div class="fila-bt" style="justify-content:flex-end;margin-top:12px"><button class="bt pri chico" id="pf-guardar">Guardar foto</button></div></section>
        <label class="interruptor"><span><b>Sonido al llegar un mensaje</b><br><span class="nota">Un sonido bajito, solo en esta computadora.</span></span><input type="checkbox" id="aj-sonido" ${PREFS.sonido ? 'checked' : ''}></label>
        ${E.yo.esSuper ? `<section style="border-top:1px solid var(--borde);padding-top:12px"><b>PIN de tus asesores</b>
            <p class="nota">Nadie puede ver los PIN, ni tú. Si alguien olvida el suyo, pícale <b>Reiniciar PIN</b>: la próxima vez que entre crea uno nuevo.</p>
            <div class="elige" id="aj-pines" style="max-height:none"><p class="ct-vacio-l">Cargando…</p></div></section>`
            : `<p class="nota" style="border-top:1px solid var(--borde);padding-top:12px">El chat es interno de la campaña OMT. Tu supervisor y tu team leader pueden ver las conversaciones, también las privadas entre asesores.</p>`}
        ${E.yo.esSuper ? '' : `<button class="bt peligro" id="aj-salir"><i class="ph-bold ph-sign-out"></i>Salir del chat en esta computadora</button>`}</div>`;
    ed.montar(V);
    $('#pf-guardar').onclick = async () => { try { await B.guardarPerfil(ed.valor()); toast('<b>Foto guardada</b>'); } catch (e) { toast('No se guardó. Revisa tu internet.'); } };
    $('#aj-sonido').onchange = (e) => { PREFS.sonido = e.target.checked; guardarPrefs(); if (PREFS.sonido) sonar(); };
    if (E.yo.esSuper) pintarPines();
    $('#aj-salir')?.addEventListener('click', () => salir());
}

async function pintarPines() {
    const L = $('#aj-pines'); if (!L) return;
    let C = {};
    try { C = await B.cuentas(E.equipo.map(x => x.id)); }
    catch (e) {
        const c = e?.code || '', t = c === 'permission-denied' ? 'Firebase no dejó leer la lista: faltan las reglas del chat o no se publicaron.' : c === 'unavailable' ? 'No hay conexión con Firebase. Revisa tu internet.' : `No se pudo cargar la lista (${esc(c || e?.message || 'error')}).`;
        L.innerHTML = `<p class="ct-vacio-l">${t}</p><button type="button" class="bt chico" id="aj-pines-otra">Intentar otra vez</button>`; $('#aj-pines-otra').onclick = pintarPines; return;
    }
    L.innerHTML = E.equipo.map(x => `<label style="cursor:default">${av(x.id, 'chico')}<span class="crece">${nom(x.id, x.nombre)}<br><span class="nota">${C[x.id]?.creada ? 'Ya tiene PIN' : C[x.id] ? 'Reiniciado: crea uno nuevo al entrar' : 'Todavía no entra al chat'}</span></span>
        ${C[x.id]?.creada && (E.yo.id === SUPER || !lider(x.id)) ? `<button type="button" class="bt chico" data-pin="${esc(x.id)}">Reiniciar PIN</button>` : ''}</label>`).join('');
    $$('[data-pin]', L).forEach(b => b.onclick = async () => {
        if (!b.classList.contains('seguro')) { b.classList.add('seguro', 'peligro'); b.textContent = '¿Seguro?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('seguro', 'peligro'); b.textContent = 'Reiniciar PIN'; } }, 3000); return; }
        b.disabled = true; try { await B.reiniciarPin(b.dataset.pin); toast(`<b>Listo.</b> ${esc(nombre(b.dataset.pin))} creará un PIN nuevo al entrar.${lider(b.dataset.pin) ? '<span>Después confirma su puesto de team leader en Personal.</span>' : ''}`); pintarPines(); } catch (e) { console.error(e); b.disabled = false; b.classList.remove('seguro', 'peligro'); b.textContent = 'Reiniciar PIN'; toast(e?.code === 'permission-denied' ? '<b>No se pudo reiniciar.</b><span>Firebase no lo dejó: pega otra vez las reglas completas del chat.</span>' : e?.code === 'unavailable' ? '<b>No se pudo reiniciar.</b><span>No hay conexión con Firebase.</span>' : `<b>No se pudo reiniciar.</b><span>${esc(e?.code || e?.message || 'Error')}</span>`); }
    });
}

arrancar();
