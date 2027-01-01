// =====================================================================
// EL MONITOR DEL SUPERVISOR: qué decir de cada quien y cómo dibujarlo.
// Los datos de cada asesor (x) los arma super/dash.html; aquí solo hay textos y HTML. Los estilos están en panel.css.
//  - urgente(): el reloj que más prisa tiene. Va en grande y le da el color a la pantalla.
//  - htmlLugar(): quién está en el baño, en comida o en calidad, y cuándo se libera el lugar
//  - htmlCola(): lo demás que pide que hagas algo
//  - htmlFila() y diaDe(): el renglón de cada asesor en la partitura (partitura.js)
// x = { ag, ses, c, cx, ext, punt, estaFuera, nombre, ini, h, J, com, desc, regs }
// =====================================================================
import { catDe, desconexiones } from "./panel-vivo.js?v=20270101aj";
import { fechasRol, horarioDe, isoDe } from "./horarios.js?v=20261231t";
import { durHtml, horaC, ICO, NOM } from "./ahora.js?v=20270101aj";
import { durTxt } from "./mi-dia.js?v=20270101aj";
import { extraTxt } from "./jornada.js?v=20270101aj";
import { esc } from "./cel.js?v=20261231t";

const MIN = 60000, MAXK = { bath: 'bano', food: 'comida', quality: 'calidad' }, EL = { bath: 'el baño', food: 'la comida' };
const cron = (s) => `<num-vivo s="${Math.max(0, Math.floor(s))}"></num-vivo>`, num = (n) => `<num-vivo n="${n}"></num-vivo>`;
/** La tirita de un reloj: como mucho 22 rayitas para que todas midan lo mismo; las rojas son lo que se pasó */
export function tiras(lim, usado) {
    const M = lim / 60, g = Math.max(1, Math.ceil(M / 22 * 2) / 2), m = Math.round(M / g), mas = Math.max(0, usado - lim) / 60;
    return `--m:${m};--u:${usado <= 0 ? 0 : (usado >= lim ? m : Math.min(m - 1, Math.max(1, Math.ceil(usado / 60 / g - .02))))};--x:${mas ? Math.min(8, Math.max(1, Math.ceil(mas / g))) : 0}`;
}
/** 'mal' = se pasó · 'poco' = le quedan 2 minutos o menos */
export const prisa = (c) => c.resta === null ? '' : (c.resta <= 0 ? 'mal' : (c.resta <= 120 ? 'poco' : ''));
/** El color de un asesor en pausa: el de su pausa, amarillo si ya se le acaba y rojo si se pasó o se salió de Touchpoint */
export const tonoDe = (x) => !x.cx.enPausa ? '' : (prisa(x.c) === 'mal' || x.estaFuera ? 'danger' : (prisa(x.c) === 'poco' ? 'warn' : (x.c.activo || 'quality')));

