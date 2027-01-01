// =====================================================================
// LA REGLA DEL TURNO: tu tiempo en rayitas, como en una regla.
//  - En el día, cada rayita son unos minutos: altas las que trabajaste, bajas las de una pausa, tenues las que faltan.
//    A cada hora en punto la rayita es más alta, y a la media hora un poco menos.
//  - En una pausa se acerca: cada rayita son unos segundos de tu tiempo de baño o de comida.
// Solo dibuja. Los colores están en asesor.css (.rg-…).
// =====================================================================
import { crono, hhmm, hms } from "./panel-vivo.js?v=20270101seg";

const HORA = 3600000, MIN = 60000;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const corta = (ms) => hhmm(ms).replace(/^0/, ''), exacta = (ms) => hms(ms).replace(/^0/, '');
const quieto = () => !(window.FX && window.FX.vivo());

/** Qué le toca a cada una de las n rayitas del día. Los datos son los de dia(), más abajo. Clases: w trabajó, s falta, v todavía no entraba, d por pagar, x extra, plan, bath, food, quality, fuera; y « h» o « m» en las horas y medias. */
export function clasesDia(o, n) {
    const dt = (o.b - o.a) / n;
    // Cada pausa se queda con las rayitas que toca; si es muy corta, al menos con una
    const de = new Array(n).fill(null), pone = (T) => {
        if (T.b <= o.a || T.a >= o.b) return; let i0 = Math.floor((T.a - o.a) / dt), i1 = Math.ceil((T.b - o.a) / dt) - 1, puse = false;
        for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) { const s = o.a + i * dt, toca = Math.min(T.b, s + dt) - Math.max(T.a, s); if (toca >= dt * .5) { de[i] = T; puse = true; } }
        if (!puse) de[Math.min(n - 1, Math.max(0, Math.floor(((T.a + T.b) / 2 - o.a) / dt)))] = T;
    };
    if (o.plan) pone({ ...o.plan, k: 'plan' });
    o.tramos.filter(T => T.k !== 'fuera').forEach(pone); o.tramos.filter(T => T.k === 'fuera').forEach(pone);
    const b0 = new Date(o.a).setHours(0, 0, 0, 0), alto = (i) => { const s = (o.a + i * dt - b0) / MIN, f = s + dt / MIN, cae = (m) => Math.floor((f - .001) / m) > Math.floor((s - .001) / m); return cae(60) ? ' h' : (cae(30) ? ' m' : ''); };
    return de.map((T, i) => {
        const s = o.a + i * dt, mitad = s + dt / 2, h = alto(i);
        if (T) return T.k;
        if (o.extra && mitad >= o.extra[0] && mitad < o.extra[1]) return 'x' + h;
        if (o.desde && mitad >= o.desde && s < (o.hasta || 0) - dt * .35) return 'w' + h;
        if (o.desde ? mitad < o.desde && mitad < (o.hasta || 0) : o.ahora && mitad < o.ahora) return 'v'; // todavía no entraba
        if (o.debe && mitad >= o.debe[0]) return 'd' + h;
        return 's' + h;
    });
}

