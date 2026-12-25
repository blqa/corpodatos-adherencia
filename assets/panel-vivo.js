// =====================================================================
// Monitor del supervisor: cálculos y dibujo (lo usa super/dash.html)
//  - <num-vivo>: número o cronómetro que rueda al cambiar
//  - pintarLista: actualiza solo lo que cambió y mueve las tarjetas con animación
//  - turnos, alertas, desconexiones y línea del día (esto último también en la página del asesor)
// Si no cargan las librerías de animación todo se ve igual, solo que sin rodar.
// =====================================================================
import { horarioDe } from "./horarios.js?v=20261224i";
export const pad = (n) => String(n).padStart(2, '0');
export const mmss = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
export const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vivo = () => !!(window.FX && window.FX.vivo() && window.FXLibs);

// ---------- <num-vivo s="754"> → 12:34   ·   <num-vivo n="4"> → 4 ----------
class NumVivo extends HTMLElement {
    static observedAttributes = ['s', 'n'];
    connectedCallback() { this.pintar(); }
    attributeChangedCallback() { if (this.isConnected) this.pintar(); }
    pintar() {
        const tiempo = this.hasAttribute('s');
        const v = Math.max(0, Math.floor(+this.getAttribute(tiempo ? 's' : 'n') || 0));
        if (!vivo()) { this.p = null; this.textContent = tiempo ? mmss(v) : v; return; }
        const partes = tiempo ? [Math.floor(v / 60), v % 60] : [v];
        if (!this.p || this.esTiempo !== tiempo) { // si el mismo número pasa de "min" a cronómetro (o al revés) se arma de nuevo
            this.esTiempo = tiempo; this.textContent = '';
            this.p = partes.map((_, i) => {
                if (i) this.append(':');
                const f = document.createElement('number-flow');
                if (tiempo) f.format = { minimumIntegerDigits: 2, useGrouping: false };
                if (i) f.digits = { 1: { max: 5 } };
                f.trend = (a, b) => (i && Math.abs(a - b) > 30 ? Math.sign(a - b) : Math.sign(b - a)); // 59→00 sigue para adelante
                if (tiempo) f.transformTiming = f.spinTiming = { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }; // corto: que se alcance a leer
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
    const corre = activo && ses.tiempoInicioEstado ? Math.max(0, Math.floor((ahora - ses.tiempoInicioEstado) / 1000)) : 0;
    if (activo && usado[activo] !== undefined) usado[activo] += corre;
    const lim = { bath: (ag.limites?.bano || cfg.limites.bano) * 60, food: (ag.limites?.comida || cfg.limites.comida) * 60, quality: 0 };
    const exc = { bath: usado.bath >= lim.bath, food: usado.food >= lim.food, quality: false };
    const resta = activo && lim[activo] ? lim[activo] - usado[activo] : null;
    return { usado, lim, exc, activo, corre, resta, excede: exc.bath || exc.food, noListo: usado.bath + usado.food + usado.quality,
        vuelve: resta !== null ? ahora + resta * 1000 : null };
}
/** Horario de hoy según el ROL (o el de Personal si el ROL no trae la fecha). null si descansa. */
export function horarioHoy(ag) { const h = horarioDe(ag, new Date()); return h && h.entrada ? h : null; }

// ---------- Turnos: quién está fuera y cuándo se libera el lugar ----------
const MAXK = { bath: 'bano', food: 'comida', quality: 'calidad' };
export function htmlTurno(key, meta, gente, cfg) {
    const t = cfg.turnos, max = t.activo === false ? 0 : (t[MAXK[key]] || 0);
    const fila = (p) => {
        const mal = p.c.resta !== null && p.c.resta <= 0;
        const poco = !mal && p.c.resta !== null && p.c.resta <= 120;
        const pct = p.c.lim[key] ? Math.min(100, p.c.usado[key] / p.c.lim[key] * 100) : 0;
        const tono = mal ? 'c-danger' : (poco ? 'c-warn' : 'text-1');
        return `<button class="turno-fila" onclick="App.UI.irA('${esc(p.id)}')" title="Ver su tarjeta">
            <span class="min-w-0 flex-1 text-left">
                <span class="block text-[13.5px] font-semibold text-1 truncate leading-tight">${esc(p.nombre)}</span>
                <span class="block text-[12px] subtle tnum truncate">${p.c.resta === null ? `desde las ${hhmm(p.desde)}` : (mal ? `debía volver ${hhmm(p.c.vuelve)}` : `vuelve ${hhmm(p.c.vuelve)}`)}</span>
            </span>
            <span class="tnum text-[17px] font-bold ${tono}">${mal ? '+' : ''}<num-vivo s="${p.c.resta === null ? p.c.corre : Math.abs(p.c.resta)}"></num-vivo></span>
            ${p.c.lim[key] ? `<span class="turno-barra"><i class="${mal ? 'bg-danger' : (poco ? 'bg-warn' : meta.bg)}" style="width:${pct.toFixed(1)}%"></i></span>` : ''}
        </button>`;
    };
    // Igual que la extensión: a quien le queda el margen o menos de comida ya no ocupa lugar
    const ocupan = key === 'food' ? gente.filter(p => p.c.resta > t.margenComida * 60) : gente;
    const lleno = max && ocupan.length >= max, libres = Math.max(0, max - ocupan.length);
    let nota = '';
    if (lleno && key === 'food') nota = `El siguiente puede salir a las ${hhmm(Date.now() + (Math.min(...ocupan.map(p => p.c.resta)) - t.margenComida * 60) * 1000)}`;
    else if (lleno) nota = 'Lleno: hay que esperar a que regrese alguien';
    else if (max && ocupan.length < gente.length) nota = 'Ya puede salir el siguiente';
    return `<div class="turno">
        <div class="flex items-center justify-between gap-2 mb-2.5">
            <span class="flex items-center gap-2 text-[13px] font-semibold text-1"><i class="ph-fill ${meta.icon} ${meta.c} text-[16px]"></i>${meta.label}</span>
            <span class="text-[12px] tnum ${lleno ? 'c-warn font-semibold' : 'subtle'}">${max && ocupan.length === gente.length ? `${ocupan.length} de ${max}` : (gente.length ? `${gente.length} fuera${max ? ' · hay lugar' : ''}` : 'sin límite')}</span>
        </div>
        <div class="flex flex-col gap-2">${gente.map(fila).join('')}${max ? '<div class="turno-libre">Lugar libre</div>'.repeat(Math.min(libres, 3)) : (gente.length ? '' : '<div class="turno-libre">Nadie</div>')}</div>
        ${nota ? `<p class="text-[12px] muted mt-2.5 flex items-center gap-1.5"><i class="ph-bold ph-arrow-bend-down-right subtle"></i>${nota}</p>` : ''}
    </div>`;
}

// ---------- Alertas: solo lo que pide que hagas algo ----------
export function alertasDe({ ag, ses, c, cx, ext, nombre, meta, cfg, comida = null, ahora = Date.now() }) {
    const L = [], n = esc(nombre);
    if (c.activo && c.resta !== null) {
        const de = meta[c.activo].label.toLowerCase();
        if (c.resta <= 0) L.push({ k: 'exc', peso: 0, nivel: 'danger', icon: 'ph-warning', t: `${n} se pasó de ${de}`, s: `Lleva <num-vivo s="${-c.resta}"></num-vivo> de más`, aviso: `${nombre} se pasó de su tiempo de ${de}` });
        else if (c.resta <= 120) L.push({ k: 'casi', peso: 2, nivel: 'warn', icon: 'ph-hourglass-low', t: `A ${n} se le acaba el tiempo`, s: `Le quedan <num-vivo s="${c.resta}"></num-vivo> de ${de}`, aviso: `A ${nombre} le quedan 2 minutos de ${de}` });
    }
    const h = horarioHoy(ag);
    if (h && !ses?.primeraConexion && !cx.conectado && ahora > h.entrada + (cfg.toleranciaEntrada ?? 5) * 60000 && (!h.salida || ahora < h.salida))
        L.push({ k: 'falta', peso: 1, nivel: 'danger', icon: 'ph-user-minus', t: `${n} no se ha conectado`, s: `Entraba a las ${esc(h.txt)}`, aviso: `${nombre} no se ha conectado (entraba a las ${h.txt})` });
    // comida = hora que le pusiste en "Horarios del día"
    if (comida && cx.conectado && !c.activo && c.usado.food < 60 && ahora >= comida && ahora < comida + 3600000)
        L.push({ k: 'comer', peso: 2, nivel: 'warn', icon: 'ph-fork-knife', t: `Le toca comer a ${n}`, s: `Su hora era a las ${hhmm(comida)}` });
    if (cx.conectado && ext.nivel === 'warn') L.push({ k: 'ext', peso: 3, nivel: 'warn', icon: 'ph-plugs', t: `Revisa la extensión de ${n}`, s: esc(ext.det) });
    return L.map(a => ({ ...a, id: `al-${a.k}-${ag.id}`, ag: ag.id }));
}
export const htmlAlerta = (a) => `<button class="alerta alerta-${a.nivel}" onclick="App.UI.irA('${esc(a.ag)}')">
    <span class="alerta-ico"><i class="ph-fill ${a.icon}"></i></span>
    <span class="min-w-0 flex-1 text-left"><span class="block text-[13.5px] font-semibold text-1 leading-snug">${a.t}</span><span class="block text-[12.5px] muted tnum leading-snug">${a.s}</span></span>
    <i class="ph-bold ph-caret-right subtle"></i></button>`;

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
// regs: sus registros del día. Devuelve [{ ini, fin, seg, tipo, cat, sigue, salida }]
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
    const L = [], orden = [...regs].sort((a, b) => finDe(a) - finDe(b));
    orden.forEach((r, i) => {
        const ini = finDe(r), cat = catDe(r);
        if (r.pausa_sigue) {
            const d = { ini, cat, tipo: r.tipo_evento === 'EXPULSION_SISTEMA' ? 'expulsion' : 'enPausa', fin: null };
            const regreso = orden.slice(i + 1).find(x => !x.pausa_sigue && x.tras_desconexion && catDe(x) === cat);
            if (regreso) d.fin = finDe(regreso);
            else if (hoy && enPausa(ses) && ses.desconectadoEn && !dentro) d.sigue = true;
            L.push(d); return;
        }
        if (cat || (r.tipo_evento !== 'LOGOUT_MANUAL' && r.tipo_evento !== 'EXPULSION_SISTEMA')) return;
        if ((!r.duracion_segundos || r.duracion_segundos < 3) && !sinEcos(r)) return; // eco: cerró la pestaña después de cerrar sesión
        const d = { ini, cat: null, tipo: 'logout', fin: null };
        const sig = orden.slice(i + 1).find(x => x.tipo_evento === 'REGRESO' || (finDe(x) > ini + 3000 && (x.duracion_segundos || 0) >= 3));
        if (sig?.tipo_evento === 'REGRESO') d.fin = finDe(sig); // desde la extensión 1.8 queda registrado a qué hora volvió
        else if (sig) { if (!catDe(sig) && sig.inicio > ini) d.fin = sig.inicio; } // si lo siguiente fue una pausa, no se sabe a qué hora volvió
        else if (!hoy) d.salida = true;
        else if (ses && !enPausa(ses) && ses.tiempoInicioEstado > ini) { d.fin = ses.tiempoInicioEstado; Regresos.poner(r.asesor_id, ini, d.fin); }
        else if (!dentro && !enPausa(ses)) { d.sigue = true; if (salida && ini >= salida - 600000) d.salida = true; }
        if (!d.fin && !d.sigue && !d.salida) d.fin = Regresos.ver(r.asesor_id, ini);
        L.push(d);
    });
    return L.map(d => ({ ...d, seg: d.fin ? Math.round((d.fin - d.ini) / 1000) : (d.sigue && !d.salida ? Math.round((ahora - d.ini) / 1000) : null) }))
        .filter(d => d.seg === null || d.seg >= 30); // menos de medio minuto es una recarga
}

// ---------- Línea del día ----------
const HORA = 3600000;
const TXT_DESC = (d) => d.tipo === 'expulsion' ? 'Lo sacó el sistema' : (d.tipo === 'enPausa' ? 'Salió de Touchpoint en pausa' : 'Fuera de Touchpoint');
/** uno: true → una sola línea alta, para la página del asesor */
export function htmlLinea({ filas, hoy, ahora = Date.now(), uno = false, estrecha = false, txtDesc = TXT_DESC }) {
    const ini = [], fin = [];
    filas.forEach(f => {
        f.pausas.forEach(p => { ini.push(p.ini); fin.push(p.fin); });
        (f.desc || []).forEach(d => { ini.push(d.ini); fin.push(d.fin || d.ini); });
        if (f.desde) { ini.push(f.desde); fin.push(f.hasta); }
        if (f.turno) { ini.push(f.turno[0]); fin.push(f.turno[1]); }
    });
    if (!ini.length) return '<div class="linea-dia"></div>';
    const base = new Date(Math.min(...ini)); base.setMinutes(0, 0, 0);
    const a = base.getTime(), tope = Math.max(...fin, hoy ? ahora : 0);
    const b = Math.max(a + 6 * HORA, a + Math.ceil((tope - a) / HORA) * HORA), x = (ms) => ((Math.min(Math.max(ms, a), b) - a) / (b - a) * 100).toFixed(2);
    const horas = Math.round((b - a) / HORA), paso = horas > 12 || estrecha ? 2 : 1, marcas = [];
    for (let i = 0; i <= horas; i += paso) marcas.push(a + i * HORA);
    const datos = (o) => `data-v="${esc(o.v)}" data-n="${esc(o.n)}" data-h="${esc(o.h)}" data-a="${esc(o.a || '')}" data-x="${esc(o.x || '')}" aria-label="${esc([o.a, o.n, o.h, o.v].filter(Boolean).join(', '))}"`;
    const barra = (p) => `<button class="ld-barra ${p.enCurso ? 'ld-vivo' : ''}" style="left:${x(p.ini)}%;width:${Math.max(0, x(p.fin) - x(p.ini)).toFixed(2)}%;--c:var(--serie-${p.key})"
        ${datos({ v: mmss(p.seg), n: p.label, h: `${hhmm(p.ini)} – ${p.enCurso ? 'ahora' : hhmm(p.fin)}`, a: p.asesor, x: p.extra })} ${p.id ? `onclick="App.Editor.registro('${esc(p.id)}')"` : ''}></button>`;
    const corte = (d, f) => {
        if (d.salida) return '';
        const hasta = d.fin || (d.sigue ? ahora : d.ini);
        return `<button class="ld-desc ${d.cat ? 'ld-desc-pausa' : ''}" style="left:${x(d.ini)}%;width:${Math.max(0, x(hasta) - x(d.ini)).toFixed(2)}%;--c:var(--danger)"
            ${datos({ v: d.seg !== null ? mmss(d.seg) : 'Desconexión', n: txtDesc(d), h: d.fin ? `${hhmm(d.ini)} – ${hhmm(d.fin)}` : (d.sigue ? `desde las ${hhmm(d.ini)}` : `a las ${hhmm(d.ini)}`), a: uno ? '' : f.nombre, x: !d.fin && !d.sigue ? 'No quedó registrado a qué hora volvió' : '' })}></button>`;
    };
    return `<div class="linea-dia ${uno ? 'ld-uno' : ''}">
        <div class="ld-eje"><span></span><div class="ld-pista">${marcas.map(m => `<span style="left:${x(m)}%">${hhmm(m)}</span>`).join('')}</div><span class="text-right">Total</span></div>
        <div class="ld-cuerpo">
            <div class="ld-rejilla"><span></span><div class="ld-pista">${marcas.map(m => `<i style="left:${x(m)}%"></i>`).join('')}${hoy ? `<b style="left:${x(ahora)}%"></b>` : ''}</div><span></span></div>
            ${filas.map(f => `<div class="ld-fila"><span class="truncate" title="${esc(f.nombre)}">${esc(f.nombre)}</span>
                <div class="ld-pista">${f.turno ? `<s style="left:${x(f.turno[0])}%;width:${(x(f.turno[1]) - x(f.turno[0])).toFixed(2)}%"></s>` : ''}${f.desde ? `<u style="left:${x(f.desde)}%;width:${(x(f.hasta) - x(f.desde)).toFixed(2)}%"></u>` : ''}${f.pausas.map(barra).join('')}${(f.desc || []).map(d => corte(d, f)).join('')}</div>
                <span class="tnum text-right">${mmss(f.total)}</span></div>`).join('')}
        </div></div>`;
}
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
