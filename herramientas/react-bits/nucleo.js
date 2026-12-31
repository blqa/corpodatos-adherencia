// Lo que comparten todas las piezas: cuándo se animan, en qué computadora sí y en cuál no, y cómo se montan sobre la página.
import { h, render } from 'preact';

const R = document.documentElement;
const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const pon = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

/** Respeta «Animaciones: Pocas» y «reducir movimiento» de Windows, igual que fx.js */
export const vivo = () => { const a = lee('fxAnim'); return a !== 'pocas' && (!reduce.matches || a === 'todas'); };
export const oscuro = () => R.classList.contains('dark');
export const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const angosta = () => innerWidth < 768;
export const color = (v, el = document.body) => { const s = document.createElement('i'); s.style.cssText = `position:absolute;visibility:hidden;color:${v}`; el.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };

// ---------- Fondos: a media velocidad, y se detienen si nadie mueve el mouse ----------
const colas = new Map(); let folio = 0;
/** requestAnimationFrame a 30 cuadros por segundo. Los fondos de React Bits usan este (lo cambia armar.mjs) */
export function rafLento(cb) {
    const id = ++folio, t0 = performance.now();
    const paso = (t) => { if (t - t0 < 30) { colas.set(id, requestAnimationFrame(paso)); return; } colas.delete(id); cb(t); };
    colas.set(id, requestAnimationFrame(paso)); return id;
}
export const cafLento = (id) => { cancelAnimationFrame(colas.get(id)); colas.delete(id); };

/** ¿Esta computadora puede con los fondos? Sin tarjeta de video, o si ya se vio que va lenta, se queda el color liso de siempre */
let puede = null;
export function conFondos() {
    if (puede !== null) return puede;
    if (+lee('rbLenta') > Date.now()) return puede = false;
    try {
        const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!g) return puede = false;
        const x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext();
        return puede = !/swiftshader|llvmpipe|basic render|software/i.test(n);
    } catch (e) { return puede = false; }
}
let midiendo = false;
function medir() {
    if (midiendo) return; midiendo = true; const D = []; let antes = 0;
    setTimeout(() => requestAnimationFrame(function paso(t) {
        if (document.hidden) { antes = 0; return requestAnimationFrame(paso); }
        if (antes) D.push(t - antes); antes = t; if (D.length < 90) return requestAnimationFrame(paso);
        D.sort((a, b) => a - b); if (D[45] < 36) return; // menos de 28 cuadros por segundo: se apagan una semana en esta computadora
        pon('rbLenta', Date.now() + 7 * 864e5); puede = false; repintar();
    }), 2500);
}

export let quieto = false; let reposo = 0;
const mover = () => { clearTimeout(reposo); reposo = setTimeout(() => { quieto = true; repintar(true); }, 40000); if (quieto) { quieto = false; repintar(true); } };
['pointermove', 'pointerdown', 'keydown', 'scroll'].forEach((e) => addEventListener(e, mover, { passive: true, capture: true })); mover();