// ---------- El reloj más urgente ----------
/** Devuelve { e: color de la pantalla, id, icono, est, num, sub, corto } */
export function urgente(L, alertas, ahora = Date.now()) {
    const enP = L.filter(x => x.c.activo), P = enP.filter(x => x.c.resta !== null).sort((a, b) => a.c.resta - b.c.resta), f = P[0], k = f?.c.activo, con = L.filter(x => x.cx.conectado).length;
    const de = (x, o) => ({ id: x.ag.id, icono: `ph-fill ${ICO[x.c.activo] || 'ph-user'}`, ...o });
    if (f && f.c.resta <= 0) return de(f, { e: 'danger', est: `${f.nombre} se pasó de ${NOM[k].toLowerCase()}`, num: `<span class="pc-mas">+</span>${-f.c.resta >= 6000 ? durHtml(-f.c.resta / 60) : cron(-f.c.resta)}`, sub: `debía volver a las <b>${horaC(f.c.vuelve)}</b>` });
    if (f && f.c.resta <= 120) return de(f, { e: 'warn', est: `A ${f.nombre} se le acaba ${EL[k]}`, num: cron(f.c.resta), sub: `vuelve antes de las <b>${horaC(f.c.vuelve)}</b>` });
    // Quien no llega le pone color a la pantalla solo la primera media hora; después se queda en la lista
    const falta = L.filter(x => alertas.some(a => a.k === 'falta' && a.ag === x.ag.id) && ahora - x.h.entrada < 30 * MIN).sort((a, b) => a.h.entrada - b.h.entrada)[0];
    if (falta) return de(falta, { e: 'warn', icono: 'ph-fill ph-user-minus', est: `${falta.nombre} no se ha conectado`, num: durHtml((ahora - falta.h.entrada) / MIN), sub: `tarde, entraba a las <b>${horaC(falta.h.entrada)}</b>` });
    if (f) return de(f, { e: 'ok', est: `${f.nombre} está en ${k === 'bath' ? 'el baño' : 'su comida'}`, num: cron(f.c.resta), sub: `vuelve antes de las <b>${horaC(f.c.vuelve)}</b>` });
    if (enP[0]) return de(enP[0], { e: 'ok', est: `${enP[0].nombre} está en ${(NOM[enP[0].c.activo] || 'pausa').toLowerCase()}`, num: cron(enP[0].c.corre), sub: `desde las <b>${horaC(enP[0].ses.tiempoInicioEstado || ahora)}</b>` });
    if (con) return { e: 'ok', icono: 'ph-fill ph-check-circle', est: 'Nadie está en pausa', num: num(con), sub: con === 1 ? 'asesor en línea' : 'asesores en línea' };
    const sig = L.filter(x => x.h && x.h.entrada > ahora && !x.ses?.primeraConexion).sort((a, b) => a.h.entrada - b.h.entrada)[0];
    if (sig) return de(sig, { e: 'neutro', icono: 'ph-fill ph-clock', est: `${sig.nombre} entra en`, num: durHtml((sig.h.entrada - ahora) / MIN), sub: `a las <b>${horaC(sig.h.entrada)}</b>` });
    return { e: 'neutro', icono: 'ph-fill ph-moon-stars', est: 'Nadie conectado', num: '<span class="pc-letras">Ya cerró el día</span>', sub: '' };
}
export const htmlUrgente = (u) => `<div class="pn-hero" data-e="${u.e}"><p class="pc-est"><i class="${u.icono}"></i>${u.id ? `<button type="button" data-ver="${esc(u.id)}">${esc(u.est)}</button>` : `<span>${esc(u.est)}</span>`}</p><p class="pc-num">${u.num}</p>${u.sub ? `<p class="pc-sub">${u.sub}</p>` : ''}</div>`;

// ---------- Los lugares ----------
export function htmlLugar(k, gente, cfg, ahora = Date.now()) {
    const t = cfg.turnos, max = t.activo === false ? 0 : (t[MAXK[k]] || 0);
    // Igual que la extensión: a quien le queda el margen o menos de comida ya no ocupa lugar
    const ocupan = k === 'food' ? gente.filter(x => x.c.resta > t.margenComida * 60) : gente, lleno = max && ocupan.length >= max, libres = Math.max(0, max - ocupan.length);
    const uno = (x) => {
        const c = x.c, p = prisa(c), mal = p === 'mal';
        return `<li><button type="button" class="lu-p ${p ? 'lu-' + p : ''}" data-ver="${esc(x.ag.id)}" title="Ver su día"><b>${esc(x.nombre)}</b><span class="lu-t">${mal ? '+' : ''}${cron(c.resta === null ? c.corre : Math.abs(c.resta))}</span>
            ${c.resta === null ? `<small>desde las ${horaC(x.ses.tiempoInicioEstado || ahora)}</small>` : `<span class="pc-rayas" style="${tiras(c.lim[k], c.usado[k])}"></span><small title="${mal ? 'Debía volver' : 'Vuelve'} a las ${horaC(c.vuelve)}"><i class="ph-bold ph-arrow-u-down-left"></i>${horaC(c.vuelve)}</small>`}</button></li>`;
    };
    let nota = '';
    if (lleno && k === 'food') nota = `Se libera a las <b>${horaC(ahora + (Math.min(...ocupan.map(x => x.c.resta)) - t.margenComida * 60) * 1000)}</b>`;
    else if (lleno) nota = 'Sin lugar por ahora';
    else if (max && ocupan.length < gente.length) nota = 'Ya puede salir el siguiente';
    return `<section class="lu" style="--k:var(--serie-${k})"><h2><i class="ph-fill ${ICO[k]}"></i>${NOM[k]}<span class="${lleno ? 'lu-lleno' : ''}">${max ? `${ocupan.length} de ${max}` : (gente.length ? gente.length : '')}</span></h2>
        <ul>${gente.map(uno).join('')}${max ? (libres > 2 ? `<li class="lu-libre">${libres} lugares libres</li>` : '<li class="lu-libre">Lugar libre</li>'.repeat(libres)) : (gente.length ? '' : '<li class="lu-libre">Nadie</li>')}</ul>${nota ? `<p>${nota}</p>` : ''}</section>`;
}

