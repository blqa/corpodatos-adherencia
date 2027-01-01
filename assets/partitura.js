// =====================================================================
// LA PARTITURA: el turno de todos en rayitas, uno debajo del otro y con la misma hora.
//  - Cada renglón es un asesor. Las rayitas son las mismas de su página (regla.js): altas las que trabajó, bajas las de una pausa.
//  - Arriba va "el cielo": qué tan alta es cada rayita es cuánta gente había en línea a esa hora. Lo que falta del día sale del rol.
//  - Al pasar el mouse por una hora, el tablero dice qué hacía cada quien en ese momento y cuántos había en línea.
// Solo dibuja. La usan super/dash.html (en vivo y en la bitácora) y super/resumen.html. Los estilos están en panel.css (.pa-…).
// =====================================================================
import { crono, hhmm, hms, morph, pintarListas } from "./panel-vivo.js?v=20270101seg";
import { clasesDia } from "./regla.js?v=20270101seg";

const HORA = 3600000;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const corta = (ms) => hhmm(ms).replace(/^0/, ''), exacta = (ms) => hms(ms).replace(/^0/, ''); // las horas del eje van sin segundos: cada rayita son varios minutos
const vivo = () => !!(window.FX && window.FX.vivo());
const y = (L) => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];
const PAUSA = { bath: 'Baño', food: 'Comida', quality: 'Calidad' }, EN = { bath: 'en baño', food: 'en comida', quality: 'en calidad' };

/** Las clases de un renglón. Se suman a las de regla.js: t = tarde (ya debía haber entrado), n = no es su turno. */
export function clasesFila(d, { a, b, ahora }, n) {
    const dt = (b - a) / n, [t0, t1] = d.turno || [null, null], C = clasesDia({ ...d, a, b, ahora }, n), entro = d.desde || ahora || 0;
    return C.map((k, i) => {
        const m = a + (i + .5) * dt, suyo = t0 !== null && m >= t0 && m < t1;
        if (k === 'v') return suyo && m < entro ? 't' : 'n';
        if (k[0] === 's') return suyo && ahora && m >= ahora - dt ? k : 'n'; // lo que ya pasó y no trabajó no se dibuja como "falta"
        if (k[0] === 'd') return m < d.debe[1] ? k : 'n'; // el eje es de todos: lo que debe llega solo hasta su salida
        return k;
    });
}
/** Qué hacía a esa hora, por la clase de su rayita */
const queHacia = (k) => ({ w: ['Trabajando', 'w'], x: ['Tiempo extra', 'x'], b: ['Baño', 'bath'], q: ['Calidad', 'quality'], t: ['No había entrado', 'fuera'], s: ['Le falta por trabajar', 's'], d: ['Paga lo que debe', 'd'], n: ['Fuera de su turno', 'n'] }[k[0]]
    || (k.startsWith('food') ? ['Comida', 'food'] : (k.startsWith('fuera') ? ['Fuera de Touchpoint', 'fuera'] : (k.startsWith('plan') ? ['Su comida', 'food'] : ['', 'n']))));

/**
 * titulos: los encabezados de las columnas de la derecha (HTML) · cielo: si lleva el cielo arriba
 * alTocar(id): tocar el renglón · alTocarTramo(id, tramo): tocar una pausa que tiene registro
 */
