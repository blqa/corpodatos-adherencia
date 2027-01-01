// =====================================================================
// Monitor del supervisor: cálculos y dibujo (lo usa super/dash.html)
//  - <num-vivo>: número o cronómetro que rueda al cambiar
//  - pintarLista: actualiza solo lo que cambió y mueve las tarjetas con animación
//  - alertas y desconexiones (esto último también en la página del asesor)
// Si no cargan las librerías de animación todo se ve igual, solo que sin rodar.
// =====================================================================
import { horarioDe } from "./horarios.js?v=20261231t";
export const pad = (n) => String(n).padStart(2, '0');
// Todo lo que se midió o se calcula de lo medido va con segundos, sin redondear: crono(), hms() y durS().
// hhmm() es solo para lo que se programa en horas y minutos: turnos, comidas, límites y las horas de los ejes.
/** Cuánto duró: 0:12:34 */
export const crono = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
/** A qué hora pasó: 08:16:05 */
export const hms = (ms) => `${hhmm(ms)}:${pad(new Date(ms).getSeconds())}`;
export const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/** Con letra, para las frases: 1 h 05 min 09 s · 4 min 05 s · 45 s */
export const durS = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60; return s < 60 ? `${r} s` : `${h ? `${h} h ${pad(m)}` : m} min ${pad(r)} s`; };
/** El segundo que marca el reloj: con él, lo que falta y la hora que se ve siempre cuadran */
export const enPunto = (ms) => Math.floor(ms / 1000) * 1000;
/** Cuánto lleva algo que sigue corriendo: la hora que marca el reloj menos la hora en que empezó, tal como se ven */
export const lleva = (ini, ahora = Date.now()) => Math.max(0, (enPunto(ahora) - enPunto(ini)) / 1000);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vivo = () => !!(window.FX && window.FX.vivo() && window.FXLibs);

// ---------- <num-vivo s="754"> → 0:12:34   ·   <num-vivo n="4"> → 4   ·   <num-vivo n="4" d="2"> → 04 (minutos y segundos con letra) ----------
class NumVivo extends HTMLElement {
    static observedAttributes = ['s', 'n', 'd'];
    connectedCallback() { this.pintar(); }
    attributeChangedCallback() { if (this.isConnected) this.pintar(); }
    pintar() {
        const tiempo = this.hasAttribute('s'), dos = this.getAttribute('d') === '2';
        const v = Math.max(0, Math.floor(+this.getAttribute(tiempo ? 's' : 'n') || 0));
        if (!vivo()) { this.p = null; this.textContent = tiempo ? crono(v) : (dos ? pad(v) : v); return; }
        const partes = tiempo ? [Math.floor(v / 3600), Math.floor(v / 60) % 60, v % 60] : [v], tipo = tiempo ? 's' : (dos ? 'd' : 'n');
        if (!this.p || this.tipo !== tipo) { // si el mismo número pasa de "min" a cronómetro (o al revés) se arma de nuevo
            this.tipo = tipo; this.textContent = '';
            this.p = partes.map((_, i) => {
                if (i) this.append(':');
                const f = document.createElement('number-flow');
                const gira = i || dos; // minutos y segundos: dos cifras y de 59 pasan a 00
                if (tiempo || dos) f.format = { minimumIntegerDigits: gira ? 2 : 1, useGrouping: false };
                if (gira) f.digits = { 1: { max: 5 } };
                f.trend = (a, b) => (gira && Math.abs(a - b) > 30 ? Math.sign(a - b) : Math.sign(b - a)); // 59→00 sigue para adelante
                if (tiempo || dos) f.transformTiming = f.spinTiming = { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }; // corto: que se alcance a leer
                this.append(f); return f;
            });
        }
        this.p.forEach((f, i) => { if (f.v !== partes[i]) { f.v = partes[i]; f.update(partes[i]); } });
    }
}
if (!customElements.get('num-vivo')) customElements.define('num-vivo', NumVivo);