// ---------- Lo demás que pide que hagas algo ----------
export function htmlCola(alertas, todas, caben = 4) {
    const por = new Map(); alertas.forEach(a => { const g = por.get(a.ag); if (g) g.q += ` y ${a.q}`; else por.set(a.ag, { ...a }); }); // lo de una misma persona va junto
    const G = [...por.values()], L = todas || G.length <= caben + 1 ? G : G.slice(0, caben), mas = G.length - L.length;
    return L.map(a => ({ id: 'co-' + a.ag, html: `<button type="button" class="co co-${a.nivel}" data-ver="${esc(a.ag)}"><i class="ph-fill ${a.icon}"></i><span><b>${a.nombre}</b> ${a.q}</span></button>` }))
        .concat(mas ? [{ id: 'co-mas', html: `<button type="button" class="co co-mas" data-mas>Ver ${mas} más</button>` }] : (todas && G.length > caben + 1 ? [{ id: 'co-mas', html: '<button type="button" class="co co-mas" data-mas>Ver menos</button>' }] : []));
}

// ---------- El renglón de cada asesor ----------
/** Sus pausas y desconexiones, cada una en su lugar: [{ a, b, k, id, viva }] */
export function tramosDe(regs, desc, { ses = null, activo = null, ahora = Date.now() } = {}) {
    const L = desc.filter(d => !d.cat && !d.salida && (d.fin || d.sigue)).map(d => ({ a: d.ini, b: d.fin || ahora, k: 'fuera', viva: !!d.sigue, id: d.id }));
    regs.forEach(r => { const k = catDe(r); if (!k || r.pausa_sigue || !r.duracion_segundos) return; const b = r.fin || r.fecha.toDate().getTime(); L.push({ a: r.inicio || b - r.duracion_segundos * 1000, b, k, id: r.id }); });
    if (NOM[activo] && ses?.tiempoInicioEstado) L.push({ a: ses.tiempoInicioEstado, b: ahora, k: activo, viva: true });
    return L.sort((p, q) => p.a - q.a);
}
/** Su día de hoy, para dibujarlo en rayitas */
export function diaDe(x, ahora = Date.now()) {
    const { ses, c, cx, h, J, com, nombre } = x, entro = ses?.primeraConexion || null;
    return {
        nombre, turno: h ? [h.entrada, h.salida] : null, desde: entro, hasta: !entro ? null : (cx.conectado ? ahora : Math.max(entro, J?.seFue ? J.fin : (x.visto || 0))), vivo: cx.conectado,
        tramos: tramosDe(x.regs, x.desc, { ses, activo: c.activo, ahora }), plan: h && com && c.usado.food < 60 && c.activo !== 'food' && ahora < com.b && !J?.seFue ? com : null,
        debe: J && !J.cumplio && !J.seFue && h && J.sale > h.salida + MIN ? [h.salida, J.sale] : null, extra: J?.cumplio && J.extra >= 60 ? [J.completa, J.fin] : null
    };
}
/** Un día que ya pasó, solo con lo que quedó registrado. Su turno se usa si el ROL trae esa fecha: del catálogo no se sabe si ese día cubrió otro. */
export function diaPasado({ nombre, regs, ag, fecha }) {
    const fin = (r) => r.fin || r.fecha.toDate().getTime(), h = fechasRol().includes(isoDe(fecha)) ? horarioDe(ag, fecha) : null, desc = desconexiones(regs, {}), tramos = tramosDe(regs, desc);
    const entro = regs.find(r => r.tipo_evento === 'LOGIN'), salida = desc.find(d => d.salida), desde = entro ? fin(entro) : (tramos.length ? tramos[0].a : null);
    return { nombre, turno: h?.entrada ? [h.entrada, h.salida] : null, desde, hasta: salida ? salida.ini : Math.max(desde || 0, ...regs.map(fin)), vivo: false, tramos, plan: null, debe: null, extra: null };
}
/** Por qué no se sabe si está en llamada. Nunca se pone "Sin llamada" si no lo dijo su extensión. */
export const sinDatoLlamada = (x) => x.cx.avisaLlamada ? 'Su extensión no lo está confirmando en este momento' : 'Su extensión es vieja y no avisa de las llamadas';
/** Qué está haciendo, en dos palabras: { t, s, c, tel, tit } · tel: 'si' en llamada, 'no' sin llamada */
export function haciendo(x, ahora = Date.now()) {
    const { ses, c, cx, h, J } = x;
    if (cx.enPausa) return { t: NOM[c.activo] || String(ses.estadoActivo), s: x.estaFuera ? 'fuera de Touchpoint' : (cx.llamada ? 'en llamada' : ''), c: x.estaFuera ? 'c-danger' : '' };
    if (cx.conectado && cx.llamada) return { t: 'En llamada', s: '', c: '', tel: 'si' };
    if (cx.conectado) return cx.llamada === false ? { t: 'Sin llamada', s: cx.estadoTP, c: '', tel: 'no' } : { t: cx.estadoTP || 'Conectado', s: 'sin dato de llamada', c: '', tit: sinDatoLlamada(x) };
    if (J?.seFue) return { t: `Salió a las ${horaC(J.fin)}`, s: '', c: '' };
    if (!ses?.primeraConexion) return !h ? { t: 'No trabaja hoy', s: '', c: '' } : (ahora < h.entrada + 5 * MIN ? { t: `Entra a las ${horaC(h.entrada)}`, s: '', c: '' } : (ahora < h.salida ? { t: 'No ha entrado', s: '', c: 'c-danger' } : { t: 'No vino', s: '', c: 'c-danger' }));
    const f = x.desc.find(d => d.sigue && !d.cat); if (f) return { t: 'Fuera de Touchpoint', s: `desde las ${horaC(f.ini)}`, c: 'c-danger' };
    if (cx.fresco) return { t: 'Sin sesión', s: 'en Touchpoint', c: 'c-danger' }; // su extensión sí manda señal
    return { t: 'Sin señal', s: x.visto ? `desde las ${horaC(x.visto)}` : '', c: '' };
}
export function htmlFila(x, ahora = Date.now()) {
    const { ag, ses, c, cx, ext, punt, nombre, J, h } = x, id = esc(ag.id), p = prisa(c), tono = tonoDe(x), q = haciendo(x, ahora), entro = ses?.primeraConexion;
    // Doce rayitas son todo su tiempo; las rojas, lo que se pasó
    const doce = (k) => { const q = c.usado[k] / c.lim[k] * 12; return `--m:12;--u:${q >= 12 ? 12 : Math.max(1, Math.round(q))};--x:${q > 12 ? Math.min(4, Math.max(1, Math.round(q - 12))) : 0}`; };
    const usado = (k) => `<div class="pa-c pa-c-${k} ${c.exc[k] ? 'pa-mal' : ''}" style="--k:var(--serie-${k})" title="${NOM[k]}: lleva ${Math.floor(c.usado[k] / 60)} de ${Math.round(c.lim[k] / 60)} min">${c.usado[k] ? `${cron(c.usado[k])}<span class="pc-rayas" style="${doce(k)}"></span>` : '<span class="pa-nada">0</span>'}</div>`;
    const tarde = punt?.tarde ? `${durTxt((entro - h.entrada) / MIN)} tarde` : '';
    const sale = !J ? (h && !entro ? horaC(h.salida) : '') : (J.cumplio && J.extra >= 60 ? `<b class="c-ok">+${extraTxt(J.extra)}</b>` : (J.seFue ? (J.falta > 60 ? `<b class="pa-debe">−${durTxt(Math.ceil(J.falta / 60))}</b>` : '<i class="ph-fill ph-check-circle c-ok"></i>') : (J.debe || J.noCabe ? `<b class="pa-debe">${horaC(J.sale)}</b>` : horaC(J.sale))));
    const titSale = !J ? '' : (J.cumplio && J.extra >= 60 ? 'Tiempo extra' : (J.seFue ? (J.falta > 60 ? 'Se fue debiendo' : 'Cumplió sus 8 horas') : (J.noCabe ? `Le van a faltar ${durTxt(Math.ceil(J.noCabe / 60))} para sus 8 horas: a esa hora es el cierre` : (J.debe ? `Debe ${durTxt(Math.ceil(J.debe / 60))}: con esa salida queda a mano` : 'Su salida'))));
    return `<div class="pa-f pa-fila ${cx.conectado ? '' : 'pa-off'}" ${tono ? `data-e="${tono}"` : ''} data-id="${id}">
        <div class="pa-izq"><button type="button" class="pa-nom" data-ver="${id}">${esc(nombre)}</button>${cx.conectado && ext.nivel === 'warn' ? `<i class="ph-fill ph-warning pa-ext" title="${esc(ext.txt)}. ${esc(ext.det)}"></i>` : ''}<small class="${tarde ? 'c-danger' : ''}">${entro ? `entró ${horaC(entro)}${tarde ? `, ${tarde}` : ''}` : (h ? `de ${horaC(h.entrada)} a ${horaC(h.salida)}` : 'descansa')}</small></div>
        <div class="pa-r" data-suyo></div>${usado('bath')}${usado('food')}<div class="pa-c pa-c-sale" title="${esc(titSale)}">${sale}</div>
        <div class="pa-c pa-c-ahora"><div class="pa-hoy">${cx.enPausa ? `<b class="pa-cron ${p ? 'pa-' + p : ''} ${Math.abs(c.resta === null ? c.corre : c.resta) >= 6000 ? 'pa-larga' : ''}">${p === 'mal' ? '+' : ''}${cron(c.resta === null ? c.corre : Math.abs(c.resta))}</b>` : (q.tel ? `<i class="pa-tel ${q.tel === 'si' ? 'ph-fill ph-phone-call' : 'ph-bold ph-phone'}"></i>` : '')}<span class="${q.tel === 'si' ? 'pa-llama' : q.c}"${q.tit ? ` title="${esc(q.tit)}"` : ''}>${esc(q.t)}${q.s ? `<small>${esc(q.s)}</small>` : ''}</span></div><div class="pa-antes" data-suyo></div></div>
        <button type="button" class="pa-lapiz" data-no title="Editar su día" aria-label="Editar el día de ${esc(nombre)}" onclick="App.Editor.sesion('${id}')"><i class="ph-bold ph-pencil-simple"></i></button></div>`;
}