/** cont: dónde va · paso y gordo: de rayita a rayita y su ancho, en pixeles · de: 'tuyo' (página del asesor) o 'suyo' (panel) */
export function crearRegla(cont, { paso = 7, gordo = 4, alTocar = null, tip = true, de = 'tuyo' } = {}) {
    const D3 = de === 'suyo'; // en el panel los letreros hablan de alguien más
    cont.classList.add('regla');
    cont.innerHTML = '<div class="rg-barras" aria-hidden="true"></div><div class="rg-sobre"></div><div class="rg-eje" aria-hidden="true"></div>';
    const barras = cont.children[0], sobre = cont.children[1], eje = cont.children[2];
    let cls = [], ultimo = null, W = 0, P = paso, info = null, caja = null, marcada = null;

    /** Rayitas parejas: el paso siempre cae en pixeles completos de la pantalla */
    function medir(n0, ancho0) {
        const d = window.devicePixelRatio || 1, ancho = cont.clientWidth; let g = Math.round(gordo * d) / d, n; P = Math.round(paso * d) / d;
        if (n0) { n = n0; P = ancho / (n - 1 + ancho0); g = P * ancho0; } else n = Math.max(12, Math.floor((ancho + P - g) / P));
        W = (n - 1) * P + g;
        barras.style.setProperty('--g', g.toFixed(3) + 'px'); barras.style.setProperty('--sep', (P - g).toFixed(3) + 'px');
        [barras, sobre, eje].forEach(e => { e.style.width = W.toFixed(2) + 'px'; });
        return n;
    }
    function rayas(n, claseDe) {
        const nueva = cls.length !== n;
        if (nueva) { barras.innerHTML = ''; const f = document.createDocumentFragment(); for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.style.setProperty('--n', i); f.append(e); } barras.append(f); cls = Array(n).fill(null); }
        for (let i = 0; i < n; i++) { const k = claseDe(i); if (cls[i] !== k) { cls[i] = k; barras.children[i].className = k; } }
        return nueva;
    }
    const pon = (e, html) => { if (e.__h !== html) { e.__h = html; e.innerHTML = html; } };

    /** Las horas de abajo. Las que importan (entrada, salida…) mandan: si una hora suelta les estorba, no se pone. */
    function pintarEje(x, marcas, sueltas) {
        const L = marcas.filter(m => m).map(m => ({ ...m, px: x(m.en) })).sort((a, b) => a.px - b.px), fuertes = [];
        L.forEach(m => {
            const w = Math.max(m.t.length * 8.4, (m.s || '').length * 6.6) + 14, lado = m.px < w / 2 ? 'izq' : (m.px > W - w / 2 ? 'der' : 'centro');
            const a = lado === 'izq' ? Math.max(0, m.px) : (lado === 'der' ? W - w : m.px - w / 2);
            fuertes.push({ ...m, lado, a, b: a + w });
        });
        // Dos marcas encimadas: se queda la que más importa
        for (let i = 1; i < fuertes.length; i++) if (fuertes[i].a < fuertes[i - 1].b - 4) { const q = (fuertes[i].peso || 0) >= (fuertes[i - 1].peso || 0) ? i - 1 : i; fuertes.splice(q, 1); i = Math.max(0, i - 2); }
        const chicas = sueltas.map(s => ({ ...s, px: x(s.en) })).filter(s => s.px >= -1 && s.px <= W + 1 && !fuertes.some(m => s.px > m.a - 16 && s.px < m.b + 10));
        pon(eje, chicas.map(s => `<span style="left:${s.px.toFixed(1)}px" ${s.px < 2 ? 'class="rg-ini"' : (s.px > W - 22 && s.t.length > 3 ? 'class="rg-fin"' : '')}>${s.t}</span>`).join('') +
            fuertes.map(m => `<b class="rg-m rg-${m.lado} ${m.tono ? 'rg-t-' + m.tono : ''}" style="left:${(m.lado === 'izq' ? m.a : (m.lado === 'der' ? W : m.px)).toFixed(1)}px">${esc(m.t)}${m.s ? `<small>${esc(m.s)}</small>` : ''}</b>`).join(''));
    }

    /**
     * a, b: de cuándo a cuándo (ms) · desde, hasta: lo que lleva conectado · ahora: para ponerle la hora encima (null en días pasados)
     * tramos: [{ a, b, k, viva }] con k = bath, food, quality o fuera · plan: su comida por venir · debe: [ini, fin] · extra: [ini, fin]
     * marcas: [{ en, t, s, tono, peso }] · detalle(tramo) → { n, h, v } para el letrero
     */
    function dia(o) {
        ultimo = () => dia(o); if (!cont.clientWidth) return;
        const n = medir(), dt = (o.b - o.a) / n, x = (ms) => (ms - o.a) / (o.b - o.a) * W;
        const b0 = new Date(o.a).setHours(0, 0, 0, 0), C = clasesDia(o, n), iA = o.ahora ? Math.floor((Math.min(o.ahora, o.b - 1) - o.a) / dt) : -1, corre = o.ahora && o.vivo;
        const nueva = rayas(n, (i) => corre && i <= iA && i > iA - 4 && !/^[sdv]/.test(C[i]) ? `${C[i]} vivo v${iA - i}` : C[i]);
        if (nueva && !quieto()) { barras.classList.remove('rg-crece'); void barras.offsetWidth; barras.classList.add('rg-crece'); }

        // Encima de cada pausa: su icono y, si cabe, cuánto duró
        const ev = o.tramos.filter(T => T.b > o.a && T.a < o.b), D = (T) => o.detalle ? o.detalle(T) : { n: '', h: '', v: '' };
        const cosa = (T, i) => {
            const d = D(T), px = x(Math.max(T.a, o.a)), w = Math.max(P, x(Math.min(T.b, o.b)) - px), cx = px + w / 2;
            return `<button type="button" class="rg-ev rg-${T.k} ${T.viva ? 'rg-viva' : ''}${D3 && w < 17 ? ' rg-chica' : ''}" data-i="${i}" style="left:${cx.toFixed(1)}px;width:${Math.max(w, 22).toFixed(1)}px" aria-label="${esc(`${d.n}, ${d.h}${d.v ? ', ' + d.v : ''}`)}"><i class="ph-fill ${T.icono}"></i>${w > 72 && d.v ? `<span>${esc(d.v)}</span>` : ''}</button>`;
        };
        const pl = o.plan && o.plan.b > (o.ahora || 0) ? `<span class="rg-ev rg-plan" style="left:${((x(o.plan.a) + x(o.plan.b)) / 2).toFixed(1)}px"><i class="ph-fill ph-fork-knife"></i>${x(o.plan.b) - x(o.plan.a) > 58 ? `<span>${corta(o.plan.a)}</span>` : ''}</span>` : '';
        const ah = o.ahora && o.ahora >= o.a && o.ahora <= o.b ? x(o.ahora) : null;
        pon(sobre, `${ev.map(cosa).join('')}${pl}${ah === null ? '' : `<b class="rg-ahora" style="left:${ah.toFixed(1)}px"><span style="--c:${Math.min(1, Math.max(-1, (ah < 40 ? 1 - ah / 40 : (ah > W - 40 ? (W - 40 - ah) / 40 : 0)))).toFixed(2)}">${exacta(o.ahora)}</span></b>`}`);

        const sueltas = []; for (let h = Math.ceil((o.a - b0) / HORA); b0 + h * HORA <= o.b; h++) sueltas.push({ en: b0 + h * HORA, t: String(h % 24) });
        const cada = sueltas.length && W / sueltas.length < 34 ? 2 : 1;
        pintarEje(x, o.marcas || [], sueltas.filter((_, i) => !(i % cada)));

        info = { x, en: (px) => o.a + px / W * (o.b - o.a), que(ms) {
            const T = ev.find(T => ms >= T.a - dt / 2 && ms <= T.b + dt / 2); if (T) { const d = D(T); return { t: d.v || d.h, n: d.n, h: d.v ? d.h : '', k: T.k, i: ev.indexOf(T) }; }
            if (o.plan && ms >= o.plan.a && ms <= o.plan.b) return { t: corta(ms), n: D3 ? 'Su comida' : 'Tu comida', h: `${corta(o.plan.a)} a ${corta(o.plan.b)}`, k: 'plan' };
            if (o.extra && ms >= o.extra[0] && ms < o.extra[1]) return { t: corta(ms), n: 'Tiempo extra', k: 'x' };
            if (o.desde ? ms < o.desde : o.ahora && ms < o.ahora) return { t: corta(ms), n: D3 ? 'Todavía no entraba' : 'Todavía no entrabas', k: 'v' };
            if (o.desde && ms <= (o.hasta || 0)) return { t: corta(ms), n: 'Trabajando', k: 'w' };
            if (o.debe && ms >= o.debe[0]) return { t: corta(ms), n: D3 ? 'Paga lo que debe' : 'Para completar tus 8 horas', k: 'd' };
            return { t: corta(ms), n: o.ahora ? 'Falta por trabajar' : (D3 ? 'Ya no estaba' : 'Ya no estabas'), k: 's' };
        } };
        cont.dataset.z = 'dia';
    }

    /** antes: segundos que ya había usado hoy · usado: con lo que lleva · lim: su límite, en segundos (0 = sin límite) · ini, vuelve: ms · k: qué pausa */
    function pausa(o) {
        ultimo = () => pausa(o); if (!cont.clientWidth) return;
        const lim = o.lim || Math.max(600, Math.ceil((o.usado + 60) / 300) * 300), tope = Math.max(lim, Math.ceil((o.usado + 20) / 60) * 60), min = tope / 60;
        const porMin = [12, 10, 6, 5, 4, 3, 2, 1].find(q => min * q * 9 <= cont.clientWidth) || 1, n = medir(Math.max(12, Math.round(min * porMin)), .62), dt = tope / n, x = (s) => s / tope * W, va = Math.floor(o.usado / dt);
        // Las rayitas crecen solo al entrar a la pausa. Si te pasas, la regla se alarga cada minuto y ahí no deben volver a salir de cero
        barras.classList.toggle('rg-crece', cont.dataset.z !== 'pausa' && !quieto());
        rayas(n, (i) => {
            const s = i * dt, m = Math.round(s / 60 * porMin) % porMin === 0, cinco = m && Math.round(s / 60) % 5 === 0;
            let k = s >= lim && o.lim ? 'mal' : (s < o.antes ? 'antes ' + o.k : (s < o.usado ? 'va ' + o.k : (o.lim && s >= lim - 120 ? 's fin' : 's')));
            if (o.lim && s >= lim && s >= o.usado) k = 's';
            return k + (cinco ? ' h' : (m ? ' m' : '')) + (i <= va && i > va - 2 ? ' vivo v' + (va - i) : '');
        });
        const marcas = [{ en: o.antes, t: exacta(o.ini), s: 'saliste', peso: 1 }, o.lim ? { en: lim, t: exacta(o.vuelve), s: 'límite', peso: 2, tono: o.usado >= lim ? 'mal' : '' } : null];
        const sueltas = []; for (let m = 0; m <= min; m += (min > 20 ? 5 : (min > 10 ? 5 : 1))) sueltas.push({ en: m * 60, t: m ? `${m} min` : '0' });
        pon(sobre, `${o.antes > 30 && x(o.antes) > 120 ? `<span class="rg-nota rg-${o.k}" style="left:${(x(o.antes) / 2).toFixed(1)}px"><i class="ph-fill ${{ bath: 'ph-toilet', food: 'ph-fork-knife', quality: 'ph-headset' }[o.k]}"></i>${crono(o.antes)} antes</span>` : ''}`);
        pintarEje(x, marcas, sueltas);
        info = { x, en: (px) => px / W * tope, que(s) {
            const m = crono(s); if (o.lim && s > lim) return { t: m, n: 'De más', k: 'mal' };
            return s < o.antes ? { t: m, n: 'Lo que ya habías usado hoy', k: o.k } : (s < o.usado ? { t: m, n: 'Lo que llevas en esta pausa', k: o.k } : { t: m, n: 'Lo que te queda', k: 's' });
        } };
        cont.dataset.z = 'pausa';
    }

    // ---------- Al pasar el mouse: las rayitas de cerca crecen y dice qué hubo a esa hora ----------
    let tocadas = [], pide = 0;
    const lupa = (px) => {
        const nuevas = []; if (px !== null) { const c = px / P, r = 9; for (let i = Math.max(0, Math.floor(c - r)); i <= Math.min(cls.length - 1, Math.ceil(c + r)); i++) { const q = Math.max(0, 1 - Math.abs(i + .4 - c) / r); nuevas.push(i); barras.children[i].style.setProperty('--z', (1 + .22 * q * q * (3 - 2 * q)).toFixed(3)); } }
        tocadas.forEach(i => { if (!nuevas.includes(i)) barras.children[i]?.style.removeProperty('--z'); }); tocadas = nuevas;
    };
    const letrero = (px) => {
        if (!tip) return; if (px === null || !info) { if (caja) caja.hidden = true; return; }
        if (!caja) { caja = document.createElement('div'); caja.className = 'rg-tip'; cont.append(caja); }
        const q = info.que(info.en(px)), html = `<i class="rg-k rg-k-${q.k}"></i><b>${esc(q.t)}</b><span>${esc(q.n)}${q.h ? `<small>${esc(q.h)}</small>` : ''}</span>`;
        if (caja.__h !== html) { caja.__h = html; caja.innerHTML = html; } caja.hidden = false;
        const w = caja.offsetWidth; caja.style.transform = `translateX(${Math.max(-8, Math.min(W - w + 8, px - w / 2)).toFixed(0)}px)`; marcar(q.i ?? null);
    };
    function marcar(i) { if (marcada === i) return; sobre.querySelectorAll('.rg-on').forEach(e => e.classList.remove('rg-on')); marcada = i; if (i !== null) sobre.querySelector(`[data-i="${i}"]`)?.classList.add('rg-on'); }
    cont.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return; const r = barras.getBoundingClientRect(), y = e.clientY - r.top, px = Math.min(W, Math.max(0, (e.clientX - r.left) * (W / (r.width || 1))));
        cancelAnimationFrame(pide); pide = requestAnimationFrame(() => { const dentro = y > -34 && y < r.height + 6; if (!quieto()) lupa(dentro ? px : null); letrero(dentro ? px : null); });
    });
    cont.addEventListener('pointerleave', () => { cancelAnimationFrame(pide); lupa(null); letrero(null); marcar(null); });
    sobre.addEventListener('focusin', (e) => { const b = e.target.closest('.rg-ev'); if (b && b.matches(':focus-visible')) letrero(parseFloat(b.style.left)); });
    sobre.addEventListener('focusout', () => letrero(null));
    if (alTocar) sobre.addEventListener('click', (e) => { const b = e.target.closest('button.rg-ev'); if (b) alTocar(+b.dataset.i); });

    let ancho = 0; const ro = new ResizeObserver(() => { const w = cont.clientWidth; if (w && w !== ancho) { ancho = w; tocadas = []; ultimo?.(); } }); ro.observe(cont);
    /** Solo la hora que va encima de la línea de ahora, para que corra aunque las rayitas se dibujen cada tanto */
    const reloj = (ms) => { const e = sobre.querySelector('.rg-ahora span'), t = exacta(ms); if (e && e.textContent !== t) e.textContent = t; };
    return { dia, pausa, marcar, reloj, el: cont, soltar: () => ro.disconnect() };
}