// ---------- Actualizar sin redibujar ----------
const OPC = {
    onBeforeElUpdated(de, a) {
        if (de.hasAttribute('data-suyo')) return false; // lo dibuja otra pieza (la regla del turno)
        if (de.hasAttribute('data-fx-t')) { a.setAttribute('data-fx-t', ''); a.setAttribute('style', de.getAttribute('style') || ''); }
        return true;
    },
    onBeforeElChildrenUpdated: (de) => de.localName !== 'num-vivo',
    onBeforeNodeDiscarded: (n) => !(n.classList && n.classList.contains('fx-ripple'))
};
export function morph(el, html) {
    if (el.__h === html) return;
    el.__h = html;
    const id = el.id;
    if (window.FXLibs) { window.FXLibs.morphdom(el, html, OPC); if (id) el.id = id; }
    else { const t = document.createElement('template'); t.innerHTML = html.trim(); const n = t.content.firstElementChild; n.__h = html; if (id) n.id = id; el.replaceWith(n); }
}
/** listas: [{ cont, items: [{ id, html }], vacio }]. Un mismo id puede pasar de una lista a otra y se ve el viaje. */
export function pintarListas(listas) {
    const antes = new Map(), orden = (c) => [...c.children].map(e => e.id).join('|'); // el aviso de lista vacía no lleva id
    const cambia = listas.some(l => orden(l.cont) !== l.items.map(i => i.id).join('|'));
    const animar = cambia && vivo() && !document.hidden;
    if (animar) listas.forEach(l => [...l.cont.children].forEach(e => { if (e.id && e.offsetParent) antes.set(e.id, e.getBoundingClientRect()); }));

    const dejar = new Set(listas.flatMap(l => l.items.map(i => i.id)));
    listas.forEach(l => [...l.cont.children].forEach(e => { if (!dejar.has(e.id) && !(e.dataset.vacio && !l.items.length)) e.remove(); }));
    const nuevos = [];
    listas.forEach(l => {
        if (!l.items.length) {
            if (l.cont.__v !== l.vacio || !l.cont.children.length) { l.cont.innerHTML = `<div data-vacio="1" class="contents">${l.vacio}</div>`; l.cont.__v = l.vacio; }
            return;
        }
        l.items.forEach((it, i) => {
            let el = document.getElementById(it.id);
            if (!el) {
                const t = document.createElement('template'); t.innerHTML = it.html.trim();
                el = t.content.firstElementChild; el.id = it.id; el.__h = it.html; nuevos.push(el);
            } else morph(el, it.html);
            el = document.getElementById(it.id) || el;
            if (l.cont.children[i] !== el) l.cont.insertBefore(el, l.cont.children[i] || null);
        });
    });
    if (!animar) return;
    listas.forEach(l => [...l.cont.children].forEach(e => {
        const a = antes.get(e.id); if (!a) return;
        const b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) + Math.abs(dy) > 2) e.animate([{ transform: `translate(${dx}px, ${dy}px)`, zIndex: 5 }, { transform: 'none', zIndex: 5 }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' });
    }));
    nuevos.forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(18px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: Math.min(i, 12) * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
}

// ---------- Cuentas de un asesor, con la pausa en curso incluida ----------
export const enPausa = (ses) => !!(ses && ses.estadoActivo && ses.estadoActivo !== 'null');
export function cuentas(ag, ses, cfg, ahora = Date.now()) {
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
/** Horario de hoy según el ROL (o el de Personal si el ROL no trae la fecha). null si descansa. */
export function horarioHoy(ag) { const h = horarioDe(ag, new Date()); return h && h.entrada ? h : null; }

// ---------- Alertas: solo lo que pide que hagas algo ----------
/** q: la frase que va después de su nombre · aviso: lo que suena y sale en la notificación */
export function alertasDe({ ag, ses, c, cx, ext, nombre, meta, cfg, comida = null, ahora = Date.now() }) {
    const L = [], n = esc(nombre);
    if (c.activo && c.resta !== null) {
        const de = meta[c.activo].label.toLowerCase();
        if (c.resta <= 0) L.push({ k: 'exc', peso: 0, nivel: 'danger', icon: 'ph-warning', q: `se pasó <num-vivo s="${-c.resta}"></num-vivo> de ${de}`, aviso: `${nombre} se pasó de su tiempo de ${de}` });
        else if (c.resta <= 120) L.push({ k: 'casi', peso: 2, nivel: 'warn', icon: 'ph-hourglass-low', q: `tiene <num-vivo s="${c.resta}"></num-vivo> más de ${de}`, aviso: `A ${nombre} le quedan 2 minutos de ${de}` });
    }
    const h = horarioHoy(ag);
    if (h && !ses?.primeraConexion && !cx.conectado && ahora > h.entrada + (cfg.toleranciaEntrada ?? 5) * 60000 && (!h.salida || ahora < h.salida))
        L.push({ k: 'falta', peso: 1, nivel: 'danger', icon: 'ph-user-minus', q: `no se ha conectado, entraba a las ${esc(h.txt.replace(/^0/, ''))}`, aviso: `${nombre} no se ha conectado (entraba a las ${h.txt})` });
    // comida = hora que le pusiste en "Horarios"
    if (comida && cx.conectado && !c.activo && c.usado.food < 60 && ahora >= comida && ahora < comida + 3600000)
        L.push({ k: 'comer', peso: 2, nivel: 'warn', icon: 'ph-fork-knife', q: `debía comer a las ${hhmm(comida).replace(/^0/, '')}` });
    if (cx.conectado && ext.nivel === 'warn') L.push({ k: 'ext', peso: 3, nivel: 'warn', icon: 'ph-plugs', q: ext.corto || 'necesita ayuda con su extensión' });
    return L.map(a => ({ ...a, id: `al-${a.k}-${ag.id}`, ag: ag.id, nombre: n }));
}

// ---------- Avisos con sonido y notificación (se prenden con la campana) ----------
let audio = null;
export const crearAvisos = (clave, titulo) => ({
    on: (() => { try { return localStorage.getItem(clave) === '1'; } catch (e) { return false; } })(),
    cambiar() {
        this.on = !this.on;
        try { localStorage.setItem(clave, this.on ? '1' : '0'); } catch (e) {}
        if (this.on) { this.sonar(); this.permiso(); }
        return this.on;
    },
    // El permiso de Chrome es para avisar cuando estás en otra pestaña; el sonido funciona aunque digas que no
    permiso() { if ('Notification' in window && Notification.permission === 'default') Promise.resolve(Notification.requestPermission()).catch(() => {}); },
    /** Los teléfonos solo dejan sonar después de un toque: se llama en el primero */
    despertar() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {} },
    sonar() {
        try {
            audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
            [[660, 0], [880, .16]].forEach(([f, t]) => {
                const o = audio.createOscillator(), g = audio.createGain(), i = audio.currentTime + t;
                o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
                g.gain.setValueAtTime(0, i); g.gain.linearRampToValueAtTime(.16, i + .02); g.gain.exponentialRampToValueAtTime(.0001, i + .5);
                o.start(i); o.stop(i + .55);
            });
        } catch (e) {}
    },
    lanzar(txt, siempre = false) {
        if (!this.on && !siempre) return;
        this.sonar();
        try { navigator.vibrate && navigator.vibrate([180, 90, 180]); } catch (e) {}
        if (document.hidden && 'Notification' in window && Notification.permission === 'granted') { try { new Notification(titulo, { body: txt, tag: txt }); } catch (e) {} }
    }
});

// ---------- Desconexiones de UN asesor en un día ----------
// regs: sus registros del día. Devuelve [{ id, regreso, ini, fin, seg, tipo, cat, sigue, salida, origen, dudosa }]
//   id y regreso: los registros de donde sale, para poder ajustarla (editor.js)
//   dudosa: lo primero que se supo al volver ya era una pausa. Quien de verdad vuelve a entrar pasa antes por Disponible, así que
//   casi seguro nunca se fue (le pasaba a la extensión 2.7 al cerrar una de dos pestañas de Touchpoint)
//   No cuentan: las que se quitaron desde el panel (SALIDA_ANULADA) ni las que la extensión comprobó que eran falsas (sin_salir)
//   tipo: 'expulsion' (lo sacó el sistema), 'enPausa' (se salió estando en pausa) o 'logout'
//   fin null = no quedó registrado a qué hora volvió. salida = fue la última del día (se fue a su casa).
//   Hasta la versión 1.7, la extensión no anotaba a qué hora vuelve quien cerró Touchpoint: solo se ve en la sesión hasta su
//   siguiente pausa. Aquí se guarda (en esta computadora, 8 días) para no perderlo cuando empieza otra pausa.
const Regresos = {
    leer() { if (!this.m) { try { this.m = JSON.parse(localStorage.getItem('regresos')) || {}; } catch (e) { this.m = {}; } } return this.m; },
    ver(id, ini) { return this.leer()[`${id}:${ini}`] || null; },
    poner(id, ini, fin) {
        const m = this.leer(), k = `${id}:${ini}`; if (!id || m[k] === fin) return;
        m[k] = fin; const viejo = Date.now() - 8 * 86400000; Object.keys(m).forEach(x => { if (m[x] < viejo) delete m[x]; });
        try { localStorage.setItem('regresos', JSON.stringify(m)); } catch (e) {}
    }
};
const NORM = { 'Baño': 'bath', 'Comida': 'food', 'Calidad': 'quality', bath: 'bath', food: 'food', quality: 'quality' };
export const catDe = (r) => NORM[r.estado] || null;
const finDe = (r) => r.fin || r.fecha.toDate().getTime();
const sinEcos = (r) => /-\d{13}-/.test(r.id || ''); // los que manda la extensión 1.8 (se llaman ID-hora-…): ya no repite la salida al cerrar la pestaña
export function desconexiones(regs, { ses = null, dentro = false, hoy = false, salida = null, ahora = Date.now() } = {}) {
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

// ---------- Letrero al pasar el mouse por las barras de los horarios ----------
export function tooltipLinea(cont) {
    const t = document.createElement('div'); t.className = 'ld-tip'; t.hidden = true; document.body.append(t);
    const ver = (b) => {
        if (!b) { t.hidden = true; return; }
        const d = b.dataset; t.textContent = '';
        const s = document.createElement('strong'); s.textContent = d.v;
        const l = document.createElement('span'); const k = document.createElement('i'); k.style.background = getComputedStyle(b).getPropertyValue('--c'); l.append(k, d.n);
        const p = document.createElement('p'); p.textContent = [d.a, d.h].filter(Boolean).join(' · ');
        t.append(s, l, p);
        if (d.x) { const e = document.createElement('p'); e.textContent = d.x; t.append(e); }
        t.hidden = false;
        const r = b.getBoundingClientRect(), w = t.offsetWidth;
        t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
        t.style.top = (r.top - t.offsetHeight - 10 < 8 ? r.bottom + 10 : r.top - t.offsetHeight - 10) + 'px';
    };
    cont.addEventListener('pointerover', (e) => ver(e.target.closest('.ld-barra, .ld-desc')));
    cont.addEventListener('pointerleave', () => ver(null));
    cont.addEventListener('focusin', (e) => ver(e.target.closest('.ld-barra, .ld-desc')));
    cont.addEventListener('focusout', () => ver(null));
    addEventListener('scroll', () => ver(null), true);
}
