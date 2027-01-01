// =====================================================================
// content.js: vive dentro de Touchpoint
//  - lee en qué estado está el asesor y le avisa a background.js
//  - pregunta antes de una pausa sin lugar o de cerrar sesión debiendo tiempo
//  - le pasa los datos a la barrita (barra.js)
// =====================================================================
(() => {
if (globalThis.__trackerVivo) return; globalThis.__trackerVivo = true;
const VERSION = chrome.runtime.getManifest().version, L = chrome.storage.local, B = TrackerBarra;
const vivo = () => !!chrome.runtime?.id; // false: la extensión se actualizó y este script ya no sirve (ya entró el nuevo)
const enviar = async (m) => { try { return await chrome.runtime.sendMessage(m); } catch (e) { return null; } };
const { hhmm, hms, durS } = OMT;
const SUPER = '17620', esSuper = () => miId === SUPER; // el supervisor: se cuenta su tiempo, sin turnos de pausa, sin preguntas al salir y sin avisos de encuestas

// undefined (y no null): así el primer estado, aunque sea "Disponible", SÍ se envía y queda registrada la primera conexión del día
let ultimo, miId = null, mia = null, espera = null, red = true, act = null, turnosActivo = true, sinId = false; // sinId: en esta PC no hace falta (la de un supervisor, por ejemplo)
let listo = false, anterior = false; // listo: ya se sabe con qué versión de background.js se habla · anterior: es una vieja y no se dejó cambiar
let saliendo = false, forzado = false; // saliendo: ya le dio a cerrar sesión · forzado: lo está sacando la extensión
let dentroDesde = 0; // desde cuándo se ve su sesión en esta pestaña, sin que se haya ido. Con eso se sabe si una "salida" fue falsa
let observador = null, observado = null;

// Botón "Cerrar sesión" (Touchpoint nuevo: <li ng-click="Logout()"> dentro del menú de Configuración)
const LOGOUT = 'li[ng-click*="Logout"], .gadget.logout', botonSalir = () => document.querySelector(LOGOUT), estadoTP = () => document.querySelector('.gadget.status');
const PREGUNTA_TP = 'button[ng-click*="buttons.ok"], .modal-footer .btn-primary, .modal .btn-primary'; // el "¿Seguro que quieres salir?" de Touchpoint
const hayPregunta = () => [...document.querySelectorAll(PREGUNTA_TP)].some(e => e.getClientRects().length); // que se vea: una ventana escondida no cuenta

// ---------- Sacarlo por tiempo ----------
// Confirma el "¿Seguro que quieres salir?" de Touchpoint, si aparece
function confirmarSalida() {
    let n = 0; const t = setInterval(() => {
        const ok = document.querySelector('button[ng-click*="buttons.ok"]') || document.querySelector('.modal-footer .btn-primary') || document.querySelector('.modal .btn-primary') || document.querySelector('.btn.btn-primary');
        if (ok) { ok.click(); clearInterval(t); } else if (++n >= 10) clearInterval(t); // 5 segundos sin pregunta: cerró directo
    }, 500);
}
function sacar() {
    saliendo = forzado = true; tSalida = Date.now(); let b = botonSalir();
    if (b) { b.click(); confirmarSalida(); return; }
    // Plan B: abrir el menú de Configuración para que se dibuje la opción y reintentar
    const menu = document.querySelector('.gadget.Settings .ui-next-gadget.settings, .ui-next-gadget.settings');
    if (!menu) { console.error('Tracker: no encuentro "Cerrar sesión" ni el menú de Configuración.'); return; }
    menu.click(); setTimeout(() => { b = botonSalir(); if (b) { b.click(); confirmarSalida(); } else console.error('Tracker: no encuentro "Cerrar sesión" ni abriendo el menú.'); }, 500);
}
chrome.runtime.onMessage.addListener((q, de, responder) => {
    if (q.action === 'FORZAR_LOGOUT') { console.warn('Tracker: se acabó el tiempo, cerrando sesión…'); sacar(); }
    if (q.action === 'AVISO') B.aviso({ ...q, dura: q.dura ?? (q.clave === 'limite' ? 0 : 25) });
    if (q.action === 'HAY_SESION') responder(vivo() && miId === q.agenteId && !saliendo && !!estadoTP()); // cerraron otra pestaña: ¿aquí sigue su sesión?
});

// ---------- Leer el estado de Touchpoint ----------
function cambio(nuevo) {
    if (!listo || saliendo || nuevo === ultimo || !miId) return;
    const habia = ultimo !== undefined; ultimo = nuevo;
    enviar({ action: 'CAMBIAR', agenteId: miId, estado: nuevo, ts: Date.now(), desde: dentroDesde }).then(r => { if (r !== true && !anterior && ultimo === nuevo) ultimo = undefined; }); // no llegó: se reintenta en 3 s
    ['dosmin', 'limite', 'comer', 'lugar'].forEach(B.quitarAviso); if (habia) revisarDespues(nuevo);
    setTimeout(pulso, 500);
}
function leerEstado(e) {
    if (saliendo || !vivo()) return;
    const t = (e.getAttribute('tooltip') || '').toUpperCase(), c = (e.className || '').toLowerCase(), tiene = (...p) => p.some(x => t.includes(x));
    // Primero los estados específicos (el tooltip trae el nombre del estado + el tiempo)
    if (tiene('COMIDA', 'LUNCH')) return cambio('food');
    if (tiene('REPOSO', 'BAÑO', 'SANITARIO', 'PERSONAL')) return cambio('bath');
    if (tiene('CALIDAD', 'QUALITY', 'FEEDBACK', 'COACHING')) return cambio('quality');
    if (c.includes('available') || tiene('AVAILABLE') || (tiene('DISPONIBLE') && !tiene('NO DISPONIBLE'))) return cambio(null);
    if (!c.includes('pending') && tiene('RELEASED', 'NO LISTO')) cambio(null);
}
/** Se vuelve a enganchar si Touchpoint redibuja el elemento, y cada 3 s relee por si el observador no disparó */
function enganchar() {
    const e = estadoTP(); if (!e) return; if (!dentroDesde) dentroDesde = Date.now();
    if (e !== observado) { observador?.disconnect(); observado = e; observador = new MutationObserver(() => leerEstado(e)); observador.observe(e, { attributes: true, attributeFilter: ['tooltip', 'class'] }); }
    leerEstado(e);
}

// ---------- Cerrar sesión ----------
document.addEventListener('click', (e) => { if (vivo() && !forzado && e.target.closest?.(LOGOUT)) seSalio(); }, true);
let tSalida = 0, sinTP = 0, seArrepintio = 0;
function seSalio() {
    saliendo = true; ultimo = undefined; tSalida = Date.now();
    if (miId && listo) enviar({ action: 'SALIR', agenteId: miId, ts: tSalida });
    setTimeout(pulso, 500);
}
/** Cada segundo: ¿de verdad se salió? Si canceló la pregunta de Touchpoint, si volvió a entrar sin recargar la página o si no se le pudo
 *  sacar y ya está Disponible, se sigue registrando. */
function vigilarSalida() {
    const hay = !!estadoTP();
    if (!hay) { if (++sinTP >= 3) dentroDesde = 0; if (seArrepintio && Date.now() - seArrepintio < 120000 && !saliendo) { seArrepintio = 0; seSalio(); } return; }
    if (saliendo && sinTP >= 3) { saliendo = forzado = false; ultimo = undefined; observado = null; }     // volvió a entrar
    else if (saliendo && Date.now() - tSalida > 10000 && !hayPregunta() && (!forzado || /available/i.test(estadoTP().className))) { if (!forzado) seArrepintio = Date.now(); saliendo = forzado = false; ultimo = undefined; enganchar(); }
    sinTP = 0;
}
addEventListener('pagehide', () => { if (vivo() && miId && ultimo !== undefined) try { L.set({ cerro: Date.now() }); } catch (e) {} });

// ---------- Pulso: "estoy viva y veo Touchpoint" (cada 30 s; background.js lo sube cada minuto) ----------
const YO = Math.random().toString(36).slice(2); // esta pestaña
async function pulso() {
    if (!vivo() || !listo) return; const e = estadoTP(), hay = !!e;
    const diag = { touchpoint: hay && !(saliendo && !forzado), botonSalida: !!(botonSalir() || document.querySelector('.ui-next-gadget.settings')), estadoTP: (e?.getAttribute('tooltip') || '').trim().split(' - ')[0].trim(),
        estado: !hay || saliendo ? 'sin_sesion' : ultimo || 'trabajando', llamada: hay && sabeLlamada(), llamadaDesde: (hay && llamada) || 0, desde: hay ? dentroDesde : 0, host: location.host, version: VERSION, ts: Date.now(), agenteId: miId, pestana: YO };
    if (miId) enviar({ action: 'PULSO', agenteId: miId, diag });
    const { diag: g } = await L.get('diag'); // con dos pestañas abiertas, la que no tiene sesión no pisa a la que sí
    if (hay || !g?.touchpoint || g.pestana === YO || Date.now() - g.ts > 90000) L.set({ diag });
}

// =====================================================================
// TURNOS DE COMIDA Y BAÑO
// Se intercepta el clic en el motivo de "No listo" antes de que Touchpoint lo reciba, se consulta quién está
// fuera y, si se puede, se deja pasar el clic. Lo mismo al cerrar sesión debiendo tiempo.
// =====================================================================
const PALABRAS = { food: ['COMIDA', 'LUNCH'], bath: ['REPOSO', 'BAÑO', 'BANO', 'SANITARIO', 'PERSONAL'], quality: ['CALIDAD', 'QUALITY', 'FEEDBACK', 'COACHING'] };
let pasa = { que: null, hasta: 0 }, permiso = { cat: null, ts: 0 }, revisando = false, tBajo = 0; // pasa: el clic que ya autorizamos no se vuelve a revisar

function categoriaDe(txt) {
    const t = (txt || '').toUpperCase().trim(); if (!t || t.includes('\n') || t.length > 30 || /\d:\d\d/.test(t)) return null; // solo una opción suelta: corta, sin saltos de línea y sin cronómetro
    const cats = Object.keys(PALABRAS).filter(c => PALABRAS[c].some(p => t.includes(p))); return cats.length === 1 ? cats[0] : null;
}
function opcionTocada(e) {
    for (let i = 0; e && e !== document.body && i < 4; i++, e = e.parentElement) {
        if (e.id === 'tracker-omt') return null; const txt = e.innerText || e.textContent || '';
        if (txt.trim().includes('\n')) return null; // ya es un contenedor con varias opciones
        const cat = categoriaDe(txt); if (cat) return cat;
    }
    return null;
}
async function pedirOcupacion() {
    const r = await Promise.race([enviar({ action: 'OCUPACION', agenteId: miId }), new Promise(x => setTimeout(x, 6000, null))]); // sin respuesta: no bloquear
    if (r && turnosActivo !== (r.activo !== false)) L.set({ turnosActivo: turnosActivo = r.activo !== false });
    return r || null;
}
const TXT = {
    food: { lugar: 'comiendo', ir: 'Sí, ir a comer', lleno: 'Todavía no puedes salir a comer' },
    bath: { lugar: 'en el baño', ir: 'Sí, ir al baño', lleno: 'El baño está lleno' },
    quality: { lugar: 'en calidad', ir: 'Sí, continuar', lleno: 'Calidad está llena' }
};
/** null: puede salir. Si no, la pregunta que hay que hacerle ({ lleno: true } si de plano no hay lugar) */
function evaluar(cat, oc) {
    const max = oc?.max?.[cat] || 0, fuera = oc?.fuera?.[cat] || [], x = TXT[cat]; if (oc?.activo === false || !max || !fuera.length) return null;
    const uno = (p) => cat === 'food' ? `<b>${B.esc(p.nombre)}</b> salió a comer a las <b>${hms(p.inicio)}</b> y ${p.vuelve > Date.now() ? `le faltan <b>${durS((p.vuelve - OMT.enPunto(Date.now())) / 1000)}</b> para regresar` : 'ya debería estar de regreso'}` : `<b>${B.esc(p.nombre)}</b> está ${x.lugar} desde las ${hms(p.inicio)}`;
    if (fuera.length < max) return { icono: cat, tono: cat, titulo: '¿Aún así deseas ir?', texto: `Toma en cuenta que ${fuera.map(uno).join(' y ')}.`, botones: [{ v: 'no', t: 'Cancelar' }, { v: 'si', t: x.ir, pri: true }] };
    return { lleno: true, icono: cat, tono: cat, titulo: x.lleno, texto: `${fuera.length === 1 ? uno(fuera[0]) + '.' : `Ya hay ${fuera.length} personas ${x.lugar}:<br>• ${fuera.map(uno).join('<br>• ')}`}<br><br>Solo se permite${max === 1 ? '' : 'n'} ${max} a la vez. ${cat === 'food' ? `Puedes irte a comer cuando regrese ${max === 1 ? '' : 'alguno '}o le queden ${oc.margenComidaMin} minutos o menos de comida.` : 'Espera a que regrese alguno.'}`,
        botones: [...(cat === 'quality' ? [] : [{ v: 'avisar', t: 'Avísame cuando haya lugar' }]), { v: 'no', t: 'Entendido', pri: true }] };
}
async function avisame(cat) {
    espera = cat ? { cat, ts: Date.now() } : null; await enviar({ action: 'ESPERAR', cat }); pintar();
    if (cat) B.aviso({ clave: 'espera', tono: 'ok', titulo: 'Te aviso en cuanto haya lugar', texto: 'Sigue trabajando, yo estoy al pendiente.', dura: 5 });
}
/** ¿Debe tiempo? La pregunta antes de cerrar sesión, o null si ya puede irse */
function preguntaSalida() {
    if (esSuper()) return null;
    const d = datos(); if (!d || d.sinId || !d.dentro) return null; const { m, ahora, dia: { enP, c, J } } = d;
    const botones = [{ v: 'si', t: 'Salir de todos modos' }, { v: 'no', t: 'Quedarme', pri: true }];
    if (enP) return { icono: 'salir', tono: 'danger', titulo: `Estás en ${{ bath: 'baño', food: 'comida', quality: 'calidad' }[c.activo]}`, texto: 'Si cierras sesión, el tiempo de tu pausa sigue contando hasta que vuelvas a entrar.', botones };
    if (!J || J.cumplio || J.falta <= 60 || ahora >= J.cierra) return null;
    const r = OMT.renglonJornada(J, { ahora }), det = r?.det.length ? `<br><br>${r.det.join(' · ')}` : '', falta = durS(J.falta);
    return { icono: 'arena', tono: 'warn', titulo: `Te faltan ${falta} para tus 8 horas`, botones,
        texto: ahora < J.salida && m.turno?.salida ? `Tu turno termina a las <b>${hhmm(J.salida)}</b>. El tiempo que estés fuera de Touchpoint se suma a tu hora de salida.${r ? `<br><br>${r.t}.` : ''}` : `${r ? r.t + '.' : `Las completas a las <b>${hms(J.sale)}</b>.`} ¿Seguro que quieres salir?${det}` };
}

// Repite el clic completo, como si fuera del mouse, sobre lo que tocó
function repetirClic(que, e, x, y) {
    pasa = { que, hasta: Date.now() + 1500 }; const o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, button: 0 };
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) e.dispatchEvent(t.startsWith('p') ? new PointerEvent(t, { ...o, pointerType: 'mouse', isPrimary: true }) : new MouseEvent(t, o));
}
function interceptar(e) {
    if (!vivo() || saliendo || e.target.id === 'tracker-omt') return;
    const salir = e.target.closest?.(LOGOUT), cat = salir || !turnosActivo || esSuper() ? null : opcionTocada(e.target), pregunta = salir && preguntaSalida();
    if (Date.now() < pasa.hasta && pasa.que === (salir ? 'salir' : cat)) return;
    if (salir ? !pregunta && !revisando : !cat || cat === ultimo) return; // no es de lo nuestro, o ya está en esa pausa
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    if (e.type === 'pointerdown') tBajo = Date.now();
    if (revisando || !(e.type === 'pointerdown' || (e.type === 'click' && Date.now() - tBajo > 3000))) return; // el resto del clic solo se frena (un clic solo, sin bajar el botón, es del teclado)
    revisando = true; const donde = e.target, x = e.clientX, y = e.clientY;
    (async () => {
        if (salir) {
            if (await B.preguntar({ ...pregunta, sigue: preguntaSalida }) !== 'si') return;
            revisando = false; const b = donde.isConnected ? donde : botonSalir(); if (b) return repetirClic('salir', b, x, y); // aunque su menú ya se haya cerrado, el botón sigue ahí
            document.querySelector('.ui-next-gadget.settings')?.click(); setTimeout(() => { const b = botonSalir(); if (b) repetirClic('salir', b, x, y); }, 400); return;
        }
        const oc = await pedirOcupacion(), p = evaluar(cat, oc), r = p && await B.preguntar({ ...p, sigue: () => evaluar(cat, oc) });
        if (r === 'avisar') avisame(cat); if (p && r !== 'si') return;
        permiso = { cat, ts: Date.now() }; revisando = false; repetirClic(cat, donde, x, y);
    })().catch(() => { if (!salir) repetirClic(cat, donde, x, y); }).finally(() => { revisando = false; });
}
['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(t => addEventListener(t, interceptar, true));

// Red de seguridad: si Touchpoint cambió a comida o baño sin pasar por la revisión (por ejemplo con otro botón),
// se revisa, se le avisa y queda registrado para el supervisor.
async function revisarDespues(cat) {
    if (esSuper()) return;
    if ((cat !== 'food' && cat !== 'bath') || (permiso.cat === cat && Date.now() - permiso.ts < 15000)) return;
    const p = evaluar(cat, await pedirOcupacion()); if (!p?.lleno || ultimo !== cat) return;
    enviar({ action: 'PAUSA_NO_PERMITIDA', agenteId: miId, estado: cat });
    B.preguntar({ ...p, titulo: `${p.titulo}: regresa a Disponible`, texto: `${p.texto}<br><br><b>Quedó registrado para tu supervisor.</b>`, botones: [{ v: 'no', t: 'Entendido', pri: true }] });
}

// =====================================================================
// ENCUESTAS: el gadget se abre una sola vez, al iniciar turno y antes de la primera llamada, y se queda abierto todo el turno.
// Al terminar cada llamada solo hay que picarle a su botón azul.
//  - La pestaña "Interactions (1)" de Touchpoint dice si hay una llamada.
//  - El gadget se busca por su nombre ("Encuestas" o "Survey") en los iconos y en las pestañas. Solo se le dice que está cerrado si en esta PC
//    ya se le ha visto abierto; si no, no hay forma de saberlo y nomás se le recuerda al iniciar turno.
// =====================================================================
const cuantas = () => { const n = /\((\d+)\)/.exec(document.querySelector('.tab-title.interaction .tab-title-text')?.textContent || ''); return n ? +n[1] : null; };
const ES_ENC = /encuest|survey/i, seLlama = (e) => ES_ENC.test(['tooltip', 'uib-tooltip', 'title', 'aria-label', 'class'].map(a => e.getAttribute(a)).join(' '));
const iconoEnc = () => [...document.querySelectorAll('.gadget, .ui-next-gadget')].find(seLlama), pestanaEnc = () => [...document.querySelectorAll('li.tab .tab-title-text')].find(e => ES_ENC.test(e.textContent));
let llamada = 0, huboLlamada = false, vioInter = 0; // llamada: desde cuándo está en una (0: no está) · vioInter: cuándo se vio por última vez la pestaña Interactions
/** ¿Está en llamada? null = no se sabe: no se encuentra la pestaña Interactions, que es donde se ve (10 s de gracia, por si Touchpoint la está redibujando) */
const sabeLlamada = () => Date.now() - vioInter < 10000 ? !!llamada : null;
globalThis.TrackerEnLlamada = () => !!llamada || (cuantas() || 0) > 0; // el chat (chat.js) no suena mientras esté en llamada
let enc = null, encDesde = 0;         // el gadget: true abierto, false cerrado, null no se sabe
let encFue = false, encYa = 0, encDicho = false; // encFue: se vio abierto en esta sesión · encYa: cuándo le picó a su icono o dijo que ya está · encDicho: ya se le avisó que está cerrado
let encSirve = false, avisoEnc = '';  // encSirve: en esta PC sí se reconoce cuando está abierto · avisoEnc: día en que ya se le recordó al iniciar

function abrirEnc() {
    const g = iconoEnc(); encYa = Date.now(); B.quitarAviso('encuestas');
    if (g) (g.querySelector('.ui-next-gadget') || g).click(); else noSirve(); // sin icono, el botón dice "Ya está abierto"
}
const noSirve = () => { enc = null; if (encSirve) L.set({ encSirve: encSirve = false }); };
const recienEntro = () => !!mia?.ses?.primeraConexion && Date.now() - mia.ses.primeraConexion < 600000;
/** Lo que hay que decirle: 'inicio' (antes de su primera llamada), 'ya' (está cerrado y ya debería estar abierto) o nada */
function faltaEnc() {
    if (enc || encYa || (enc === false && Date.now() - encDesde < 6000)) return ''; // unos segundos de gracia: Touchpoint tarda en dibujarse
    return !encFue && !huboLlamada && recienEntro() ? 'inicio' : enc === false ? 'ya' : '';
}
function vigilarEncuestas() {
    if (esSuper()) return;
    if (!estadoTP() || saliendo) { enc = null; encFue = encDicho = false; encYa = 0; return; }
    const ahora = Date.now(), a = pestanaEnc() ? true : encSirve ? false : null;
    if (a !== enc) { enc = a; encDesde = ahora; encDicho = false; if (a) B.quitarAviso('encuestas'); }
    if (a) { encFue = true; encYa = 0; if (!encSirve && !llamada && ahora - encDesde > 20000) L.set({ encSirve: encSirve = true }); }
    else if (a === false && encYa && ahora - encYa > 15000) noSirve(); // lo abrió y no se reconoce: no se le insiste
    const falta = ultimo === null && miId ? faltaEnc() : ''; if (!falta || (falta === 'ya' ? encDicho : avisoEnc === mia.dia)) return; // en una pausa no hace falta
    if (falta === 'ya') encDicho = true; else L.set({ avisoEnc: avisoEnc = mia.dia });
    B.aviso({ clave: 'encuestas', icono: 'encuesta', tono: falta === 'ya' ? 'warn' : 'marca', dura: 40, boton: { t: iconoEnc() ? 'Abrir encuestas' : 'Ya está abierto', alPicar: abrirEnc }, titulo: encFue ? 'Se cerró encuestas' : 'Abre el gadget de encuestas',
        texto: encFue ? 'Ábrelo otra vez y déjalo abierto todo el turno.' : `${falta === 'inicio' ? 'Antes de tu primera llamada. ' : ''}Se queda abierto todo el turno, no lo cierres.` });
}
function vigilarLlamada() {
    if (esSuper()) return;
    const n = cuantas(), hay = n > 0; if (n === null) { if (!estadoTP()) llamada = 0; return; } vioInter = Date.now();
    if (hay && !llamada) { llamada = Date.now(); huboLlamada = true; B.quitarAviso('llamada'); pulso(); } // pulso: la página del asesor sabe al momento que está en llamada (el chat no suena)
    if (hay || !llamada) return; const duro = Date.now() - llamada; llamada = 0; pulso(); if (duro < 5000) return; // timbró y no entró
    const p = pestanaEnc(), falta = faltaEnc() === 'ya';
    B.aviso({ clave: 'llamada', icono: 'encuesta', titulo: 'Terminó la llamada', dura: 15, texto: falta ? 'Abre el gadget de encuestas y pícale al botón azul.' : 'Pícale al botón azul de encuestas.',
        boton: falta ? iconoEnc() && { t: 'Abrir encuestas', alPicar: abrirEnc } : p && !p.closest('li').classList.contains('active') && { t: 'Ir a encuestas', alPicar: () => pestanaEnc()?.click() } });
}
document.addEventListener('click', (e) => {
    if (!vivo()) return; const g = e.target.closest?.('.gadget'), t = e.target.closest?.('li.tab');
    if (g && (seLlama(g) || [...g.querySelectorAll('.ui-next-gadget')].some(seLlama))) { encYa = Date.now(); B.quitarAviso('encuestas'); }
    if (t && ES_ENC.test(t.textContent)) B.quitarAviso('llamada');
}, true);

// =====================================================================
// BARRITA
// =====================================================================
function datos() {
    const ahora = Date.now(), hay = !!estadoTP(); if (!miId) return hay && listo && !sinId ? { sinId: true } : null;
    if (!mia || mia.id !== miId || mia.dia !== OMT.isoDe(new Date()) || !mia.ses?.primeraConexion) return null;
    const dentro = hay && !saliendo; return { m: mia, dentro, ahora, dia: OMT.miDia(mia, dentro, ahora), llamada: dentro && !!llamada, enc, faltaEnc: dentro && faltaEnc(), espera, red, act, version: VERSION };
}
const pintar = () => { try { B.poner(datos()); } catch (e) { if (!pintar.e) { pintar.e = 1; console.error('Tracker, barrita:', e); } } };
B.montar({
    ocupacion: () => enviar({ action: 'OCUPACION', agenteId: miId }), avisame, alAbrir: () => enviar({ action: 'REFRESCAR' }),
    async guardarId(id) {
        const r = await enviar({ action: 'VALIDAR', id }); if (r === 'no') return 'Ese ID no está registrado. Revísalo con tu supervisor.';
        await L.set({ agenteId: id }); return ''; // sin conexión se guarda igual, para no dejarlo parado
    },
    sinId: () => L.set({ sinId: true }), abrirEnc, hayEnc: () => !!iconoEnc()
});

const tomar = (r) => {
    if ('agenteId' in r && r.agenteId !== miId) { miId = r.agenteId || null; ultimo = undefined; }
    if ('mia' in r) mia = r.mia; if ('espera' in r) espera = r.espera; if ('sync' in r) red = r.sync?.ok !== false; if ('actualizacion' in r) act = r.actualizacion;
    if ('turnosActivo' in r) turnosActivo = r.turnosActivo !== false; if (r.mia?.cfg) turnosActivo = r.mia.cfg.turnos.activo !== false; if ('sinId' in r) sinId = !!r.sinId;
};
const CLAVES = ['agenteId', 'mia', 'espera', 'sync', 'actualizacion', 'turnosActivo', 'sinId'];
L.onChanged.addListener((c) => {
    const r = Object.fromEntries(CLAVES.filter(k => c[k]).map(k => [k, c[k].newValue])); if (!Object.keys(r).length) return;
    tomar(r); if (c.agenteId) enganchar(); if (c.agenteId || c.mia || c.espera || c.sinId) pintar();
});
/** Si Chrome sigue corriendo el background.js de la versión anterior (pasa al abrirlo con archivos nuevos en la carpeta), se recarga
 *  la extensión desde un marco escondido. Entra otra vez este script y este se apaga. Si no se deja, se trabaja como antes. */
async function saludar() {
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 2; j++) { if (await enviar({ action: 'HOLA' }) === VERSION) return true; await new Promise(x => setTimeout(x, 700)); }
        const { recarga: r = {} } = await L.get('recarga'), n = r.v === VERSION && Date.now() - r.ts < 3600000 ? r.n : 0; if (n >= 3) break;
        await L.set({ recarga: { v: VERSION, n: n + 1, ts: n ? r.ts : Date.now() } }); console.log('Tracker: terminando de actualizar…');
        const f = document.createElement('iframe'); f.src = chrome.runtime.getURL('recargar.html'); f.style.cssText = 'display:none!important'; document.documentElement.append(f);
        await new Promise(x => setTimeout(x, 6000)); f.remove(); if (!vivo()) return false;
    }
    anterior = true; return true;
}
L.get([...CLAVES, 'estrena', 'avisoEnc', 'encSirve']).then(async (r) => {
    tomar(r); avisoEnc = r.avisoEnc || ''; encSirve = !!r.encSirve; if (!await saludar()) return; listo = true;
    enganchar(); pintar(); setTimeout(pulso, 2500);
    if (r.estrena && Date.now() - r.estrena.ts < 12 * 3600000) {
        L.remove('estrena');
        setTimeout(() => B.aviso(!r.estrena.de ? { clave: 'nueva', titulo: 'Estrenas barrita', texto: 'Aquí ves tu pausa y tus 8 horas. Pícale para ver tu día y arrástrala a donde no te estorbe.', dura: 30 } : { clave: 'nueva', titulo: 'Tracker actualizado', texto: `Ya tienes la versión ${r.estrena.a}.`, dura: 8 }), 1500);
    }
});
const reloj = setInterval(() => {
    if (!vivo()) { [reloj, lector, latido].forEach(clearInterval); observador?.disconnect(); B.quitar(); return; } // se actualizó: deja el lugar al script nuevo
    vigilarSalida(); vigilarEncuestas(); vigilarLlamada(); pintar();
}, 1000), lector = setInterval(() => { if (vivo()) enganchar(); }, 3000), latido = setInterval(pulso, 30000);
console.log(`Tracker v${VERSION} listo en Touchpoint.`);
})();