export function crearPartitura(cont, { titulos = '', cielo = true, alTocar = null, alTocarTramo = null } = {}) {
    cont.classList.add('pa');
    cont.innerHTML = `${cielo ? '<div class="pa-f pa-cielo" data-fijo><div class="pa-izq"></div><div class="pa-r"><div class="pa-ts"></div></div></div>' : ''}
        <div class="pa-f pa-eje" data-fijo><div class="pa-izq"></div><div class="pa-horas" aria-hidden="true"></div>${titulos}</div>
        <div class="pa-filas"></div><div class="pa-vacio" hidden></div><b class="pa-linea pa-ahora" hidden><span></span></b><b class="pa-linea pa-mira" hidden><span></span></b><div class="pa-tip" role="status" hidden></div>`;
    const $ = (s) => cont.querySelector(s), horas = $('.pa-horas'), filas = $('.pa-filas'), alto = $('.pa-cielo .pa-ts'), izq = $('.pa-cielo .pa-izq'), lin = $('.pa-ahora'), mira = $('.pa-mira'), tip = $('.pa-tip');
    let o = null, n = 0, W = 0, W0 = 0, P = 6, x0 = 0, cuenta = [], C = new Map(), viendo = null, nacio = false;
    const x = (ms) => (Math.min(Math.max(ms, o.a), o.b) - o.a) / (o.b - o.a) * W, en = (i) => o.a + (i + .5) * (o.b - o.a) / n;

    /** Rayitas parejas: el paso cae siempre en pixeles completos de la pantalla */
    function medir() {
        W0 = horas.clientWidth; if (!W0) return false;
        const d = window.devicePixelRatio || 1, r = (v) => Math.max(1, Math.round(v * d)) / d, g = r(3); P = r(W0 < 720 ? 5 : 6);
        n = Math.max(24, Math.floor((W0 + P - g) / P)); W = (n - 1) * P + g; x0 = horas.offsetLeft;
        cont.style.setProperty('--g', g.toFixed(4) + 'px'); cont.style.setProperty('--p', P.toFixed(4) + 'px'); cont.style.setProperty('--w', W.toFixed(2) + 'px');
        if (cielo) { const c = alto.parentElement; cont.style.setProperty('--lt', c.offsetTop + 'px'); cont.style.setProperty('--lh', c.offsetHeight + 'px'); } // en teléfono la línea de ahora solo cruza el cielo
        return true;
    }
    function rayas(e, clases) {
        const nuevo = !e.__c || e.__c.length !== clases.length;
        if (nuevo) { const f = document.createDocumentFragment(); clases.forEach((_, i) => { const t = document.createElement('i'); t.style.setProperty('--n', i); f.append(t); }); e.textContent = ''; e.append(f); e.__c = Array(clases.length).fill(null); }
        clases.forEach((k, i) => { if (e.__c[i] !== k) { e.__c[i] = k; e.children[i].className = k; } });
        return nuevo;
    }

    // ---------- El cielo ----------
    const color = { bath: 'var(--serie-bath)', food: 'var(--serie-food)', quality: 'var(--serie-quality)' };
    function contar() {
        const dt = (o.b - o.a) / n, listas = [...C.values()];
        cuenta = Array.from({ length: n }, (_, i) => {
            const c = { on: 0, bath: 0, food: 0, quality: 0, fuera: 0, luego: 0, come: 0, ya: !o.ahora || o.a + i * dt < o.ahora };
            listas.forEach(L => { const k = L[i]; if (k[0] === 'w' || k[0] === 'x') c.on++; else if (k.startsWith('bath')) c.bath++; else if (k.startsWith('food')) c.food++; else if (k.startsWith('quality')) c.quality++; else if (k.startsWith('fuera')) c.fuera++; else if (k.startsWith('plan')) c.come++; else if (k[0] === 's' || k[0] === 'd') c.luego++; });
            return c;
        });
    }
    function pintarCielo() {
        const tope = Math.max(1, ...cuenta.map(c => c.ya ? c.on + c.bath + c.food + c.quality : c.luego + c.come));
        const nuevo = rayas(alto, cuenta.map(c => c.ya ? 'c' : 'c l'));
        cuenta.forEach((c, i) => {
            const L = c.ya ? [[c.on, 'var(--tinta)'], [c.quality, color.quality], [c.food, color.food], [c.bath, color.bath]] : [[c.luego, 'var(--tenue)'], [c.come, 'color-mix(in srgb, var(--serie-food) 45%, transparent)']], tot = L.reduce((s, q) => s + q[0], 0);
            let v = 0; const paradas = L.filter(q => q[0]).map(([m, col]) => { const de = v; v += m / tot * 100; return `${col} ${de.toFixed(1)}% ${v.toFixed(1)}%`; }), h = tot ? Math.max(6, tot / tope * 100).toFixed(1) + '%' : '0%', bg = tot ? (paradas.length > 1 ? `linear-gradient(to top, ${paradas.join(', ')})` : L.find(q => q[0])[1]) : '', clave = h + bg, e = alto.children[i];
            if (e.__k !== clave) { e.__k = clave; e.style.height = h; e.style.background = bg; }
        });
        return nuevo;
    }
    /** El número de la izquierda: cuántos hay en línea ahora (de un día que ya pasó, cuántos hubo a la vez como máximo) o, si estás viendo otra hora, cuántos había */
    function lectura(i) {
        if (!izq) return; if (!izq.firstElementChild) izq.innerHTML = '<div></div>'; const c = i === null ? null : cuenta[i], fut = !!c && !c.ya, hoy = o.enLinea !== undefined, nn = c ? (fut ? c.luego : c.on) : (hoy ? o.enLinea : Math.max(0, ...cuenta.map(q => q.on)));
        const otros = c ? [['bath', c.bath], ['food', c.food + c.come], ['quality', c.quality]].filter(q => q[1]).map(([k, v]) => `${v} ${EN[k]}`) : [];
        morph(izq.firstElementChild, `<div><b class="pa-n"><num-vivo n="${nn}"></num-vivo></b><span>${c ? `${fut ? 'habrá en línea' : 'en línea'} a las ${corta(en(i))}` : (hoy ? 'en línea ahora' : 'en línea a la vez, el máximo')}<small>${!c && o.llamadas ? esc(o.llamadas) : y(otros)}</small></span></div>`);
    }

    // ---------- Horas y línea de ahora ----------
    function eje() {
        const L = [], b0 = new Date(o.a).setHours(0, 0, 0, 0); for (let h = Math.ceil((o.a - b0) / HORA); b0 + h * HORA <= o.b; h++) L.push(b0 + h * HORA);
        const cada = W / L.length < 27 ? (W / L.length < 14 ? 3 : 2) : 1, ah = o.ahora && o.ahora >= o.a && o.ahora <= o.b ? x(o.ahora) : null;
        const h = L.filter((_, i) => !(i % cada)).map(m => ({ m, px: x(m) })).filter(q => ah === null || Math.abs(q.px - ah) > (cielo ? 11 : 34)).map(q => `<span style="left:${q.px.toFixed(1)}px">${new Date(q.m).getHours() || 24}</span>`).join('');
        if (horas.__h !== h) { horas.__h = h; horas.innerHTML = h; }
        lin.hidden = ah === null; if (ah !== null) { lin.style.left = `${(x0 + ah).toFixed(1)}px`; const t = corta(o.ahora); if (lin.firstElementChild.textContent !== t) lin.firstElementChild.textContent = t; }
    }

    /** Encima de las pausas de un renglón abierto: su icono y cuánto duró */
    function encima(caja, d) {
        let s = caja.querySelector('.pa-sobre'); if (!s) { s = document.createElement('div'); s.className = 'pa-sobre'; caja.append(s); }
        const h = d.tramos.filter(T => T.b > o.a && T.a < o.b).map(T => { const px = x(T.a), w = Math.max(P, x(T.b) - px), v = crono(T.seg ?? (T.b - T.a) / 1000); return `<span class="rg-ev rg-${T.k}" style="left:${(px + w / 2).toFixed(1)}px"><i class="ph-fill ${{ bath: 'ph-toilet', food: 'ph-fork-knife', quality: 'ph-headset' }[T.k] || 'ph-plugs'}"></i>${w > 72 ? `<span>${v}</span>` : ''}</span>`; }).join('') + (d.plan ? `<span class="rg-ev rg-plan" style="left:${((x(d.plan.a) + x(d.plan.b)) / 2).toFixed(1)}px"><i class="ph-fill ph-fork-knife"></i></span>` : '');
        if (s.__h !== h) { s.__h = h; s.innerHTML = h; }
    }

    /**
     * a, b: de cuándo a cuándo (ms) · ahora: null si es un día que ya pasó · enLinea: cuántos hay ahora · llamadas: lo que va abajo de ese número ("3 en llamada") · vacio: texto si no hay renglones
     * filas: [{ id, html, abierta, dia: { turno: [ini, fin], desde, hasta, tramos: [{ a, b, k, id }], plan, debe, extra, vivo, nombre } }]
     * todos: los días de toda la gente, para el cielo, aunque haya un filtro puesto. Si no viene, se cuenta con las filas.
     */
    function pintar(datos) {
        o = datos; if (!medir()) return;
        pintarListas([{ cont: filas, items: o.filas, vacio: '' }]);
        const v = $('.pa-vacio'); v.hidden = o.filas.length > 0; if (v.__h !== o.vacio) { v.__h = o.vacio; v.innerHTML = o.vacio || ''; }
        C = new Map((o.todos || o.filas).map(f => [f.id, clasesFila(f.dia, o, n)]));
        const sube = !nacio && vivo() && cont.getBoundingClientRect().top < innerHeight; // si está más abajo, nadie lo vería crecer
        const dt = (o.b - o.a) / n, iA = o.ahora ? Math.floor((o.ahora - o.a) / dt) : -9; let k = 0;
        o.filas.forEach(f => {
            const e = document.getElementById(f.id), caja = e?.querySelector('.pa-r'); if (!caja) return; let t = caja.firstElementChild; if (!t) { t = document.createElement('div'); t.className = 'pa-ts'; caja.append(t); }
            let L = C.get(f.id); if (!L) { L = clasesFila(f.dia, o, n); C.set(f.id, L); }
            const L2 = f.dia.vivo ? L.map((q, i) => i <= iA && i > iA - 3 && !/^[sdvnt]/.test(q) ? `${q} vivo v${iA - i}` : q) : L;
            if (rayas(t, L2) && sube) { t.style.setProperty('--f', k++); t.classList.add('pa-crece'); setTimeout(() => t.classList.remove('pa-crece'), 2600); }
            if (f.abierta) encima(caja, f.dia); else caja.querySelector('.pa-sobre')?.remove();
        });
        contar(); if (cielo) { const nuevo = pintarCielo(); if (nuevo && sube) { alto.classList.add('pa-crece'); setTimeout(() => alto.classList.remove('pa-crece'), 2600); } }
        eje(); lectura(viendo); if (o.filas.length) nacio = true; if (viendo !== null) antes(viendo);
    }

    // ---------- Pasar el mouse por una hora ----------
    let tocadas = [], pide = 0;
    function lupa(t, i) {
        const L = []; if (t && i !== null && vivo()) for (let j = Math.max(0, i - 7); j <= Math.min(n - 1, i + 7); j++) { const q = 1 - Math.abs(i - j) / 8, e = t.children[j]; if (e) { e.style.setProperty('--z', (1 + .5 * q * q * (3 - 2 * q)).toFixed(3)); L.push(e); } }
        tocadas.forEach(e => { if (!L.includes(e)) e.style.removeProperty('--z'); }); tocadas = L;
    }
    /** La columna de la derecha dice qué hacía cada quien a esa hora */
    function antes(i) {
        o.filas.forEach(f => { const e = document.getElementById(f.id)?.querySelector('.pa-antes'), L = C.get(f.id); if (!e || !L) return; const [t, k] = queHacia(L[i]), h = `<i class="rg-k rg-k-${k === 'n' || k === 's' ? 'v' : k}"></i>${t}`; if (e.__h !== h) { e.__h = h; e.innerHTML = h; } });
        const h = $('.pa-eje .pa-c-ahora'); if (h) { const t = `A las ${corta(en(i))}`; if (h.textContent !== t) h.textContent = t; }
    }
    function dejar() { if (viendo === null) return; viendo = null; cancelAnimationFrame(pide); mira.hidden = tip.hidden = true; lupa(null, null); delete cont.dataset.mira; const h = $('.pa-eje .pa-c-ahora'); if (h) h.textContent = 'Ahora'; if (o) lectura(null); }
    const buscar = (id, ms) => { const f = o.filas.find(q => q.id === id), dt = (o.b - o.a) / n; return f ? [...f.dia.tramos].reverse().find(T => ms >= T.a - dt * .7 && ms <= T.b + dt * .7) : null; };
    function mover(px, fila, yTip) {
        const i = Math.min(n - 1, Math.max(0, Math.floor(px / P))), ms = o.a + px / W * (o.b - o.a); viendo = i; cont.dataset.mira = '';
        mira.hidden = false; mira.style.left = `${(x0 + i * P + 1.5).toFixed(1)}px`; const t = corta(en(i)); if (mira.firstElementChild.textContent !== t) mira.firstElementChild.textContent = t;
        lectura(i); antes(i); const caja = fila ? fila.querySelector('.pa-ts') : alto; lupa(caja, i);
        const T = fila && buscar(fila.id, ms); tip.hidden = !T; cont.style.cursor = T?.id && alTocarTramo ? 'pointer' : '';
        if (T) {
            const f = o.filas.find(q => q.id === fila.id), h = `<i class="rg-k rg-k-${T.k}"></i><b>${crono(T.seg ?? (T.b - T.a) / 1000)}</b><span>${T.k === 'fuera' ? 'Fuera de Touchpoint' : PAUSA[T.k]} de ${esc(f.dia.nombre)}<small>${exacta(T.a)} a ${T.viva ? 'ahora' : exacta(T.b)}${T.id && alTocarTramo ? '. Toca para editarla' : ''}</small></span>`;
            if (tip.__h !== h) { tip.__h = h; tip.innerHTML = h; } const w = tip.offsetWidth, cx = x0 + (x(T.a) + x(T.b)) / 2; tip.style.transform = `translate(${Math.max(x0 - 8, Math.min(x0 + W0 - w + 8, cx - w / 2)).toFixed(0)}px, ${(yTip - tip.offsetHeight - 6).toFixed(0)}px)`;
        }
    }
    cont.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch' || !o) return; const r = horas.getBoundingClientRect(), px = e.clientX - r.left, fila = e.target.closest?.('.pa-fila'), caja = e.target.closest?.('.pa-mas');
        cancelAnimationFrame(pide); pide = requestAnimationFrame(() => { const c = cont.getBoundingClientRect(), arriba = e.clientY < c.top + 2; if (px < -4 || px > W + 4 || caja || arriba || e.clientY > filas.getBoundingClientRect().bottom) return dejar(); mover(Math.min(W - .01, Math.max(0, px)), fila, fila ? fila.getBoundingClientRect().top - c.top : 0); });
    });
    cont.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') dejar(); });
    // En teléfono se pasa el dedo por el cielo o por las horas; al soltarlo se queda un momento
    let dedo = false, suelta = 0; const conDedo = (e) => { const r = horas.getBoundingClientRect(); mover(Math.min(W - .01, Math.max(0, e.clientX - r.left)), null, 0); };
    cont.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || !o || !e.target.closest('.pa-cielo .pa-r, .pa-horas')) return; dedo = true; clearTimeout(suelta); conDedo(e); });
    cont.addEventListener('pointermove', (e) => { if (dedo && e.pointerType === 'touch') conDedo(e); });
    ['pointerup', 'pointercancel'].forEach(t => cont.addEventListener(t, (e) => { if (!dedo || e.pointerType !== 'touch') return; dedo = false; suelta = setTimeout(dejar, t === 'pointerup' ? 1600 : 0); }));
    cont.addEventListener('click', (e) => {
        const fila = e.target.closest('.pa-fila'); if (!fila || e.target.closest('.pa-mas, [data-no]')) return;
        const r = horas.getBoundingClientRect(), px = e.clientX - r.left;
        if (alTocarTramo && e.target.closest('.pa-r') && px >= 0 && px <= W) { const T = buscar(fila.id, o.a + px / W * (o.b - o.a)); if (T?.id) return alTocarTramo(fila.dataset.id, T); }
        alTocar?.(fila.dataset.id);
    });
    let ancho = 0; new ResizeObserver(() => { const w = horas.clientWidth; if (w && w !== ancho) { ancho = w; dejar(); if (o) pintar(o); } }).observe(horas);
    /** Solo los textos de los renglones (los cronómetros, cada segundo). Las rayitas se quedan como están. */
    const textos = (items) => pintarListas([{ cont: filas, items, vacio: '' }]);
    return { pintar, textos, el: cont, filas };
}