// ---------- El color de la pantalla ----------
/** Al cambiar, el color nuevo se abre en círculo desde el reloj grande y cubre también la barra de arriba */
let color = null, abriendo = 0;
export function ponerColor(e) {
    if (e === color) return; const raiz = document.documentElement, antes = color; color = e;
    const capas = [document.getElementById('cab'), document.getElementById('fondo')], num = document.querySelector('#urgente .pc-num'), viejo = getComputedStyle(raiz).getPropertyValue('--campo');
    raiz.dataset.e = e; if (antes === null || !(window.FX && window.FX.vivo()) || document.hidden || !num || innerWidth < 768) return;
    const r = num.getBoundingClientRect(), x = r.left + Math.min(r.width, 300) / 2, y = Math.max(0, r.top + r.height / 2), R = Math.hypot(innerWidth, innerHeight), yo = ++abriendo;
    capas.forEach(c => {
        const b = c.getBoundingClientRect(), nueva = document.createElement('div'); c.querySelectorAll('.pn-ola').forEach(o => o.remove()); nueva.className = 'pn-ola'; nueva.style.background = 'var(--campo)'; c.style.background = viejo; c.prepend(nueva);
        nueva.animate({ clipPath: [`circle(0 at ${x - b.left}px ${y - b.top}px)`, `circle(${R}px at ${x - b.left}px ${y - b.top}px)`] }, { duration: 950, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' }).finished
            .then(() => { if (yo === abriendo) c.style.background = ''; nueva.remove(); }).catch(() => {});
    });
}