// ---------- Montar una pieza dentro de algo de la página ----------
const ISLAS = new Set();
const meter = (o) => o.fondo ? o.host.prepend(o.caja) : o.host.append(o.caja); // lo que no es fondo va al final: la página busca a su primer hijo
function pintarIsla(o) {
    if (!o.host.isConnected) { render(null, o.caja); o.caja.remove(); ISLAS.delete(o); o.host.__rb?.delete(o.nombre); return; }
    const si = vivo() && (!o.fondo || conFondos()) && (!o.si || o.si());
    if (!si) { if (o.puesta) { render(null, o.caja); o.caja.remove(); o.puesta = false; } return; }
    if (o.caja.parentNode !== o.host) meter(o);
    o.puesta = true; render(o.que(), o.caja);
}
export function repintar(soloFondos) { ISLAS.forEach((o) => { if (!soloFondos || o.fondo) pintarIsla(o); }); if (!soloFondos) pintarTextos(); }
/** que() devuelve la pieza ya con sus colores; se vuelve a llamar al cambiar de tema. No estorba al mouse ni a los lectores de pantalla */
export function capa(host, nombre, que, { fondo = false, clase = '', si } = {}) {
    if (!host) return null; host.__rb = host.__rb || new Set(); if (host.__rb.has(nombre)) return null; host.__rb.add(nombre);
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const caja = document.createElement('rb-c'); /* etiqueta propia: así no le caen los estilos de los span y div de cada página */ caja.className = `rb-capa ${fondo ? 'rb-fondo' : ''} ${clase}`; caja.setAttribute('aria-hidden', 'true');
    const o = { host, nombre, que, fondo, si, caja, puesta: false }; ISLAS.add(o); pintarIsla(o); if (fondo && o.puesta) medir();
    // Si la página vuelve a escribir lo de adentro (por ejemplo «Entrar» se vuelve un circulito), la pieza regresa a su lugar
    new MutationObserver(() => { if (o.puesta && host.isConnected && o.caja.parentNode !== host) meter(o); }).observe(host, { childList: true });
    return o;
}
/** Estas piezas esperan el mouse en su propio cuadro: se lo pasamos desde el botón de verdad */
export function pasarMouse(host, sel) {
    ['pointerenter', 'pointermove', 'pointerleave', 'pointerdown'].forEach((t) => host.addEventListener(t, (e) => { host.querySelector(`:scope > .rb-capa ${sel}`)?.dispatchEvent(new PointerEvent(t, { clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType, button: e.button, bubbles: false })); }, { passive: true }));
}
const TEXTOS = new Map(); // título → { que, t, puesta }
/** Lo que la página ya quitó se suelta: el navegador solo deja 16 fondos abiertos a la vez */
function barrer() { ISLAS.forEach((o) => { if (!o.host.isConnected) pintarIsla(o); }); TEXTOS.forEach((o, e) => { if (!e.isConnected) { TEXTOS.delete(e); render(null, e); } }); }
/** Con «Pocas» el título vuelve a ser texto normal */
function pintarTextos() { const si = vivo(); TEXTOS.forEach((o, e) => { if (!e.isConnected || (!si && !o.puesta)) return; if (si) { if (!o.puesta) e.textContent = ''; o.puesta = true; render(o.que(o.t), e); } else { o.puesta = false; render(null, e); e.textContent = o.t; } }); }
/** Cambia el texto de un título por una pieza que lo escribe igual */
export function texto(el, que) {
    if (!el || el.__rbt) return; const t = el.textContent.trim(); if (!t || el.children.length) return;
    el.__rbt = true; TEXTOS.set(el, { que, t, puesta: false }); pintarTextos();
}
new MutationObserver(() => requestAnimationFrame(() => repintar())).observe(R, { attributes: true, attributeFilter: ['class', 'data-e'] });
addEventListener('storage', (e) => { if (e.key === 'fxAnim') repintar(); });

/** Busca lo que haya con ese selector, ahora y cuando la página dibuje más */
const BUSCA = []; let pend = 0;
const buscar = () => { pend = 0; barrer(); BUSCA.forEach(([s, f]) => document.querySelectorAll(s).forEach((e) => { const k = '__' + s; if (!e[k]) { e[k] = 1; f(e); } })); };
export function cada(sel, f) { BUSCA.push([sel, f]); if (!pend) pend = setTimeout(buscar, 0); }
new MutationObserver((L) => {
    if (L.some((m) => m.type === 'attributes' && (m.target.id === 'pc' || m.target.id === 'cel'))) requestAnimationFrame(() => repintar(true)); // cambió lo que estás haciendo: la seda toma el color nuevo
    if (!pend && L.some((m) => m.type === 'childList')) pend = setTimeout(buscar, 80);
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-e'] });
export { h, render };
